import { expect, test } from "@playwright/test";
import {
  emptyProfile,
  fromCognitoAttributes,
  profileSchema,
  toCognitoAttributes,
} from "./user-profile";

const names = { givenName: "Jam", familyName: "Lee" };
const address = {
  street: "1 King St",
  city: "Sydney",
  state: "NSW",
  postcode: "2000",
  country: "AU",
};

test.describe("user profile", () => {
  test("needs only a first and last name", () => {
    expect(profileSchema.safeParse({ ...emptyProfile, ...names }).success).toBe(true);
    expect(profileSchema.safeParse({ ...emptyProfile, givenName: "  " }).success).toBe(false);
  });

  test("accepts phone numbers with a country code, and removes the spaces", () => {
    const parse = (phone: string) => profileSchema.shape.phone.safeParse(phone);
    expect(parse("+61 412 345-678").data).toBe("+61412345678");
    expect(parse("0412 345 678").success).toBe(false);
  });

  test("needs a street, city and country once an address is started", () => {
    const result = profileSchema.safeParse({
      ...emptyProfile,
      ...names,
      address: { ...emptyProfile.address, state: "NSW" },
    });
    expect(result.error?.issues.map(({ path }) => path.join("."))).toEqual([
      "address.street",
      "address.city",
      "address.country",
    ]);
  });

  test("survives the trip to Cognito and back", () => {
    const profile = profileSchema.parse({
      ...names,
      phone: "+61412345678",
      gender: "female",
      address,
    });
    const attributes = toCognitoAttributes(profile);
    expect(attributes).toMatchObject({ given_name: "Jam", phone_number: "+61412345678" });
    expect(fromCognitoAttributes(attributes)).toEqual(profile);
  });

  test("sends blanks as blanks, and copes with missing or unexpected values", () => {
    const blank = profileSchema.parse({ ...emptyProfile, ...names });
    expect(toCognitoAttributes(blank)).toMatchObject({ phone_number: "", gender: "", address: "" });
    expect(fromCognitoAttributes({})).toEqual(emptyProfile);
    expect(fromCognitoAttributes({ gender: "x", address: "1 King St" })).toMatchObject({
      gender: "",
      address: { street: "1 King St" },
    });
  });
});
