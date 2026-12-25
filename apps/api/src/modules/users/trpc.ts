import { userSchema } from "@homie/shared/schemas/user";
import { adminProcedure, router } from "../../trpc/init.js";
import { listUsers } from "./service.js";

export const usersAdminRouter = router({
  list: adminProcedure.output(userSchema.array()).query(() => listUsers()),
});
