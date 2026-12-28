import { zodResolver } from "@hookform/resolvers/zod";
import {
  variantInputSchema,
  type AdminProduct,
  type AdminVariant,
  type VariantInput,
} from "@homie/shared/schemas/product";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { trpc } from "../../lib/trpc";
import { emptyVariant } from "../emptyVariant";
import { showSavedProduct } from "../showSavedProduct";
import { DialogForm } from "./DialogForm";
import { MediaEditor } from "./MediaEditor";
import { VariantFields } from "./VariantFields";

interface VariantFormProps {
  product: AdminProduct;
  /** The variant to edit. Without it, the form adds a new one. */
  variant?: AdminVariant;
  onClose: () => void;
}

/** Adds or edits one variant of a product. */
export function VariantForm({ product, variant, onClose }: VariantFormProps) {
  const { productId } = product;
  // The version this form started from, even if the table loads a newer one meanwhile.
  const [opened] = useState(variant);
  const [uploading, setUploading] = useState(false);
  const { data: categories } = useQuery(trpc.admin.categories.list.queryOptions());
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(variantFormSchema),
    defaultValues: { variant: opened ? toInput(opened) : newVariantOf(product) },
  });

  const onSuccess = (saved: AdminProduct) => {
    showSavedProduct(saved);
    onClose();
  };
  const create = useMutation(trpc.admin.products.createVariant.mutationOptions({ onSuccess }));
  const update = useMutation(trpc.admin.products.updateVariant.mutationOptions({ onSuccess }));

  return (
    <DialogForm
      title={opened ? "Edit variant" : "New variant"}
      onSubmit={handleSubmit((values) =>
        opened
          ? update.mutate({
              ...values,
              productId,
              variantId: opened.variantId,
              updatedAt: opened.updatedAt,
            })
          : create.mutate({ ...values, productId })
      )}
      onClose={onClose}
      saving={create.isPending || update.isPending}
      waiting={uploading}
      error={create.error ?? update.error}
    >
      <Controller
        control={control}
        name="variant"
        render={({ field: { value, onChange }, formState }) => (
          <>
            <VariantFields
              value={value}
              onChange={onChange}
              errors={formState.errors.variant}
              options={
                categories
                  ?.find(({ categoryId }) => categoryId === product.categoryId)
                  ?.attributes.filter(({ id }) => id in value.optionValues) ?? []
              }
              markets={product.markets}
            />
            <MediaEditor
              productId={productId}
              media={value.media}
              onChange={(media) => onChange({ ...value, media })}
              onUploadingChange={setUploading}
              errors={formState.errors.variant?.media}
            />
          </>
        )}
      />
    </DialogForm>
  );
}

const variantFormSchema = z.object({ variant: variantInputSchema });

const toInput = (variant: AdminVariant): VariantInput => ({
  sku: variant.sku,
  optionValues: variant.optionValues,
  basePrice: variant.basePrice,
  prices: variant.prices.flatMap(({ marketId, price, source }) =>
    price && source === "manual" ? [{ marketId, price }] : []
  ),
  fulfilment: variant.fulfilment,
  stock: variant.stock,
  weightGrams: variant.weightGrams,
  media: variant.media ?? [],
});

/** Empty, with the same options to choose as the product's other variants. */
const newVariantOf = ({ variants }: AdminProduct): VariantInput => ({
  ...emptyVariant,
  optionValues: Object.fromEntries(
    Object.keys(variants[0]?.optionValues ?? {}).map((id) => [id, ""])
  ),
});
