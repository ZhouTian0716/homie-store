# tRPC or axios? How the web app calls the API

Decided 2026-12-25 (Tech Stack D17): **tRPC for our own API, axios for everything else, React Query on top of both.**

## Quick choice

| I want to...                                           | Use                     |
| ------------------------------------------------------ | ----------------------- |
| Read or change our own data (products, cart, quotes)   | tRPC                    |
| Upload a file to S3 with a presigned URL               | axios                   |
| Call another company's API that allows browser calls   | axios                   |
| Call another company's API that needs a secret key     | axios **in `apps/api`** |
| Call a plain REST route of ours                        | axios                   |
| Receive a payment webhook (Stripe, WeChat Pay, Alipay) | REST route in Express   |
| Health check                                           | REST route in Express   |
| Give the API to someone who isn't using our TypeScript | REST route in Express   |

Never put a secret key in the web app: anyone can read it in the browser.

## What each one does

- **tRPC** lets the web app call API functions with full types. It sends its own requests and does not use axios.
- **axios** sends HTTP requests to any address. It doesn't know what comes back, so check the response with Zod.
- **React Query** handles loading, errors, caching and refetching. It works with both.
- **Zod** describes and checks data. Each schema is written once in `packages/shared`.

## Why tRPC for our own API

- One schema gives us the form rules, the API check and the TypeScript types.
- Change the API and TypeScript shows every place in the web app that breaks.
- No URLs or response types to write by hand.

The costs: it only suits TypeScript callers, and web and API must be deployed together when a procedure changes in a breaking way. Someone with an old page still open may see errors until they refresh.

## Adding a tRPC call

**1. Schema** in `packages/shared/src/schemas/<area>.ts`

```ts
export const quoteInputSchema = z.object({ quantity: z.number().int().min(1).max(100) });
export type QuoteInput = z.infer<typeof quoteInputSchema>;
```

**2. API** in `apps/api/src/modules/<area>/trpc.ts`, then add it to `apps/api/src/trpc/router.ts`

```ts
export const quoteRouter = router({
  create: publicProcedure
    .input(quoteInputSchema)
    .output(quoteSchema)
    .mutation(({ input }) => createQuote(input)),
});
```

Use `.query()` to read and `.mutation()` to change something. Keep the real logic in `service.ts`. Always set `.output()`: it removes fields the schema doesn't list, so private data such as supplier details can't leak.

**3. Web**

```tsx
// read
const { data, isPending, isError } = useQuery(trpc.products.list.queryOptions({ category }));

// change, then refresh what is on screen
const create = useMutation(
  trpc.quote.create.mutationOptions({
    onSuccess: () => queryClient.invalidateQueries(trpc.quote.pathFilter()),
  })
);

// form with the same rules as the API
const form = useForm({ resolver: zodResolver(quoteInputSchema) });
```

## Making an axios call

Our own REST route, through `http` from `apps/web/src/lib/http.ts`:

```ts
const { data } = useQuery({
  queryKey: ["rest", "demo-data"],
  queryFn: async ({ signal }) => {
    const response = await http.get<unknown>("/demo/demo-data", { signal });
    return demoItemSchema.parse(response.data); // checks the data and gives it a type
  },
});
```

S3 upload: get the URL with tRPC, then send the file with axios. Use plain `axios` here, not `http`, because `http` is for our API and may later add login tokens, which must not go to S3.

```ts
const { url } = await createUploadUrl.mutateAsync({ contentType: file.type });
await axios.put(url, file, { headers: { "Content-Type": file.type } });
```

## Rules

1. Never write a type by hand if a Zod schema exists. Use `z.infer`.
2. Never trust an axios response. Use `schema.parse(response.data)`.
3. Always go through React Query, not `useEffect` + `useState`.
4. The web app imports only the `AppRouter` **type** from `@homie/api`, never server code.
5. Form checks are for the user's convenience. The API check is the one that protects us.

## Working example

Run `pnpm dev` and open <http://localhost:5173/en-au/demo>. It shows a tRPC query, a tRPC mutation with a form, and an axios call.

- Schema: [demo.ts](../../packages/shared/src/schemas/demo.ts)
- API: [trpc.ts](../../apps/api/src/modules/demo/trpc.ts) and [service.ts](../../apps/api/src/modules/demo/service.ts)
- Web: [DemoPage.tsx](../../apps/web/src/pages/DemoPage.tsx)

Other names in the snippets above (`products`, `quote`, `createUploadUrl`) are examples and don't exist yet.
