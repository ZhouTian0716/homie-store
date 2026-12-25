import { z } from "zod";

/**
 * A user's own details, stored in Cognito (the source of truth) under its standard attribute
 * names. Blank means "not given". Used by the sign-up and profile forms.
 */
export const genders = ["female", "male", "other"] as const;
/** ISO country codes a customer can choose for their address. */
export const addressCountries = ["AU", "CN"] as const;

const optionalText = z.string().trim().max(200);

export const addressSchema = z
  .object({
    street: optionalText,
    city: optionalText,
    state: optionalText,
    postcode: optionalText,
    country: z.enum([...addressCountries, ""]),
  })
  .superRefine((address, ctx) => {
    // All blank, or complete enough to use. Not every place has a state or postcode.
    if (Object.values(address).every((value) => value === "")) return;
    for (const field of ["street", "city", "country"] as const) {
      if (address[field] === "")
        ctx.addIssue({ code: "custom", path: [field], message: "Required" });
    }
  });

export const profileSchema = z.object({
  givenName: z.string().trim().min(1).max(100),
  familyName: z.string().trim().min(1).max(100),
  /** Cognito needs the international format, e.g. +61412345678. */
  phone: z
    .string()
    .transform((value) => value.replace(/[\s()-]/g, ""))
    .pipe(z.string().regex(/^(\+[1-9]\d{6,14})?$/)),
  gender: z.enum([...genders, ""]),
  address: addressSchema,
});
/** What the form holds while typing. */
export type ProfileInput = z.input<typeof profileSchema>;
/** After validation: trimmed, and the phone number without spaces. */
export type Profile = z.output<typeof profileSchema>;

export const emptyProfile: ProfileInput = {
  givenName: "",
  familyName: "",
  phone: "",
  gender: "",
  address: { street: "", city: "", state: "", postcode: "", country: "" },
};

/** Cognito's `address` is one text value: JSON with the OpenID Connect field names. */
const cognitoAddressSchema = z.object({
  street_address: z.string().default(""),
  locality: z.string().default(""),
  region: z.string().default(""),
  postal_code: z.string().default(""),
  country: z.enum([...addressCountries, ""]).catch(""),
});

/** Blank values are kept: when updating a user, Cognito removes attributes sent as blank. */
export function toCognitoAttributes({ givenName, familyName, phone, gender, address }: Profile) {
  const hasAddress = Object.values(address).some((value) => value !== "");
  return {
    given_name: givenName,
    family_name: familyName,
    phone_number: phone,
    gender,
    address: hasAddress
      ? JSON.stringify({
          street_address: address.street,
          locality: address.city,
          region: address.state,
          postal_code: address.postcode,
          country: address.country,
        } satisfies z.input<typeof cognitoAddressSchema>)
      : "",
  };
}

export function fromCognitoAttributes(attributes: Partial<Record<string, string>>): ProfileInput {
  return {
    givenName: attributes.given_name ?? "",
    familyName: attributes.family_name ?? "",
    phone: attributes.phone_number ?? "",
    gender: profileSchema.shape.gender.catch("").parse(attributes.gender ?? ""),
    address: parseAddress(attributes.address),
  };
}

function parseAddress(text: string | undefined): ProfileInput["address"] {
  if (!text) return emptyProfile.address;
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    json = undefined;
  }
  const result = cognitoAddressSchema.safeParse(json);
  // Plain text, e.g. typed in the AWS console: keep it rather than lose it.
  if (!result.success) return { ...emptyProfile.address, street: text };
  const { street_address, locality, region, postal_code, country } = result.data;
  return { street: street_address, city: locality, state: region, postcode: postal_code, country };
}
