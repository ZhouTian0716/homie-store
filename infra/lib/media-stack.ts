import { CfnOutput, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import { S3BucketOrigin } from "aws-cdk-lib/aws-cloudfront-origins";
import * as iam from "aws-cdk-lib/aws-iam";
import * as s3 from "aws-cdk-lib/aws-s3";
import type { Construct } from "constructs";
import { webOrigins, type EnvName } from "./config";

export interface MediaStackProps extends StackProps {
  readonly envName: EnvName;
}

/**
 * Two buckets. Nobody can list files, and uploads need a short-lived link signed by the API.
 *
 * - User media: one folder per user (apps/api/src/lib/user-media.ts). Anyone may view a profile
 *   picture if they know its path. Everything else is private.
 * - Product media: pictures and videos for the shop (apps/api/src/lib/product-media.ts). Public,
 *   but only through CloudFront.
 */
export class MediaStack extends Stack {
  readonly userMedia: s3.Bucket;
  readonly productMedia: s3.Bucket;
  /** Public address of the product media, without a slash at the end. */
  readonly productMediaUrl: string;

  constructor(scope: Construct, id: string, props: MediaStackProps) {
    super(scope, id, props);
    const isProd = props.envName === "prod";

    const bucketSettings: s3.BucketProps = {
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      // Uploads come straight from the website. Showing images needs no CORS.
      cors: [
        {
          allowedOrigins: [...webOrigins[props.envName]],
          allowedMethods: [s3.HttpMethods.PUT],
          allowedHeaders: ["content-type", "cache-control"],
          maxAge: 3600,
        },
      ],
      removalPolicy: isProd ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
      autoDeleteObjects: !isProd,
    };

    this.userMedia = new s3.Bucket(this, "UserMedia", {
      ...bucketSettings,
      // Allows the one public rule below, but still no public files through ACLs.
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ACLS_ONLY,
    });

    this.userMedia.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: "PublicProfilePictures",
        principals: [new iam.AnyPrincipal()],
        actions: ["s3:GetObject"],
        resources: [this.userMedia.arnForObjects("users/*/profile/picture.jpg")],
      })
    );

    this.productMedia = new s3.Bucket(this, "ProductMedia", {
      ...bucketSettings,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
    });
    const distribution = new cloudfront.Distribution(this, "ProductMediaCdn", {
      comment: `Product pictures and videos (${props.envName})`,
      defaultBehavior: {
        origin: S3BucketOrigin.withOriginAccessControl(this.productMedia),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        responseHeadersPolicy: cloudfront.ResponseHeadersPolicy.SECURITY_HEADERS,
      },
      // Includes Australia and Hong Kong, like the website (constructs/store-site.ts).
      priceClass: cloudfront.PriceClass.PRICE_CLASS_ALL,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
    });
    this.productMediaUrl = `https://${distribution.distributionDomainName}`;

    new CfnOutput(this, "UserMediaBucket", { value: this.userMedia.bucketName });
    new CfnOutput(this, "ProductMediaBucket", { value: this.productMedia.bucketName });
    new CfnOutput(this, "ProductMediaUrl", { value: this.productMediaUrl });
  }
}
