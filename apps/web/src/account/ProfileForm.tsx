import { zodResolver } from "@hookform/resolvers/zod";
import {
  fromCognitoAttributes,
  profileSchema,
  toCognitoAttributes,
  type Profile,
  type ProfileInput,
} from "@homie/shared/schemas/user-profile";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { updateUserAttributes } from "aws-amplify/auth";
import { FormProvider, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { errorKey } from "./errorKey";
import { userAttributesQuery } from "./userAttributes";
import { NameFields, OptionalProfileFields } from "./ProfileFields";

/** The user's own details, read from and saved to Cognito. */
export function ProfileForm() {
  const { t } = useTranslation();
  const { data, error } = useQuery(userAttributesQuery);
  if (error) return <Alert severity="error">{t(errorKey(error))}</Alert>;
  return data ? <LoadedProfileForm profile={fromCognitoAttributes(data)} /> : null;
}

function LoadedProfileForm({ profile }: { profile: ProfileInput }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const form = useForm<ProfileInput, unknown, Profile>({
    resolver: zodResolver(profileSchema),
    defaultValues: profile,
  });
  const save = useMutation({
    mutationFn: (values: Profile) =>
      updateUserAttributes({ userAttributes: toCognitoAttributes(values) }),
    onSuccess: (_, values) => {
      form.reset(values);
      void queryClient.invalidateQueries(userAttributesQuery);
      toast.success(t("account.profile.saved"));
    },
  });

  return (
    <FormProvider {...form}>
      <Stack
        component="form"
        noValidate
        onSubmit={form.handleSubmit((values) => save.mutate(values))}
        spacing={2}
      >
        {save.error && <Alert severity="error">{t(errorKey(save.error))}</Alert>}
        <NameFields />
        <OptionalProfileFields />
        <Button
          type="submit"
          variant="contained"
          disabled={save.isPending || !form.formState.isDirty}
          sx={{ alignSelf: "flex-start" }}
        >
          {t("account.profile.save")}
        </Button>
      </Stack>
    </FormProvider>
  );
}
