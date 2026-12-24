"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckSquare } from "lucide-react";
import { ApiClientError, formatFriendlyApiError } from "@/features/shared/api-client";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";

interface AuthFormProps {
  mode: "login" | "signup";
}

interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isSignUp = mode === "signup";

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const nameId = React.useId();
  const emailId = React.useId();
  const passwordId = React.useId();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const errors: Record<string, string> = {};

    if (isSignUp && name.trim().length === 0) {
      errors.name = "Name is required.";
    }
    if (!email.trim().includes("@")) {
      errors.email = "Please enter a valid email address.";
    }
    if (isSignUp && password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    } else if (!isSignUp && password.length === 0) {
      errors.password = "Password is required.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const endpoint = isSignUp ? "/api/auth/signup" : "/api/auth/login";
      const payload = isSignUp
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { code?: string; message?: string; details?: Record<string, string[]> };
        } | null;
        throw new ApiClientError(
          res.status,
          body?.error?.code ?? "AUTH_ERROR",
          body?.error?.message ?? "Authentication failed.",
          body?.error?.details,
        );
      }

      await (res.json() as Promise<AuthResponse>);
      router.push("/");
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError && error.details && typeof error.details === "object") {
        const mapped: Record<string, string> = {};
        for (const [key, messages] of Object.entries(
          error.details as Record<string, string[] | undefined>,
        )) {
          if (messages && messages[0]) {
            mapped[key] = messages[0];
          }
        }
        setFieldErrors(mapped);
      }
      setSubmitError(formatFriendlyApiError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-dvh w-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-[420px] rounded-[var(--radius-xl)] border border-[var(--color-border)] p-6 sm:p-8 shadow-[var(--shadow-floating)] surface-glass">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[var(--color-navy)] text-white shadow-xs">
            <CheckSquare className="h-5 w-5" strokeWidth={2} />
          </div>
          <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
            {isSignUp ? "Create your Niyojan account" : "Sign in to Niyojan"}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[var(--color-text-secondary)]">
            {isSignUp
              ? "Your tasks and conversations stay private to your account."
              : "Welcome back. Enter your details to open your workspace."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {submitError ? <InlineError message={submitError} /> : null}

          {isSignUp ? (
            <div>
              <label
                htmlFor={nameId}
                className="block text-[13px] font-medium text-[var(--color-ink)]"
              >
                Name <span className="text-[var(--color-danger)]">*</span>
              </label>
              <input
                id={nameId}
                name="name"
                type="text"
                autoComplete="name"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(fieldErrors.name)}
                placeholder="Rasika"
                className="mt-1.5 h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-3 text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:outline-none"
              />
              {fieldErrors.name ? (
                <p className="mt-1 text-[12px] text-[var(--color-danger)]">{fieldErrors.name}</p>
              ) : null}
            </div>
          ) : null}

          <div>
            <label
              htmlFor={emailId}
              className="block text-[13px] font-medium text-[var(--color-ink)]"
            >
              Email <span className="text-[var(--color-danger)]">*</span>
            </label>
            <input
              id={emailId}
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={255}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              placeholder="you@example.com"
              className="mt-1.5 h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-3 text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:outline-none"
            />
            {fieldErrors.email ? (
              <p className="mt-1 text-[12px] text-[var(--color-danger)]">{fieldErrors.email}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor={passwordId}
              className="block text-[13px] font-medium text-[var(--color-ink)]"
            >
              Password <span className="text-[var(--color-danger)]">*</span>
            </label>
            <input
              id={passwordId}
              name="password"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              required
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              placeholder={isSignUp ? "At least 8 characters" : "Enter your password"}
              className="mt-1.5 h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-3 text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:outline-none"
            />
            {fieldErrors.password ? (
              <p className="mt-1 text-[12px] text-[var(--color-danger)]">{fieldErrors.password}</p>
            ) : null}
          </div>

          <Button variant="navy" size="md" type="submit" disabled={submitting} className="w-full h-11">
            {submitting
              ? isSignUp
                ? "Creating account..."
                : "Signing in..."
              : isSignUp
                ? "Create account"
                : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-center text-[13px] text-[var(--color-text-secondary)]">
          {isSignUp ? "Already have an account? " : "New to Niyojan? "}
          <Link
            href={isSignUp ? "/login" : "/signup"}
            className="font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] underline-offset-4 hover:underline"
          >
            {isSignUp ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </div>
    </main>
  );
}
