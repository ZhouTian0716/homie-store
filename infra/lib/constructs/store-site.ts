import { CfnOutput, Duration, RemovalPolicy, Stack } from "aws-cdk-lib";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import { Construct } from "constructs";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { EnvName } from "../config";

export interface StoreSiteProps {
  readonly envName: EnvName;
  /** Storefront ID, e.g. `jewellery`. A second storefront is one more StoreSite. */
  readonly storeId: string;
  /** Folder with the built web app (`apps/web/dist`). */
  readonly webDistPath: string;
  /** Settings for the web app, uploaded as `/config.js`. Public: no secrets. */
  readonly webConfig: Record<string, unknown>;
  /** Keep the bucket when the stack is deleted (prod). Dev buckets are emptied and removed. */
  readonly retain: boolean;
}

/**
 * One storefront's website: a private S3 bucket served only through CloudFront (Origin Access
 * Control), on CloudFront's free `*.cloudfront.net` address until a domain is bought.
 */
export class StoreSite extends Construct {
  readonly bucket: s3.Bucket;
  readonly distribution: cloudfront.Distribution;

  constructor(scope: Construct, id: string, props: StoreSiteProps) {
    super(scope, id);

    if (!existsSync(join(props.webDistPath, "index.html"))) {
      throw new Error(
        `No web build found at ${props.webDistPath}. Run "pnpm --filter @homie/web build" first.`
      );
    }

    this.bucket = new s3.Bucket(this, "Bucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: props.retain,
      removalPolicy: props.retain ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
      autoDeleteObjects: !props.retain,
    });

    const securityHeaders = new cloudfront.ResponseHeadersPolicy(this, "SecurityHeaders", {
      comment: `Security headers for the ${props.storeId} storefront`,
      securityHeadersBehavior: {
        strictTransportSecurity: {
          accessControlMaxAge: Duration.days(365),
          includeSubdomains: true,
          override: true,
        },
        contentTypeOptions: { override: true },
        frameOptions: { frameOption: cloudfront.HeadersFrameOption.DENY, override: true },
        referrerPolicy: {
          referrerPolicy: cloudfront.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN,
          override: true,
        },
      },
    });

    this.distribution = new cloudfront.Distribution(this, "Distribution", {
      comment: `${props.storeId} storefront distribution (${props.envName})`,
      defaultRootObject: "index.html",
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(this.bucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        responseHeadersPolicy: securityHeaders,
        compress: true,
      },
      // Single-page app: paths like /en-au/rings have no file in S3 (S3 answers 403 through OAC),
      // so CloudFront serves index.html and React Router shows the right page.
      errorResponses: [403, 404].map((httpStatus) => ({
        httpStatus,
        responseHttpStatus: 200,
        responsePagePath: "/index.html",
        ttl: Duration.seconds(0),
      })),
      // All edge locations, including Australia/NZ (not in the cheaper price classes)
      // and Hong Kong/Singapore, which serve visitors from mainland China.
      priceClass: cloudfront.PriceClass.PRICE_CLASS_ALL,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
    });

    const source = s3deploy.Source.asset(props.webDistPath, {
      exclude: ["config.js"], // The local settings; replaced below.
    });
    const webConfig = s3deploy.Source.data(
      "config.js",
      `window.homieConfig = ${Stack.of(this).toJsonString(props.webConfig)};\n`
    );

    // Hashed build files never change: cache for a year.
    const deployAssets = new s3deploy.BucketDeployment(this, "DeployAssets", {
      sources: [source],
      destinationBucket: this.bucket,
      exclude: ["*"],
      include: ["assets/*"],
      cacheControl: [
        s3deploy.CacheControl.setPublic(),
        s3deploy.CacheControl.maxAge(Duration.days(365)),
        s3deploy.CacheControl.immutable(),
      ],
      // Old hashed files are kept so pages already open in a browser can still load them.
      prune: false,
    });

    // index.html and other unhashed files: always re-checked, then the CDN cache is cleared.
    const deployRoot = new s3deploy.BucketDeployment(this, "DeployRoot", {
      sources: [source, webConfig],
      destinationBucket: this.bucket,
      exclude: ["assets/*"],
      cacheControl: [s3deploy.CacheControl.noCache()],
      prune: false,
      distribution: this.distribution,
      distributionPaths: ["/*"],
    });
    deployRoot.node.addDependency(deployAssets);

    new CfnOutput(this, "SiteUrl", {
      description: `${props.storeId} storefront URL`,
      value: `https://${this.distribution.distributionDomainName}`,
    });
  }
}
