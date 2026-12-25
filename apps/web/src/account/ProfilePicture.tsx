import { pictureCacheControl, pictureType } from "@homie/shared/schemas/picture";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { updateUserAttributes } from "aws-amplify/auth";
import axios from "axios";
import { useTranslation } from "react-i18next";
import { trpc } from "../lib/trpc";
import { userPictureUrl } from "../lib/userPicture";
import { resizePicture } from "./resizePicture";
import { userAttributesQuery } from "./userAttributes";

/** Shows, uploads and removes the user's picture. Uploads go straight to S3 with a signed link. */
export function ProfilePicture() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: attributes } = useQuery(userAttributesQuery);
  const pictureUrl = userPictureUrl(attributes?.picture);
  const hasPicture = Boolean(attributes?.picture);
  const createUpload = useMutation(trpc.me.createPictureUpload.mutationOptions());
  const deletePicture = useMutation(trpc.me.deletePicture.mutationOptions());

  const refresh = () => queryClient.invalidateQueries(userAttributesQuery);

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const picture = await resizePicture(file);
      const { url, path } = await createUpload.mutateAsync({ bytes: picture.size });
      await axios.put(url, picture, {
        headers: { "Content-Type": pictureType, "Cache-Control": pictureCacheControl },
      });
      await updateUserAttributes({ userAttributes: { picture: path } });
    },
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: async () => {
      await deletePicture.mutateAsync();
      await updateUserAttributes({ userAttributes: { picture: "" } });
    },
    onSuccess: refresh,
  });

  const busy = upload.isPending || remove.isPending;

  return (
    <Stack spacing={2}>
      {(upload.isError || remove.isError) && (
        <Alert severity="error">
          {t(upload.isError ? "account.picture.uploadError" : "account.errors.general")}
        </Alert>
      )}
      <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
        <Avatar
          // The address stays the same, so a new picture needs a nudge to show on this page.
          src={
            pictureUrl && upload.isSuccess ? `${pictureUrl}?v=${upload.submittedAt}` : pictureUrl
          }
          alt={t("account.picture.alt")}
          sx={{ width: 80, height: 80 }}
        />
        <Button component="label" variant="outlined" color="inherit" disabled={busy}>
          {t(hasPicture ? "account.picture.change" : "account.picture.add")}
          <input
            type="file"
            accept="image/*"
            hidden
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = ""; // so choosing the same file again still works
              if (!file) return;
              remove.reset();
              upload.mutate(file);
            }}
          />
        </Button>
        {hasPicture && (
          <Button
            color="inherit"
            disabled={busy}
            onClick={() => {
              upload.reset();
              remove.mutate();
            }}
          >
            {t("account.picture.remove")}
          </Button>
        )}
      </Stack>
    </Stack>
  );
}
