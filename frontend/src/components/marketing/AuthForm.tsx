"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FlaskConical } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { controlClass, describe, FieldErrorText } from "./form-parts";

export const AUTH_DEMO_MESSAGE = "Accounts are not available in the demo yet.";
export const PASSWORD_MIN = 12;

const email = z.email("Enter a valid email address, e.g. name@example.com.");

export const LoginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const RegisterSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Enter your name (at least 2 characters).")
      .max(80, "Name must be 80 characters or fewer."),
    email,
    password: z
      .string()
      .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
      .max(128, "Use 128 characters or fewer."),
    confirm_password: z.string().min(1, "Enter your password again."),
    consent: z.boolean().refine((value) => value, "Agree to the privacy note to continue."),
  })
  .refine((values) => values.password === values.confirm_password, {
    path: ["confirm_password"],
    message: "Passwords do not match.",
  });

type RegisterValues = z.infer<typeof RegisterSchema>;
type AuthValues = Partial<RegisterValues> & { email: string; password: string };

export type AuthMode = "login" | "register";

const COPY = {
  login: {
    submit: "Log in",
    switchText: "New to AutoTrace?",
    switchLink: "Create an account",
    switchHref: "/register",
  },
  register: {
    submit: "Create account",
    switchText: "Already have an account?",
    switchLink: "Log in",
    switchHref: "/login",
  },
} as const;

/**
 * Login and registration, fully validated. Phase 1 has no accounts, so a valid submit only says so;
 * nothing is sent anywhere.
 */
export function AuthForm({ mode }: { mode: AuthMode }) {
  const isRegister = mode === "register";
  const [submitted, setSubmitted] = useState(false);
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const copy = COPY[mode];
  const schema: z.ZodType<AuthValues, AuthValues> = isRegister ? RegisterSchema : LoginSchema;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<AuthValues>({
    resolver: zodResolver(schema),
    defaultValues: isRegister
      ? { name: "", email: "", password: "", confirm_password: "", consent: false }
      : { email: "", password: "" },
  });

  const err = {
    name: errors.name?.message,
    email: errors.email?.message,
    password: errors.password?.message,
    confirm: errors.confirm_password?.message,
    consent: errors.consent?.message,
  };

  return (
    <div className="flex flex-col gap-6">
      <form
        noValidate
        onSubmit={(event) =>
          void handleSubmit(
            () => setSubmitted(true),
            () => setSubmitted(false),
          )(event)
        }
        className="flex flex-col gap-5"
      >
        {isRegister && (
          <Field>
            <FieldLabel htmlFor={id("name")}>Name</FieldLabel>
            <input
              id={id("name")}
              autoComplete="name"
              {...register("name")}
              {...describe({ error: id("name-error") }, err.name)}
              className={controlClass}
            />
            {err.name && <FieldErrorText id={id("name-error")}>{err.name}</FieldErrorText>}
          </Field>
        )}
        <Field>
          <FieldLabel htmlFor={id("email")}>Email</FieldLabel>
          <input
            id={id("email")}
            type="email"
            inputMode="email"
            autoComplete="email"
            {...register("email")}
            {...describe({ error: id("email-error") }, err.email)}
            className={controlClass}
          />
          {err.email && <FieldErrorText id={id("email-error")}>{err.email}</FieldErrorText>}
        </Field>
        <Field>
          <FieldLabel htmlFor={id("password")}>Password</FieldLabel>
          <input
            id={id("password")}
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            {...register("password")}
            {...describe(
              { hint: isRegister ? id("password-hint") : undefined, error: id("password-error") },
              err.password,
            )}
            className={controlClass}
          />
          {isRegister && (
            <FieldDescription id={id("password-hint")}>
              At least {PASSWORD_MIN} characters.
            </FieldDescription>
          )}
          {err.password && (
            <FieldErrorText id={id("password-error")}>{err.password}</FieldErrorText>
          )}
        </Field>
        {isRegister && (
          <>
            <Field>
              <FieldLabel htmlFor={id("confirm")}>Confirm password</FieldLabel>
              <input
                id={id("confirm")}
                type="password"
                autoComplete="new-password"
                {...register("confirm_password")}
                {...describe({ error: id("confirm-error") }, err.confirm)}
                className={controlClass}
              />
              {err.confirm && (
                <FieldErrorText id={id("confirm-error")}>{err.confirm}</FieldErrorText>
              )}
            </Field>
            <div className="flex flex-col gap-2">
              <div className="flex items-start gap-3">
                <Controller
                  control={control}
                  name="consent"
                  render={({ field }) => (
                    <Checkbox
                      id={id("consent")}
                      ref={field.ref}
                      name={field.name}
                      checked={field.value === true}
                      onCheckedChange={(value) => field.onChange(value === true)}
                      onBlur={field.onBlur}
                      {...describe({ error: id("consent-error") }, err.consent)}
                      className="mt-0.5 size-5 bg-surface"
                    />
                  )}
                />
                <label htmlFor={id("consent")} className="text-sm leading-5 text-ink-900">
                  I agree that AutoTrace may process my details to run my account, as described in
                  the{" "}
                  <Link
                    href="/about#privacy"
                    className="rounded-sm font-medium text-blue-600 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    privacy note
                  </Link>
                  .
                </label>
              </div>
              {err.consent && (
                <FieldErrorText id={id("consent-error")}>{err.consent}</FieldErrorText>
              )}
            </div>
          </>
        )}

        <Button type="submit" className="h-12 w-full text-base">
          {copy.submit}
        </Button>

        <div role="status" aria-live="polite">
          {submitted && (
            <p className="flex items-start gap-2 rounded-lg border border-demo/20 bg-demo-bg px-3 py-2.5 text-sm font-medium text-demo">
              <FlaskConical aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {AUTH_DEMO_MESSAGE}
            </p>
          )}
        </div>
      </form>

      <p className="text-center text-sm text-ink-600">
        {copy.switchText}{" "}
        <Link
          href={copy.switchHref}
          className="rounded-sm font-medium text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          {copy.switchLink}
        </Link>
      </p>
    </div>
  );
}
