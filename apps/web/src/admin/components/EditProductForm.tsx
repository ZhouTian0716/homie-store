import { zodResolver } from "@hookform/resolvers/zod";
import {
  productStatusSchema,
  productUpdateInputSchema,
  type AdminProduct,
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
import { SaveError } from "./SaveError";

interface EditProductFormProps {
  product: AdminProduct;
  onClose: () => void;
}

/** Edits a product, without its variants: those are edited in the Products table. */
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
          disabled={save.isPending || uploading || !isDirty}
        >
          Confirm
        </Button>
      </Box>
    </form>
  );
}
