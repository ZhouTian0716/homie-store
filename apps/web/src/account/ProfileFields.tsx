import { addressCountries, genders, type ProfileInput } from "@homie/shared/schemas/user-profile";
import Box from "@mui/material/Box";
import TextField, { type TextFieldProps } from "@mui/material/TextField";
import { useFormContext, type FieldPath } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useLocale } from "../app/useLocale";

type FieldProps = TextFieldProps & { name: FieldPath<ProfileInput>; hint?: string };

/** One input of the surrounding form. `hint` shows the rule; it turns red when broken. */
function Field({ name, hint, ...props }: FieldProps) {
  const { register, getFieldState, formState } = useFormContext<ProfileInput>();
  const { invalid } = getFieldState(name, formState);
  return <TextField {...register(name)} {...props} error={invalid} helperText={hint} fullWidth />;
}

/** A native select, so phones show their own picker. The empty option means "not given". */
function SelectField({ options, ...props }: FieldProps & { options: Record<string, string> }) {
  return (
    <Field {...props} select slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}>
      <option value="" />
      {Object.entries(options).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </Field>
  );
}

export function NameFields() {
  const { t } = useTranslation();
  const locale = useLocale();
  const given = (
    <Field
      key="given"
      name="givenName"
      label={t("account.profile.givenName")}
      autoComplete="given-name"
      required
    />
  );
  const family = (
    <Field
      key="family"
      name="familyName"
      label={t("account.profile.familyName")}
      autoComplete="family-name"
      required
    />
  );
  // Chinese names start with the family name.
  return <Pair>{locale === "zh-CN" ? [family, given] : [given, family]}</Pair>;
}

export function OptionalProfileFields() {
  const { t } = useTranslation();
  const locale = useLocale();
  const countryNames = new Intl.DisplayNames([locale], { type: "region" });

  return (
    <>
      <Field
        name="phone"
        type="tel"
        label={t("account.profile.phone")}
        hint={t("account.profile.phoneHint")}
        autoComplete="tel"
      />
      <SelectField
        name="gender"
        label={t("account.profile.gender")}
        options={Object.fromEntries(
          genders.map((gender) => [gender, t(`account.profile.genders.${gender}`)])
        )}
      />
      <Field
        name="address.street"
        label={t("account.profile.street")}
        hint={t("account.profile.addressHint")}
        autoComplete="street-address"
      />
      <Pair>
        <Field
          name="address.city"
          label={t("account.profile.city")}
          autoComplete="address-level2"
        />
        <Field
          name="address.state"
          label={t("account.profile.state")}
          autoComplete="address-level1"
        />
      </Pair>
      <Pair>
        <Field
          name="address.postcode"
          label={t("account.profile.postcode")}
          autoComplete="postal-code"
        />
        <SelectField
          name="address.country"
          label={t("account.profile.country")}
          autoComplete="country"
          options={Object.fromEntries(
            addressCountries.map((code) => [code, countryNames.of(code) ?? code])
          )}
        />
      </Pair>
    </>
  );
}

function Pair({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
      {children}
    </Box>
  );
}
