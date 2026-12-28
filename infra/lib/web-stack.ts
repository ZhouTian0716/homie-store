import { Stack, type StackProps } from "aws-cdk-lib";
import type { Construct } from "constructs";
import type { AuthConfig } from "./auth-stack";
import type { EnvName } from "./config";
import { StoreSite } from "./constructs/store-site";

export interface WebStackProps extends StackProps {
  readonly envName: EnvName;
  readonly webDistPath: string;
  readonly apiUrl: string;
  /** Without it, the site has no sign-in and no admin portal. */
  readonly auth?: AuthConfig;
  /** Address of the user media bucket. Profile pictures load from here. */
  readonly userMediaUrl?: string;
  /** Address of the product media. */
  readonly productMediaUrl?: string;
}

/** Storefront websites. `jewellery` now; another storefront = one more StoreSite. */
export class WebStack extends Stack {
  readonly jewellery: StoreSite;

  constructor(scope: Construct, id: string, props: WebStackProps) {
    super(scope, id, props);

    this.jewellery = new StoreSite(this, "Jewellery", {
      storeId: "jewellery",
      webDistPath: props.webDistPath,
      retain: props.envName === "prod",
      envName: props.envName,
      // Read by apps/web/src/config/api.ts.
      webConfig: {
        apiUrl: props.apiUrl,
        demoPage: props.envName === "dev",
        demoNotice: props.envName !== "prod",
        auth: props.auth,
        userMediaUrl: props.userMediaUrl,
        productMediaUrl: props.productMediaUrl,
      },
    });
  }
}
