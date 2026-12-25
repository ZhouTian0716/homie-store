import {
  pictureCacheControl,
  pictureType,
  pictureUploadInputSchema,
  pictureUploadSchema,
} from "@homie/shared/schemas/picture";
import { createUploadUrl, deleteFile, userMediaPath } from "../../lib/user-media.js";
import { customerProcedure, router } from "../../trpc/init.js";

/** The signed-in user's own files. Their details are in Cognito, which the website calls itself. */
export const meRouter = router({
  createPictureUpload: customerProcedure
    .input(pictureUploadInputSchema)
    .output(pictureUploadSchema)
    .mutation(async ({ ctx, input }) => {
      const path = userMediaPath.picture(ctx.user.id);
      const url = await createUploadUrl({
        path,
        contentType: pictureType,
        cacheControl: pictureCacheControl,
        bytes: input.bytes,
      });
      return { path, url };
    }),
  deletePicture: customerProcedure.mutation(({ ctx }) =>
    deleteFile(userMediaPath.picture(ctx.user.id))
  ),
});
