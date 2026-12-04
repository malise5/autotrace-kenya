import type { Metadata } from "next";
import { AuthForm } from "@/components/marketing/AuthForm";
import { AuthCard } from "@/components/marketing/AuthCard";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your AutoTrace account. Accounts are not available in the demo yet.",
};

export default function LoginPage() {
  return (
    <AuthCard title="Log in" intro="Use the email address and password you registered with.">
      <AuthForm mode="login" />
    </AuthCard>
  );
}
