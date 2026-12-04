import { expect, it } from "@effect/vitest";
import { pageLocation } from "./routes";

it.each([
  ["/fr/", "Home", "/"],
  ["/fr/auth/?redirect=%2Fadmin", "LegacyAuth", "/auth"],
  ["/en/sign-in", "SignIn", "/sign-in"],
  ["/fr/2fa", "TwoFactor", "/2fa"],
  ["/reset-password?token=abc%2B123", "ResetPassword", "/reset-password"],
  ["/verify-email", "VerifyEmail", "/verify-email"],
  ["/fr/admin/", "Admin", "/admin"],
  ["/docs", "Docs", "/docs"],
  ["/fr/docs/permissions/", "Docs", "/docs/permissions"],
  ["/docs-other", "NotFound", "/docs-other"],
])("classifies %s after stripping its locale and trailing slash", (url, kind, pathname) => {
  const location = new URL(url, "https://example.com");
  expect(pageLocation(location)).toMatchObject({
    route: { _tag: kind },
    pathname,
    search: location.search,
  });
});
