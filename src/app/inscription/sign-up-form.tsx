"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthCard, authErrorMessage, Field, FormMessage, SubmitButton } from "@/components/auth-ui";
import { authClient, safeNextPath } from "@/lib/auth-client";

const MIN_PASSWORD_LENGTH = 8;

export function SignUpForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("suivant"));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error } = await authClient.signUp.email({
      name: String(form.get("name")).trim(),
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
    });
    setPending(false);
    if (error) return setError(authErrorMessage(error));
    router.push(next);
    router.refresh();
  }

  return (
    <AuthCard
      title="Créer un compte"
      footer={
        <>
          Déjà inscrit ?{" "}
          <Link href={`/connexion?suivant=${encodeURIComponent(next)}`} className="font-medium underline">
            Se connecter
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <FormMessage>{error}</FormMessage>
        <Field label="Nom affiché" name="name" autoComplete="name" hint="Visible par les autres participants." />
        <Field label="E-mail" name="email" type="email" autoComplete="email" />
        <Field
          label="Mot de passe"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          hint={`Au moins ${MIN_PASSWORD_LENGTH} caractères.`}
        />
        <SubmitButton pending={pending}>Créer mon compte</SubmitButton>
      </form>
    </AuthCard>
  );
}
