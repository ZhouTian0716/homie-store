import { categoryNodeSchema } from "@homie/shared/schemas/catalogue";
import { cached } from "../../lib/cache.js";
import { router } from "../../trpc/init.js";
import { storeProcedure } from "../../trpc/store.js";
import { listCategories } from "./repository.js";
import { buildTree } from "./service.js";

export const categoriesRouter = router({
  tree: storeProcedure
    .output(categoryNodeSchema.array())
    .query(async ({ ctx: { store, locale } }) => {
      const { storeId } = store;
      return buildTree(
        await cached(`categories:${storeId}`, () => listCategories(storeId)),
        locale
      );
    }),
});
