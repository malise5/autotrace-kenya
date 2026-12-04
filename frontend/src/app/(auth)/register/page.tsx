import type { Metadata } from "next";
import { AuthForm } from "@/components/marketing/AuthForm";
import { AuthCard } from "@/components/marketing/AuthCard";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Create an AutoTrace account to keep your reports in one place. Accounts are not available in the demo yet.",
};

export default function RegisterPage() {
  return (
    <AuthCard
      title="Create an account"
      intro="An account keeps the reports you unlock in one place."
    >
      <AuthForm mode="register" />
    </AuthCard>
  );
}
