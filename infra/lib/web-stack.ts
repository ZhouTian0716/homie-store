import { Stack, type StackProps } from "aws-cdk-lib";
import type { Construct } from "constructs";
import type { EnvName } from "./config";
import { StoreSite } from "./constructs/store-site";

export interface WebStackProps extends StackProps {
  readonly envName: EnvName;
  readonly webDistPath: string;
  readonly apiUrl: string;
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
      },
    });
  }
}
