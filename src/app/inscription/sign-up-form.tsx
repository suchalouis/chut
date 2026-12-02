"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthCard, authErrorMessage, Field, FormMessage, SubmitButton } from "@/components/auth-ui";
import { buttonLink } from "@/components/ui";
import { attempt, authClient, safeNextPath } from "@/lib/auth-client";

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
    const { error } = await attempt(() =>
      authClient.signUp.email({
        name: String(form.get("name")).trim(),
        email: String(form.get("email")).trim(),
        password: String(form.get("password")),
      }),
    );
    setPending(false);
    if (error) return setError(authErrorMessage(error));
    router.push(next);
    router.refresh();
  }

  return (
    <AuthCard
      title="Créer un compte"
      subtitle="Pour organiser ou rejoindre un Secret Santa."
      footer={
        <>
          Déjà un compte ?
          <Link href={`/connexion?suivant=${encodeURIComponent(next)}`} className={buttonLink}>
            Se connecter
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormMessage>{error}</FormMessage>
        <Field
          label="Prénom ou nom affiché"
          name="name"
          autoComplete="name"
          hint="Visible par les autres participants."
        />
        <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" />
        <Field
          label="Mot de passe"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          hint={`${MIN_PASSWORD_LENGTH} caractères minimum.`}
        />
        <SubmitButton pending={pending}>Créer mon compte</SubmitButton>
      </form>
    </AuthCard>
  );
}
