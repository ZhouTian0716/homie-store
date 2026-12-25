import { zodResolver } from "@hookform/resolvers/zod";
import { demoItemSchema, demoQuoteInputSchema } from "@homie/shared/schemas/demo";
import { Alert, Button, Container, Paper, Stack, TextField, Typography } from "@mui/material";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { http } from "../lib/http";
import { trpc } from "../lib/trpc";

/** Local and dev site only (`demoPage` in config.js): shows how the web app talks to the API. */
export function DemoPage() {
  const { t } = useTranslation();
  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Stack spacing={3}>
        <Typography variant="h4" component="h1">
          {t("demo.title")}
        </Typography>
        <TrpcQuery />
        <TrpcMutation />
        <AxiosQuery />
      </Stack>
    </Container>
  );
}

/** tRPC query: `data` is fully typed from the API, with nothing to declare here. */
function TrpcQuery() {
  const { t } = useTranslation();
  const { data, isError } = useQuery(trpc.demo.get.queryOptions());
  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Typography variant="h6" component="h2">
        {t("demo.queryTitle")}
      </Typography>
      {isError && <Alert severity="error">{t("demo.loadError")}</Alert>}
      {data && <Typography>{t("demo.item", { name: data.name, price: data.price })}</Typography>}
    </Paper>
  );
}

/** tRPC mutation: the form and the API validate with the same Zod schema. */
function TrpcMutation() {
  const { t } = useTranslation();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(demoQuoteInputSchema),
    defaultValues: { quantity: 1 },
  });
  const quote = useMutation(
    trpc.demo.quote.mutationOptions({
      onSuccess: ({ quantity, total }) => toast.success(t("demo.quoteResult", { quantity, total })),
      onError: () => toast.error(t("demo.quoteError")),
    })
  );
  const invalid = Boolean(formState.errors.quantity);
  return (
    <Paper
      variant="outlined"
      component="form"
      noValidate
      onSubmit={handleSubmit((values) => quote.mutate(values))}
      sx={{ p: 3 }}
    >
      <Stack spacing={2}>
        <Typography variant="h6" component="h2">
          {t("demo.mutationTitle")}
        </Typography>
        <TextField
          {...register("quantity", { valueAsNumber: true })}
          type="number"
          label={t("demo.quantity")}
          error={invalid}
          helperText={invalid ? t("demo.quantityInvalid") : " "}
        />
        <Button type="submit" variant="contained" disabled={quote.isPending}>
          {t("demo.submit")}
        </Button>
      </Stack>
    </Paper>
  );
}

/** REST with axios: the response is untyped, so check it with the shared schema. */
function AxiosQuery() {
  const { t } = useTranslation();
  const { data, isError } = useQuery({
    queryKey: ["rest", "demo-data"],
    queryFn: async ({ signal }) => {
      const response = await http.get<unknown>("/demo/demo-data", { signal });
      return demoItemSchema.parse(response.data);
    },
  });
  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Typography variant="h6" component="h2">
        {t("demo.restTitle")}
      </Typography>
      {isError && <Alert severity="error">{t("demo.loadError")}</Alert>}
      {data && <Typography>{t("demo.item", { name: data.name, price: data.price })}</Typography>}
    </Paper>
  );
}
