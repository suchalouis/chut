"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthCard, authErrorMessage, Field, FormMessage, SubmitButton } from "@/components/auth-ui";
import { authClient } from "@/lib/auth-client";

const MIN_PASSWORD_LENGTH = 8;

export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const linkError = params.get("error");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("password"));
    if (newPassword !== String(form.get("confirmation"))) {
      return setError("Les deux mots de passe ne correspondent pas.");
    }
    setPending(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword, token });
    setPending(false);
    if (error) return setError(authErrorMessage(error));
    router.push("/connexion?reinitialise=1");
  }

  const footer = (
    <Link href="/mot-de-passe-oublie" className="font-medium underline">
      Demander un nouveau lien
    </Link>
  );

  if (!token || linkError) {
    return (
      <AuthCard title="Lien invalide" footer={footer}>
        <FormMessage>Ce lien de réinitialisation est invalide ou a expiré.</FormMessage>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Nouveau mot de passe" footer={footer}>
      <form onSubmit={onSubmit} className="space-y-4">
        <FormMessage>{error}</FormMessage>
        <Field
          label="Nouveau mot de passe"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          hint={`Au moins ${MIN_PASSWORD_LENGTH} caractères.`}
        />
        <Field
          label="Confirmation"
          name="confirmation"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
        />
        <SubmitButton pending={pending}>Changer le mot de passe</SubmitButton>
      </form>
    </AuthCard>
  );
}
