import { Option, Schema } from "effect";

const appBaseUrl = () =>
  globalThis.window?.location.origin ?? import.meta.env.VITE_SITE_URL ?? "http://localhost:3000";

export const authLoginUrl = (
  callbackURL: string,
  locale: "en" | "fr" = "en",
  emailHint?: string,
) => {
  const url = new URL("/sign-in", appBaseUrl());
  url.searchParams.set("redirect", callbackURL);
  url.searchParams.set("locale", locale);
  if (emailHint) url.searchParams.set("login_hint", emailHint);
  return url.toString();
};

const localOrigin = "https://auth-return.invalid";
const forbiddenReturnCharacter = (character: string) => {
  const code = character.charCodeAt(0);
  return code <= 31 || code === 127 || character === "\\";
};
const AuthReturnPath = Schema.String.check(
  Schema.makeFilter((path) => {
    const url = URL.parse(path, localOrigin);
    return path.startsWith("/") &&
    !path.startsWith("//") &&
    !Array.from(path).some(forbiddenReturnCharacter) &&
    url?.origin === localOrigin &&
    !url.pathname.startsWith("//")
      ? undefined
      : "Expected a same-origin return path";
  }),
).annotate({ identifier: "AuthReturnPath" });
const decodeReturnPath = Schema.decodeUnknownOption(AuthReturnPath);

export const safeAuthReturnPath = (value: string | null | undefined) =>
  Option.getOrUndefined(decodeReturnPath(value));
