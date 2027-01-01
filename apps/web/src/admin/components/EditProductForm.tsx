import { zodResolver } from "@hookform/resolvers/zod";
import {
  productStatusSchema,
  productUpdateInputSchema,
  type AdminProductDetail,
} from "@homie/shared/schemas/product";
import { Box, Button, MenuItem, Stack, TextField } from "@mui/material";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { trpc } from "../../lib/trpc";
import { statusLabels } from "../labels";
import { showSavedProduct } from "../adminProducts";
import { useLeaveWarning } from "../useLeaveWarning";
import { MediaEditor } from "./MediaEditor";
import { ProductContentEditor } from "./ProductContentEditor";
import { SaveError } from "./SaveError";

interface EditProductFormProps {
  detail: AdminProductDetail;
  onClose: () => void;
}

/** Edits a product, without its variants: those are edited in the Products table. */
export function EditProductForm({ detail, onClose }: EditProductFormProps) {
  const { product, description, descriptionZh, content } = detail;
  // A count, because pictures and both languages can upload at the same time.
  const [uploads, setUploads] = useState(0);
  const handleUploadingChange = (started: boolean) =>
    setUploads((count) => count + (started ? 1 : -1));
  const { control, register, handleSubmit, formState } = useForm({
    resolver: zodResolver(productUpdateInputSchema),
    defaultValues: {
      productId: product.productId,
      updatedAt: product.updatedAt,
      name: product.name,
      nameZh: product.nameZh,
      description,
      descriptionZh,
      status: product.status,
      media: product.media ?? [],
      content: {
        en: { text: content.en.text, publish: false },
        "zh-CN": { text: content["zh-CN"].text, publish: false },
      },
    },
  });
  const { errors, isDirty } = formState;
  const confirmLeave = useLeaveWarning(isDirty);

  const save = useMutation(
    trpc.admin.products.update.mutationOptions({
      onSuccess: (saved) => {
        showSavedProduct(saved);
        toast.success("Product saved");
        onClose();
      },
    })
  );

  return (
    <form
      noValidate
      aria-label="Edit product"
      onSubmit={handleSubmit((values) => save.mutate(values))}
    >
      <Stack spacing={3}>
        <TextField
          {...register("name")}
          label="Name"
          error={Boolean(errors.name)}
          helperText={errors.name && "Enter a name, up to 200 characters"}
        />
        <TextField
          {...register("nameZh")}
          label="Chinese name"
          error={Boolean(errors.nameZh)}
          helperText={errors.nameZh && "Use up to 200 characters"}
        />
        <TextField
          {...register("description")}
          label="Short description"
          multiline
          minRows={2}
          error={Boolean(errors.description)}
          helperText={errors.description && "Enter a description, up to 2000 characters"}
        />
        <TextField
          {...register("descriptionZh")}
          label="Chinese short description"
          multiline
          minRows={2}
          error={Boolean(errors.descriptionZh)}
          helperText={errors.descriptionZh && "Use up to 2000 characters"}
        />
        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <TextField {...field} select label="Status">
              {productStatusSchema.options.map((status) => (
                <MenuItem key={status} value={status}>
                  {statusLabels[status]}
                </MenuItem>
              ))}
            </TextField>
          )}
        />
        <Controller
          control={control}
          name="media"
          render={({ field }) => (
            <MediaEditor
              productId={product.productId}
              media={field.value}
              onChange={field.onChange}
              onUploadingChange={handleUploadingChange}
              errors={errors.media}
            />
          )}
        />
        <Controller
          control={control}
          name="content"
          render={({ field }) => (
            <ProductContentEditor
              productId={product.productId}
              saved={content}
              value={field.value}
              onChange={field.onChange}
              onUploadingChange={handleUploadingChange}
              errors={errors.content}
              disabled={save.isPending}
            />
          )}
        />
        <SaveError error={save.error} />
      </Stack>
      {/* Stays in view at the bottom right, however many pictures there are. */}
      <Box
        sx={{
          position: "sticky",
          bottom: 0,
          zIndex: 1,
          display: "flex",
          justifyContent: "flex-end",
          gap: 1,
          mt: 3,
          py: 2,
          bgcolor: "background.default",
          borderTop: 1,
          borderColor: "divider",
        }}
      >
        <Button
          color="inherit"
          disabled={save.isPending}
          onClick={() => {
            if (confirmLeave()) onClose();
          }}
        >
          Back
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={save.isPending || uploads > 0 || !isDirty}
        >
          Confirm
        </Button>
      </Box>
    </form>
  );
}
