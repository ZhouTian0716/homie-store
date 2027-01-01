import { zodResolver } from "@hookform/resolvers/zod";
import { formatDateTime } from "@homie/shared/dates";
import { policyFieldsSchema, type AdminPolicy, type PolicyId } from "@homie/shared/schemas/policy";
import {
  Alert,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { queryClient } from "../../lib/queryClient";
import { trpc } from "../../lib/trpc";
import { uploadPolicyImage } from "../uploadPolicyImage";
import { RichTextEditor } from "./RichTextEditor";

interface PolicyFormProps {
  id: PolicyId;
  policy: AdminPolicy;
  onDirtyChange: (dirty: boolean) => void;
}

/** Edits one policy in one language. */
export function PolicyForm({ id, policy, onDirtyChange }: PolicyFormProps) {
  const [uploading, setUploading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { control, register, handleSubmit, reset, formState } = useForm({
    resolver: zodResolver(policyFieldsSchema),
    defaultValues: { title: policy.title, content: policy.content },
  });
  const { errors, isDirty } = formState;

  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);

  const save = useMutation(
    trpc.admin.policies.save.mutationOptions({
      onSuccess: (saved, { title, content, publish }) => {
        queryClient.setQueryData(trpc.admin.policies.get.queryKey(id), saved);
        reset({ title, content });
        toast.success(publish ? "Published" : "Draft saved");
      },
      onSettled: () => setConfirming(false),
    })
  );
  const submit = (publish: boolean) =>
    handleSubmit(
      (values) => save.mutate({ ...id, ...values, updatedAt: policy.updatedAt, publish }),
      () => setConfirming(false)
    )();

  const busy = save.isPending || uploading;
  const isLive = policy.publishedAt !== null && policy.publishedAt === policy.updatedAt;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit(false);
      }}
    >
      <Stack spacing={3}>
        <Stack
          direction="row"
          spacing={2}
          useFlexGap
          sx={{ alignItems: "center", flexWrap: "wrap" }}
        >
          <Status policy={policy} changed={isDirty} />
          <Typography variant="body2" sx={{ color: "text.secondary", flexGrow: 1 }}>
            {policy.publishedAt
              ? `Last published ${formatDateTime(policy.publishedAt)}`
              : "Shoppers can't see this yet"}
          </Typography>
          <Button type="submit" variant="outlined" color="inherit" disabled={busy || !isDirty}>
            Save draft
          </Button>
          <Button
            variant="contained"
            disabled={busy || (isLive && !isDirty)}
            onClick={() => setConfirming(true)}
          >
            Publish
          </Button>
        </Stack>

        {save.error && (
          <Alert severity="error">
            {/* The API words this one for the admin. */}
            {save.error.data?.code === "CONFLICT"
              ? save.error.message
              : "Could not save. Please try again."}
          </Alert>
        )}
        {errors.content && (
          <Alert severity="error">
            This text can&apos;t be saved. It is too long, or has something the editor does not
            support.
          </Alert>
        )}

        <TextField
          {...register("title")}
          label="Title"
          disabled={save.isPending}
          error={Boolean(errors.title)}
          helperText={errors.title && "Enter a title, up to 200 characters"}
        />
        <Controller
          control={control}
          name="content"
          render={({ field }) => (
            <RichTextEditor
              label="Policy text"
              initialContent={policy.content}
              onChange={field.onChange}
              uploadImage={uploadPolicyImage}
              onUploadingChange={setUploading}
              disabled={save.isPending}
            />
          )}
        />
      </Stack>

      <Dialog open={confirming} onClose={() => setConfirming(false)}>
        <DialogTitle>Publish this policy?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Shoppers will see it straight away. The version they see now is kept in our records.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" disabled={save.isPending} onClick={() => setConfirming(false)}>
            Cancel
          </Button>
          <Button variant="contained" disabled={save.isPending} onClick={() => void submit(true)}>
            Publish now
          </Button>
        </DialogActions>
      </Dialog>
    </form>
  );
}

function Status({ policy, changed }: { policy: AdminPolicy; changed: boolean }) {
  if (changed) return <Chip size="small" color="warning" label="Unsaved changes" />;
  if (!policy.publishedAt) return <Chip size="small" label="Not published" />;
  if (policy.publishedAt !== policy.updatedAt) {
    return <Chip size="small" color="info" label="Draft not published" />;
  }
  return <Chip size="small" color="success" label="Published" />;
}
