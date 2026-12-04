import { VerifyEmail } from "@krak-stack/auth/verify-email/react";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/verify-email")({
  component: () => <VerifyEmail />,
});
