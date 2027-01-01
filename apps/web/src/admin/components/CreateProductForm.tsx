import { zodResolver } from "@hookform/resolvers/zod";
import { marketIdSchema } from "@homie/shared/schemas/catalogue";
import { productCreateInputSchema, type ProductCreateInput } from "@homie/shared/schemas/product";
import Alert from "@mui/material/Alert";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";
import { trpc } from "../../lib/trpc";
import { emptyVariant } from "../emptyVariant";
import { showSavedProduct } from "../adminProducts";
import { DialogForm } from "./DialogForm";
import { NumberField } from "./NumberField";
import { VariantFields } from "./VariantFields";

const defaultValues: ProductCreateInput = {
  name: "",
  nameZh: "",
  slug: "",
  description: "",
  descriptionZh: "",
  categoryId: "",
  markets: [...marketIdSchema.options],
  attributes: {},
  minOrderQty: 1,
  leadTimeDays: 30,
  variant: emptyVariant,
};

/** Adds a product with its first variant. More variants and pictures are added afterwards. */
export function CreateProductForm({ onClose }: { onClose: () => void }) {
  const { data: categories = [], isError } = useQuery(trpc.admin.categories.list.queryOptions());
  const { control, register, handleSubmit, setValue, formState } = useForm({
    resolver: zodResolver(productCreateInputSchema),
    defaultValues,
  });
  const { errors, dirtyFields } = formState;
  const [categoryId, markets, attributes, variant] = useWatch({
    control,
    name: ["categoryId", "markets", "attributes", "variant"],
  });
  const available = categories.find((item) => item.categoryId === categoryId)?.attributes ?? [];

  const create = useMutation(
    trpc.admin.products.create.mutationOptions({
      onSuccess: (saved) => {
        showSavedProduct(saved);
        onClose();
      },
    })
  );

  /** An attribute is the same for the whole product, or chosen per variant, or not set. */
  const setAttribute = (id: string, value: string | number | null) => {
    const otherAttributes = without(attributes, id);
    const otherOptions = without(variant.optionValues, id);
    setValue(
      "attributes",
      value === null || value === "" || value === differs
        ? otherAttributes
        : { ...otherAttributes, [id]: value }
    );
    setValue("variant", {
      ...variant,
      optionValues: value === differs ? { ...otherOptions, [id]: "" } : otherOptions,
    });
  };

  return (
    <DialogForm
      title="New product"
      onSubmit={handleSubmit((values) => {
        // Leaves out a price typed for a market that was removed afterwards.
        const prices = values.variant.prices.filter(({ marketId }) =>
          values.markets.includes(marketId)
        );
        create.mutate({ ...values, variant: { ...values.variant, prices } });
      })}
      onClose={onClose}
      saving={create.isPending}
      error={create.error}
    >
      {isError && <Alert severity="error">Could not load the categories. Please try again.</Alert>}
      <TextField
        {...register("name", {
          // Suggests a web address until someone types their own.
          onChange: (event: { target: { value: string } }) => {
            if (!dirtyFields.slug) setValue("slug", toSlug(event.target.value));
          },
        })}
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
        {...register("slug")}
        label="Web address"
        slotProps={{ inputLabel: { shrink: true } }}
        error={Boolean(errors.slug)}
        helperText={
          errors.slug
            ? "Use small letters, numbers and single dashes"
            : "The last part of the product's link, such as classic-solitaire-ring"
        }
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
        name="markets"
        render={({ field }) => (
          <TextField
            {...field}
            select
            label="Markets"
            slotProps={{ select: { multiple: true } }}
            error={Boolean(errors.markets)}
            helperText={errors.markets && "Choose at least one"}
          >
            {marketIdSchema.options.map((marketId) => (
              <MenuItem key={marketId} value={marketId}>
                {marketId}
              </MenuItem>
            ))}
          </TextField>
        )}
      />
      <Controller
        control={control}
        name="minOrderQty"
        render={({ field: { value, onChange } }) => (
          <NumberField
            label="Minimum order"
            value={value}
            onChange={onChange}
            error={Boolean(errors.minOrderQty)}
            helperText={errors.minOrderQty && wholeNumber}
          />
        )}
      />
      <Controller
        control={control}
        name="leadTimeDays"
        render={({ field: { value, onChange } }) => (
          <NumberField
            label="Lead time (days)"
            value={value}
            onChange={onChange}
            error={Boolean(errors.leadTimeDays)}
            helperText={errors.leadTimeDays && wholeNumber}
          />
        )}
      />
      <Controller
        control={control}
        name="categoryId"
        render={({ field }) => (
          <TextField
            {...field}
            select
            label="Category"
            error={Boolean(errors.categoryId)}
            helperText={errors.categoryId && "Choose one"}
            onChange={(event) => {
              field.onChange(event);
              // Each category has its own attributes.
              setValue("attributes", {});
              setValue("variant", { ...variant, optionValues: {} });
            }}
          >
            {categories.map((category) => (
              <MenuItem key={category.categoryId} value={category.categoryId}>
                {category.name}
              </MenuItem>
            ))}
          </TextField>
        )}
      />
      {available.map(({ id, label, type, options }) => {
        const value = attributes[id];
        return type === "number" ? (
          <NumberField
            key={`${categoryId} ${id}`}
            label={label}
            value={typeof value === "number" ? value : null}
            onChange={(number) => setAttribute(id, number)}
          />
        ) : (
          <TextField
            key={id}
            select
            label={label}
            value={id in variant.optionValues ? differs : (value ?? "")}
            onChange={(event) => setAttribute(id, event.target.value)}
          >
            <MenuItem value="">Not set</MenuItem>
            <MenuItem value={differs}>Differs between variants</MenuItem>
            {options.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        );
      })}
      <Typography variant="subtitle1" component="h3">
        First variant
      </Typography>
      <Controller
        control={control}
        name="variant"
        render={({ field }) => (
          <VariantFields
            value={field.value}
            onChange={field.onChange}
            errors={errors.variant}
            options={available.filter(({ id }) => id in variant.optionValues)}
            markets={markets}
          />
        )}
      />
    </DialogForm>
  );
}

/** The choice that moves an attribute from the product to its variants. */
const differs = "(differs)";
const wholeNumber = "Enter a whole number, 1 or more";

const without = <T,>(record: Record<string, T>, id: string) =>
  Object.fromEntries(Object.entries(record).filter(([key]) => key !== id));

const toSlug = (name: string) =>
  name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-");
