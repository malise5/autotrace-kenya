"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, ChevronDown, FlaskConical, Loader2 } from "lucide-react";
import { useId, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { useSendContact } from "@/lib/api/queries";
import { CONTACT_TOPICS, ContactRequestSchema, type ContactRequest } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";
import { controlClass, describe, FieldErrorText } from "./form-parts";

export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export const CONTACT_TOPIC_LABELS: Readonly<Record<ContactTopic, string>> = {
  general: "General",
  data_correction: "Data correction",
  partnership: "Partnership",
  dealer: "Dealer accounts",
};

export const CONTACT_DEMO_MESSAGE = "Demo — your message was not sent.";
export const CONTACT_SENT_MESSAGE = "Your message was sent.";
const MESSAGE_MAX = 2000;

type FormInput = z.input<typeof ContactRequestSchema>;

export function ContactForm({ defaultTopic = "general" }: { defaultTopic?: ContactTopic }) {
  const send = useSendContact();
  const submitting = useRef(false);
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormInput, unknown, ContactRequest>({
    resolver: zodResolver(ContactRequestSchema),
    defaultValues: { name: "", email: "", phone: "", topic: defaultTopic, message: "" },
  });
  const messageLength = (useWatch({ control, name: "message" }) ?? "").length;

  const onValid = (values: ContactRequest) => {
    if (submitting.current) return;
    submitting.current = true;
    const phone = values.phone?.trim();
    send.mutate(
      { ...values, phone: phone ? phone : undefined },
      { onSettled: () => (submitting.current = false) },
    );
  };

  if (send.isSuccess) {
    // Only the demo API says it did not deliver; a real backend's success is reported as sent.
    const demo = send.data.is_demo;
    return (
      <div
        role="status"
        className={cn(
          "flex flex-col gap-4 rounded-xl border p-5 lg:p-6",
          demo ? "border-demo/20 bg-demo-bg" : "border-border bg-surface shadow-card",
        )}
      >
        <p
          className={cn(
            "flex items-start gap-2 text-base font-semibold",
            demo ? "text-demo" : "text-navy-900",
          )}
        >
          {demo ? (
            <FlaskConical aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          ) : (
            <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-verified" />
          )}
          {demo ? CONTACT_DEMO_MESSAGE : CONTACT_SENT_MESSAGE}
        </p>
        <p className="text-sm text-ink-900">
          {demo
            ? "The form was checked and accepted, but this demo does not deliver messages. Nothing you entered was stored."
            : "We will reply to the email address you gave."}
        </p>
        <Button
          type="button"
          variant="outline"
          className="h-11 w-fit bg-surface px-4"
          onClick={() => {
            reset();
            send.reset();
          }}
        >
          Write another message
        </Button>
      </div>
    );
  }

  const err = {
    name: errors.name?.message,
    email: errors.email?.message,
    phone: errors.phone?.message,
    topic: errors.topic?.message,
    message: errors.message?.message,
  };

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(onValid)(event)}
      className="flex flex-col gap-5"
    >
      <div className="grid gap-5 sm:grid-cols-2">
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
        <Field>
          <FieldLabel htmlFor={id("email")}>Email</FieldLabel>
          <input
            id={id("email")}
            type="email"
            autoComplete="email"
            inputMode="email"
            {...register("email")}
            {...describe({ error: id("email-error") }, err.email)}
            className={controlClass}
          />
          {err.email && <FieldErrorText id={id("email-error")}>{err.email}</FieldErrorText>}
        </Field>
        <Field>
          <FieldLabel htmlFor={id("phone")}>
            Phone <span className="font-normal text-ink-600">(optional)</span>
          </FieldLabel>
          <input
            id={id("phone")}
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="e.g. 0712 345 678"
            {...register("phone")}
            {...describe({ error: id("phone-error") }, err.phone)}
            className={controlClass}
          />
          {err.phone && <FieldErrorText id={id("phone-error")}>{err.phone}</FieldErrorText>}
        </Field>
        <Field>
          <FieldLabel htmlFor={id("topic")}>Topic</FieldLabel>
          <div className="relative">
            <select
              id={id("topic")}
              {...register("topic")}
              {...describe({ error: id("topic-error") }, err.topic)}
              className={cn(controlClass, "appearance-none pr-10")}
            >
              {CONTACT_TOPICS.map((topic) => (
                <option key={topic} value={topic}>
                  {CONTACT_TOPIC_LABELS[topic]}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-600"
            />
          </div>
          {err.topic && <FieldErrorText id={id("topic-error")}>{err.topic}</FieldErrorText>}
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor={id("message")}>Message</FieldLabel>
        <textarea
          id={id("message")}
          rows={6}
          maxLength={MESSAGE_MAX}
          {...register("message")}
          {...describe({ hint: id("message-hint"), error: id("message-error") }, err.message)}
          className={cn(controlClass, "h-auto min-h-36 resize-y py-2.5 leading-relaxed")}
        />
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <FieldDescription id={id("message-hint")}>
            Between 20 and 2,000 characters. For a data correction, include the report ID.
          </FieldDescription>
          <span aria-hidden="true" className="tabular text-sm text-ink-600">
            {messageLength.toLocaleString("en-KE")} / {MESSAGE_MAX.toLocaleString("en-KE")}
          </span>
        </div>
        {err.message && <FieldErrorText id={id("message-error")}>{err.message}</FieldErrorText>}
      </Field>

      {send.isError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-critical/30 bg-critical-bg p-3 text-sm text-critical"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>We could not send your message. Check your connection and try again.</span>
        </div>
      )}

      <Button
        type="submit"
        disabled={send.isPending}
        aria-busy={send.isPending}
        className="h-12 w-full px-6 text-base sm:w-fit"
      >
        {send.isPending && <Loader2 aria-hidden="true" className="size-5 animate-spin" />}
        Send message
      </Button>
    </form>
  );
}
