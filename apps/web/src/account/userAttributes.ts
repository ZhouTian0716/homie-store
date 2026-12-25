import { queryOptions } from "@tanstack/react-query";
import { fetchUserAttributes } from "aws-amplify/auth";

/** The signed-in user's details in Cognito. */
export const userAttributesQuery = queryOptions({
  queryKey: ["user-attributes"],
  queryFn: () => fetchUserAttributes(),
});
