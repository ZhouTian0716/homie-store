import { zodResolver } from "@hookform/resolvers/zod";
import {
  productStatusSchema,
  productUpdateInputSchema,
  type AdminProduct,
} from "@homie/shared/schemas/product";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { trpc } from "../../lib/trpc";
import { statusLabels } from "../labels";
import { showSavedProduct } from "../showSavedProduct";
import { DialogForm } from "./DialogForm";
import { MediaEditor } from "./MediaEditor";

interface EditProductFormProps {
  product: AdminProduct;
  onClose: () => void;
}

/** The content of the edit dialog on the Products page. */
export function EditProductForm({ product, onClose }: EditProductFormProps) {
  const [uploading, setUploading] = useState(false);
  const { control, register, handleSubmit, formState } = useForm({
    resolver: zodResolver(productUpdateInputSchema),
    defaultValues: {
      productId: product.productId,
      updatedAt: product.updatedAt,
      name: product.name,
      nameZh: product.nameZh,
      status: product.status,
      media: product.media ?? [],
    },
  });
  const { errors } = formState;

  const save = useMutation(
    trpc.admin.products.update.mutationOptions({
      onSuccess: (saved) => {
        showSavedProduct(saved);
        onClose();
      },
    })
  );

  return (
    <DialogForm
      title="Edit product"
      onSubmit={handleSubmit((values) => save.mutate(values))}
      onClose={onClose}
      saving={save.isPending}
      waiting={uploading}
      error={save.error}
    >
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
            onUploadingChange={setUploading}
            errors={errors.media}
          />
        )}
      />
    </DialogForm>
  );
}
