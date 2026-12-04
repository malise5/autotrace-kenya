"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ChevronDown, Loader2, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { useForm, useWatch, type SubmitErrorHandler } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { useCreateSearch } from "@/lib/api/queries";
import { CreateSearchRequestSchema, type CreateSearchRequest } from "@/lib/api/schemas";
import { identifierError, normalizeIdentifier } from "@/lib/identifiers";
import { cn } from "@/lib/utils";

export type VehicleSearchFormProps = {
  variant?: "hero" | "compact";
  /**
   * Initial value of the identifier input. The form reads it only on mount;
   * to change it later (e.g. demo chips), render the form with a new `key`.
   */
  defaultIdentifier?: string;
};

type FormOutput = { identifier: string; engine_number?: string; registration_number?: string };

function formMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "network_error") {
      return "We couldn't reach AutoTrace. Check your connection and try again.";
    }
    if (error.code === "rate_limited") {
      const wait =
        error.retryAfterSeconds === undefined
          ? "in a moment"
          : `in ${error.retryAfterSeconds} second${error.retryAfterSeconds === 1 ? "" : "s"}`;
      return `Too many searches. Try again ${wait}.`;
    }
  }
  return "Something went wrong. Please try again.";
}

function omitBlank(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function ErrorText({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm text-critical">
      <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function VehicleSearchForm({
  variant = "hero",
  defaultIdentifier = "",
}: VehicleSearchFormProps) {
  const router = useRouter();
  const search = useCreateSearch();
  const [formError, setFormError] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const submitting = useRef(false);
  const uid = useId();
  const ids = {
    identifier: `${uid}-identifier`,
    identifierDesc: `${uid}-identifier-desc`,
    identifierError: `${uid}-identifier-error`,
    preview: `${uid}-preview`,
    engine: `${uid}-engine`,
    engineError: `${uid}-engine-error`,
    registration: `${uid}-registration`,
    registrationError: `${uid}-registration-error`,
    details: `${uid}-details`,
  };

  const {
    register,
    handleSubmit,
    control,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<CreateSearchRequest, unknown, FormOutput>({
    resolver: zodResolver(CreateSearchRequestSchema),
    defaultValues: { identifier: defaultIdentifier, engine_number: "", registration_number: "" },
  });

  const typed = useWatch({ control, name: "identifier" }) ?? "";
  const normalized = normalizeIdentifier(typed);
  const showPreview = normalized !== typed && identifierError(typed) === null;

  const hero = variant === "hero";
  const pending = search.isPending;

  const submitValues = (values: FormOutput) => {
    // Validation is async, so two fast submits can both reach here before
    // isPending flips; the ref is a synchronous lock.
    if (submitting.current || search.isPending) return;
    submitting.current = true;
    setFormError(null);
    search.mutate(
      {
        identifier: values.identifier,
        engine_number: omitBlank(values.engine_number),
        registration_number: omitBlank(values.registration_number),
      },
      {
        onSettled: () => {
          submitting.current = false;
        },
        onSuccess: ({ search_id }) => router.push(`/search/${search_id}`),
        onError: (error) => {
          const fields = error instanceof ApiError ? error.fields : undefined;
          let mapped = false;
          for (const name of ["identifier", "engine_number", "registration_number"] as const) {
            const message = fields?.[name]?.[0];
            if (!message) continue;
            // Focus goes to the first field the server rejected, so the error is announced.
            const first = !mapped;
            mapped = true;
            if (name === "identifier") {
              setError(name, { type: "server", message }, { shouldFocus: first });
            } else {
              setError(name, { type: "server", message });
              setDetailsOpen(true);
              // The panel is un-hidden on the next render; focus after it.
              if (first) requestAnimationFrame(() => setFocus(name));
            }
          }
          if (!mapped) setFormError(formMessage(error));
        },
      },
    );
  };
  // Errors on hidden optional fields would otherwise make submit look dead.
  const revealInvalidDetails: SubmitErrorHandler<CreateSearchRequest> = (invalid) => {
    const first = (["engine_number", "registration_number"] as const).find((name) => invalid[name]);
    if (!first) return;
    setDetailsOpen(true);
    // React Hook Form has already focused the identifier when it is invalid too; keep it there.
    if (invalid.identifier) return;
    // The panel is un-hidden on the next render; focus after it.
    requestAnimationFrame(() => setFocus(first));
  };
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) =>
    void handleSubmit(submitValues, revealInvalidDetails)(event);

  const identifierMessage = errors.identifier?.message;
  const describedBy =
    [
      ids.identifierDesc,
      showPreview && !identifierMessage ? ids.preview : null,
      identifierMessage ? ids.identifierError : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  const submitButton = (
    <Button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={cn(
        "bg-navy-900 font-semibold text-white hover:bg-navy-700 focus-visible:ring-blue-600/50",
        hero ? "h-14 w-full px-6 text-base sm:w-auto" : "h-11 w-full px-5 sm:w-auto",
      )}
    >
      {pending ? (
        <Loader2 aria-hidden className="size-5 animate-spin" />
      ) : (
        <Search aria-hidden className="size-5" />
      )}
      Check Vehicle History
    </Button>
  );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={cn(
        "flex w-full flex-col gap-4 text-left",
        hero && "rounded-xl bg-white p-4 shadow-card sm:p-6",
      )}
    >
      <Field>
        <FieldLabel htmlFor={ids.identifier} className={cn(!hero && "sr-only")}>
          Chassis number or VIN
        </FieldLabel>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Input
              id={ids.identifier}
              {...register("identifier")}
              type="text"
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="e.g. NZE161-7012345"
              aria-invalid={identifierMessage ? true : undefined}
              aria-describedby={describedBy}
              className={cn(
                "bg-white font-mono uppercase placeholder:normal-case",
                hero ? "h-14 px-4 text-lg md:text-lg" : "h-11 px-3 text-base md:text-base",
              )}
            />
            {identifierMessage ? (
              <ErrorText id={ids.identifierError}>{identifierMessage}</ErrorText>
            ) : null}
            {showPreview && !identifierMessage ? (
              <p id={ids.preview} className="text-sm text-muted-foreground">
                We&apos;ll search for{" "}
                <span className="font-mono text-foreground">{normalized}</span>
              </p>
            ) : null}
          </div>
          <div className="sm:shrink-0">{submitButton}</div>
        </div>
        <FieldDescription id={ids.identifierDesc}>
          Find it on the logbook, the auction sheet, or stamped on the chassis.
        </FieldDescription>
      </Field>

      <div className="flex flex-col gap-3">
        <button
          type="button"
          aria-expanded={detailsOpen}
          aria-controls={ids.details}
          onClick={() => setDetailsOpen((open) => !open)}
          className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg text-sm font-medium text-blue-600 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Add more details (optional)
          <ChevronDown
            aria-hidden
            className={cn("size-4 transition-transform", detailsOpen && "rotate-180")}
          />
        </button>
        {/* Kept mounted so collapsing keeps typed values and they are still submitted. */}
        <div id={ids.details} hidden={!detailsOpen} className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor={ids.engine}>Engine number</FieldLabel>
            <Input
              id={ids.engine}
              {...register("engine_number")}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={errors.engine_number ? true : undefined}
              aria-describedby={errors.engine_number ? ids.engineError : undefined}
              className="h-11 bg-white font-mono"
            />
            {errors.engine_number?.message ? (
              <ErrorText id={ids.engineError}>{errors.engine_number.message}</ErrorText>
            ) : null}
          </Field>
          <Field>
            <FieldLabel htmlFor={ids.registration}>Registration number</FieldLabel>
            <Input
              id={ids.registration}
              {...register("registration_number")}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              placeholder="e.g. KDA 123A"
              aria-invalid={errors.registration_number ? true : undefined}
              aria-describedby={errors.registration_number ? ids.registrationError : undefined}
              className="h-11 bg-white font-mono"
            />
            {errors.registration_number?.message ? (
              <ErrorText id={ids.registrationError}>{errors.registration_number.message}</ErrorText>
            ) : null}
          </Field>
        </div>
      </div>

      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-critical/30 bg-critical-bg p-3 text-sm text-critical"
        >
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{formError}</span>
        </div>
      ) : null}
    </form>
  );
}
