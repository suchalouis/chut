"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthCard, authErrorMessage, Field, FormMessage, SubmitButton } from "@/components/auth-ui";
import { buttonLink } from "@/components/ui";
import { attempt, authClient } from "@/lib/auth-client";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error } = await attempt(() =>
      authClient.requestPasswordReset({
        email: String(form.get("email")).trim(),
        redirectTo: "/reinitialiser-mot-de-passe",
      }),
    );
    setPending(false);
    if (error) return setError(authErrorMessage(error));
    setSent(true);
  }

  return (
    <AuthCard
      title="Mot de passe oublié"
      subtitle="Indiquez votre e-mail, nous vous enverrons un lien pour en choisir un nouveau."
      footer={
        <Link href="/connexion" className={buttonLink}>
          ← Retour à la connexion
        </Link>
      }
    >
      {sent ? (
        <FormMessage tone="success">
          Si un compte existe, un e-mail vous a été envoyé. Le lien est valable 1 heure.
        </FormMessage>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormMessage>{error}</FormMessage>
          <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" />
          <SubmitButton pending={pending} pendingLabel="Envoi…">
            Envoyer le lien
          </SubmitButton>
        </form>
      )}
    </AuthCard>
  );
}
