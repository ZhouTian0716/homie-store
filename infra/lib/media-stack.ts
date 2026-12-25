import { CfnOutput, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import * as s3 from "aws-cdk-lib/aws-s3";
import type { Construct } from "constructs";
import { webOrigins, type EnvName } from "./config";

export interface MediaStackProps extends StackProps {
  readonly envName: EnvName;
}

/**
 * Files that belong to a user, in one folder per user (apps/api/src/lib/user-media.ts).
 * Anyone may view a profile picture if they know its path. Everything else is private, nobody can
 * list files, and uploads need a short-lived link signed by the API.
 */
export class MediaStack extends Stack {
  readonly userMedia: s3.Bucket;

  constructor(scope: Construct, id: string, props: MediaStackProps) {
    super(scope, id, props);
    const isProd = props.envName === "prod";

    this.userMedia = new s3.Bucket(this, "UserMedia", {
      // Allows the one public rule below, but still no public files through ACLs.
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ACLS_ONLY,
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
    });

    this.userMedia.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: "PublicProfilePictures",
        principals: [new iam.AnyPrincipal()],
        actions: ["s3:GetObject"],
        resources: [this.userMedia.arnForObjects("users/*/profile/picture.jpg")],
      })
    );

    new CfnOutput(this, "UserMediaBucket", { value: this.userMedia.bucketName });
  }
}
