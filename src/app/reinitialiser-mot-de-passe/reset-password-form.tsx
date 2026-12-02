"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthCard, authErrorMessage, Field, FormMessage, SubmitButton } from "@/components/auth-ui";
import { buttonPrimaryBlock } from "@/components/ui";
import { attempt, authClient } from "@/lib/auth-client";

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
    const { error } = await attempt(() => authClient.resetPassword({ newPassword, token }));
    setPending(false);
    if (error) return setError(authErrorMessage(error));
    router.push("/connexion?reinitialise=1");
  }

  if (!token || linkError) {
    return (
      <AuthCard title="Nouveau mot de passe">
        <FormMessage>
          <strong className="block">Ce lien a expiré.</strong>
          Les liens de réinitialisation sont valables 1 heure. Demandez-en un nouveau.
        </FormMessage>
        <Link href="/mot-de-passe-oublie" className={buttonPrimaryBlock}>
          Demander un nouveau lien
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Nouveau mot de passe"
      subtitle={`Choisissez-en un d'au moins ${MIN_PASSWORD_LENGTH} caractères.`}
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormMessage>{error}</FormMessage>
        <Field
          label="Nouveau mot de passe"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          hint={`${MIN_PASSWORD_LENGTH} caractères minimum.`}
        />
        <Field
          label="Confirmation"
          name="confirmation"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
        />
        <SubmitButton pending={pending}>Enregistrer</SubmitButton>
      </form>
    </AuthCard>
  );
}
