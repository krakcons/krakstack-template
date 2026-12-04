import { Head } from "effect/ui";
import { HtmlHead } from "effect/ui/html";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";

export const pageHead = () => [
  Head.title(`${m.home_brand()} ${m.app_name()}`),
  HtmlHead.lang(getLocale()),
];
