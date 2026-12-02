"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthCard, authErrorMessage, Field, FormMessage, SubmitButton } from "@/components/auth-ui";
import { authClient } from "@/lib/auth-client";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({
      email: String(form.get("email")).trim(),
      redirectTo: "/reinitialiser-mot-de-passe",
    });
    setPending(false);
    if (error) return setError(authErrorMessage(error));
    setSent(true);
  }

  return (
    <AuthCard
      title="Mot de passe oublié"
      footer={
        <Link href="/connexion" className="font-medium underline">
          Retour à la connexion
        </Link>
      }
    >
      {sent ? (
        <FormMessage tone="success">
          Si un compte existe pour cette adresse, un e-mail avec un lien de réinitialisation
          vient d&apos;être envoyé. Le lien est valable une heure.
        </FormMessage>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Saisissez votre e-mail : nous vous enverrons un lien pour choisir un nouveau mot de passe.
          </p>
          <FormMessage>{error}</FormMessage>
          <Field label="E-mail" name="email" type="email" autoComplete="email" />
          <SubmitButton pending={pending}>Envoyer le lien</SubmitButton>
        </form>
      )}
    </AuthCard>
  );
}
