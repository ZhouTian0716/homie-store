# Validation (Zod)

All validation uses Zod 4. The version is set once, in `pnpm-workspace.yaml`.

## Where schemas live

- **Shared by the website and the API:** `packages/shared/src/schemas`, one file per topic. Write each schema once, and build variations from it with `.extend()` or `.shape`.
- **Database records:** `apps/api/src/db/entities.ts`. They can hold private fields, so never send a record to the website as it is. Repositories parse what they read.

## Types

Get types from the schema. Don't write the same type by hand.

```ts
export const moneySchema = z.object({
  amount: z.number().int().nonnegative(),
  currency: z.enum(["AUD", "CNY"]),
});
export type Money = z.infer<typeof moneySchema>;
```

Name schemas `somethingSchema`, and the type `Something`.

## API

- Every tRPC procedure that takes input has `.input(schema)`, and every one that returns data has `.output(schema)`.
- The output schema lists exactly what may leave the API. Zod drops other fields, which keeps private ones, such as `supplierId`, away from shoppers.
- Limit the length of text and lists in inputs, for example `z.string().max(100)`.

## Forms

Use React Hook Form with `zodResolver` and the same schema as the API, so both accept the same values. Checking in the form is for convenience: the API always checks again.

## Keeping the website small

Code that loads on every page (header, footer, home page) imports only types from the schemas, so Zod is not in the first download:

```ts
import type { ProductList } from "@homie/shared/schemas/product";
```

Pages that load on demand, such as the admin portal, can import the schemas themselves.
