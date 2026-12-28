import type { AdminCategory, MarketId, Money } from "@homie/shared/schemas/catalogue";
import type { VariantInput } from "@homie/shared/schemas/product";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { useQuery } from "@tanstack/react-query";
import type { FieldErrors } from "react-hook-form";
import { trpc } from "../../lib/trpc";
import { fulfilmentLabels } from "../labels";
import { MoneyField, NumberField } from "./NumberField";

interface VariantFieldsProps {
  value: VariantInput;
  onChange: (value: VariantInput) => void;
  errors?: FieldErrors<VariantInput>;
  /** The attributes that differ between the product's variants. */
  options: AdminCategory["attributes"];
  /** Where the product is sold. */
  markets: MarketId[];
}

const priceError = "Enter a price, or leave it empty";

/** Everything about a variant except its pictures and videos. */
export function VariantFields({ value, onChange, errors, options, markets }: VariantFieldsProps) {
  const { data: marketInfo = [] } = useQuery(trpc.markets.list.queryOptions());
  const change = (edit: Partial<VariantInput>) => onChange({ ...value, ...edit });
  const setPrice = (marketId: MarketId, price: Money | null) => {
    const others = value.prices.filter((item) => item.marketId !== marketId);
    change({ prices: price ? [...others, { marketId, price }] : others });
  };

  return (
    <>
      {options.map(({ id, label, options: choices }) => (
        <TextField
          key={id}
          select
          label={label}
          value={value.optionValues[id] ?? ""}
          error={Boolean(errors?.optionValues?.[id])}
          helperText={errors?.optionValues?.[id] && "Choose one"}
          onChange={(event) =>
            change({ optionValues: { ...value.optionValues, [id]: event.target.value } })
          }
        >
          {choices.map((choice) => (
            <MenuItem key={choice.value} value={choice.value}>
              {choice.label}
            </MenuItem>
          ))}
        </TextField>
      ))}
      <TextField
        label="SKU"
        value={value.sku}
        error={Boolean(errors?.sku)}
        helperText={
          errors?.sku ? "Use capital letters, numbers and single dashes" : "Such as RNG-HALDEN-YG-6"
        }
        onChange={(event) => change({ sku: event.target.value.toUpperCase() })}
      />
      <MoneyField
        label={`Base price (${value.basePrice?.currency ?? "AUD"})`}
        currency={value.basePrice?.currency ?? "AUD"}
        value={value.basePrice}
        error={Boolean(errors?.basePrice)}
        helperText={errors?.basePrice ? priceError : "Without a price, it shows as on request"}
        onChange={(basePrice) => change({ basePrice })}
      />
      {marketInfo
        .filter(({ marketId }) => markets.includes(marketId))
        .map(({ marketId, currency }) => {
          const index = value.prices.findIndex((item) => item.marketId === marketId);
          const hasError = Boolean(errors?.prices?.[index]);
          return (
            <MoneyField
              key={marketId}
              label={`Own price in ${marketId} (${currency})`}
              currency={currency}
              value={value.prices[index]?.price ?? null}
              error={hasError}
              helperText={hasError ? priceError : "Leave empty to use the base price"}
              onChange={(price) => setPrice(marketId, price)}
            />
          );
        })}
      <TextField
        select
        label="Availability"
        value={value.fulfilment}
        onChange={(event) =>
          change({ fulfilment: event.target.value as VariantInput["fulfilment"], stock: null })
        }
      >
        {Object.entries(fulfilmentLabels).map(([fulfilment, label]) => (
          <MenuItem key={fulfilment} value={fulfilment}>
            {label}
          </MenuItem>
        ))}
      </TextField>
      {value.fulfilment === "stock" && (
        <NumberField
          label="In stock"
          value={value.stock}
          error={Boolean(errors?.stock)}
          helperText={errors?.stock && "Enter a whole number, 0 or more"}
          onChange={(stock) => change({ stock })}
        />
      )}
      <NumberField
        label="Weight (g)"
        value={value.weightGrams}
        error={Boolean(errors?.weightGrams)}
        helperText={errors?.weightGrams && "Enter a number above 0, or leave it empty"}
        onChange={(weightGrams) => change({ weightGrams })}
      />
    </>
  );
}
