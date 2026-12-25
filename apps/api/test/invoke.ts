import { configure } from "@codegenie/serverless-express";
import type { APIGatewayProxyEventV2, Context } from "aws-lambda";
import type { RequestListener } from "node:http";

interface Options {
  body?: string;
  headers?: Record<string, string>;
  query?: string;
}

interface Result {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

/** Calls an Express app the way API Gateway does on AWS (HTTP API, payload format 2.0). */
export async function invoke(
  app: RequestListener,
  method: string,
  path: string,
  { body, headers = {}, query = "" }: Options = {}
) {
  const event: APIGatewayProxyEventV2 = {
    version: "2.0",
    routeKey: "$default",
    rawPath: path,
    rawQueryString: query,
    headers: { host: "api.test", ...headers },
    requestContext: {
      accountId: "123456789012",
      apiId: "api",
      domainName: "api.test",
      domainPrefix: "api",
      http: { method, path, protocol: "HTTP/1.1", sourceIp: "127.0.0.1", userAgent: "test" },
      requestId: "request-1",
      routeKey: "$default",
      stage: "$default",
      time: "25/Dec/2026:00:00:00 +0000",
      timeEpoch: 0,
    },
    body,
    isBase64Encoded: false,
  };
  const handler = configure<APIGatewayProxyEventV2, Result>({ app });
  const result = (await handler(event, {} as Context, () => {})) as Result;
  return { ...result, json: result.body ? (JSON.parse(result.body) as unknown) : undefined };
}
