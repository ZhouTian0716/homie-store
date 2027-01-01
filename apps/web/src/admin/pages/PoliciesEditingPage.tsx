import { DEFAULT_LOCALE, ENABLED_LOCALES, LOCALES } from "@homie/shared";
import { policyTypeSchema, type PolicyId } from "@homie/shared/schemas/policy";
import { Alert, CircularProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { trpc } from "../../lib/trpc";
import { PolicyForm } from "../components/PolicyForm";
import { policyLabels } from "../labels";

export function PoliciesEditingPage() {
  const [id, setId] = useState<PolicyId>({ type: "privacy", locale: DEFAULT_LOCALE });
  const [dirty, setDirty] = useState(false);
  // Loaded once per visit: a reload in the background must not replace what someone is editing.
  const { data: policy, isError } = useQuery(
    trpc.admin.policies.get.queryOptions(id, { staleTime: Infinity, gcTime: 0 })
  );

  // Makes the browser ask before closing or reloading the page.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const open = (change: Partial<PolicyId>) => {
    if (dirty && !window.confirm("Leave without saving your changes?")) return;
    setDirty(false);
    setId({ ...id, ...change });
  };

  return (
    <>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        Policies
      </Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 3 }}>
        <TextField
          select
          label="Policy"
          value={id.type}
          onChange={(event) => open({ type: policyTypeSchema.parse(event.target.value) })}
          sx={{ minWidth: 220 }}
        >
          {policyTypeSchema.options.map((type) => (
            <MenuItem key={type} value={type}>
              {policyLabels[type]}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Language"
          value={id.locale}
          onChange={(event) => open({ locale: event.target.value as PolicyId["locale"] })}
          sx={{ minWidth: 220 }}
        >
          {ENABLED_LOCALES.map((locale) => (
            <MenuItem key={locale} value={locale}>
              {LOCALES[locale].label}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
      {isError && (
        <Alert severity="error">Could not load the policy. Please reload the page.</Alert>
      )}
      {!policy && !isError && <CircularProgress aria-label="Loading" />}
      {policy && (
        <PolicyForm
          key={`${id.type} ${id.locale}`}
          id={id}
          policy={policy}
          onDirtyChange={setDirty}
        />
      )}
    </>
  );
}
