import { deLocalizeUrl } from "@/paraglide/runtime";

export const pageLocation = (url: string | URL) => {
  const { pathname, search } = deLocalizeUrl(url);
  return { pathname: pathname.replace(/\/+$/, "") || "/", search };
};

export const isAuthPage = (path: string) =>
  ["/sign-in", "/2fa", "/reset-password", "/verify-email"].includes(path);

export const isAdminPage = (path: string) => path === "/admin";
