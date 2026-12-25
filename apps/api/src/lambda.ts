import { configure } from "@codegenie/serverless-express";
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { app } from "./app.js";

/** Lambda entry point, called by API Gateway (HTTP API). Bundled by infra/lib/api-stack.ts. */
export const handler = configure<APIGatewayProxyEventV2, APIGatewayProxyResultV2>({ app });
