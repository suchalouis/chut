"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthCard, authErrorMessage, Field, FormMessage, SubmitButton } from "@/components/auth-ui";
import { buttonLink } from "@/components/ui";
import { attempt, authClient, safeNextPath } from "@/lib/auth-client";

export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("suivant"));
  const passwordReset = params.get("reinitialise") === "1";
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error } = await attempt(() =>
      authClient.signIn.email({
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
      title="Se connecter"
      subtitle="Heureux de vous revoir."
      footer={
        <>
          Pas encore de compte ?
          <Link href={`/inscription?suivant=${encodeURIComponent(next)}`} className={buttonLink}>
            Créer un compte
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        {passwordReset && (
          <FormMessage tone="success">
            Mot de passe modifié. Connectez-vous avec le nouveau.
          </FormMessage>
        )}
        <FormMessage>{error}</FormMessage>
        <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" />
        <Field
          label="Mot de passe"
          name="password"
          type="password"
          autoComplete="current-password"
          labelAside={
            <Link href="/mot-de-passe-oublie" className={`${buttonLink} text-sm`}>
              Mot de passe oublié ?
            </Link>
          }
        />
        <SubmitButton pending={pending}>Se connecter</SubmitButton>
      </form>
    </AuthCard>
  );
}
