import type { ReactNode } from "react";
import { AppHeader } from "./app-header";
import { fieldLabel, input } from "./ui";

export { FormMessage, SubmitButton } from "./ui";

/** Page en carte centrée (authentification). */
export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <>
      <AppHeader />
      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:py-14">
        <div className="flex w-full max-w-[420px] flex-col gap-5 rounded-2xl border border-line bg-card px-7 py-8">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl font-extrabold">{title}</h1>
            {subtitle && <p className="leading-relaxed text-muted">{subtitle}</p>}
          </div>
          {children}
          {footer && (
            <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted">{footer}</p>
          )}
        </div>
      </main>
    </>
  );
}

export function Field({
  label,
  name,
  type = "text",
  autoComplete,
  minLength,
  hint,
  labelAside,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  minLength?: number;
  hint?: string;
  labelAside?: ReactNode;
}) {
  const id = `field-${name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className={fieldLabel}>
          {label}
        </label>
        {labelAside}
      </div>
      <input
        id={id}
        name={name}
        type={type}
        required
        autoComplete={autoComplete}
        minLength={minLength}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={input}
      />
      {hint && (
        <span id={`${id}-hint`} className="text-[13px] text-muted">
          {hint}
        </span>
      )}
    </div>
  );
}

const AUTH_ERRORS: Record<string, string> = {
  USER_ALREADY_EXISTS: "Un compte existe déjà avec cet e-mail. Connectez-vous plutôt.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Un compte existe déjà avec cet e-mail. Connectez-vous plutôt.",
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou mot de passe incorrect.",
  INVALID_EMAIL: "Saisissez une adresse e-mail valide.",
  PASSWORD_TOO_SHORT: "Le mot de passe doit faire au moins 8 caractères.",
  PASSWORD_TOO_LONG: "Le mot de passe est trop long.",
  INVALID_TOKEN: "Ce lien n'est plus valide. Demandez-en un nouveau.",
  // Codes renvoyés par le client Neon Auth (format Supabase).
  invalid_credentials: "E-mail ou mot de passe incorrect.",
  user_already_exists: "Un compte existe déjà avec cet e-mail. Connectez-vous plutôt.",
  email_exists: "Un compte existe déjà avec cet e-mail. Connectez-vous plutôt.",
  email_address_invalid: "Saisissez une adresse e-mail valide.",
  weak_password: "Le mot de passe doit faire au moins 8 caractères.",
  bad_jwt: "Ce lien n'est plus valide. Demandez-en un nouveau.",
  over_request_rate_limit: "Trop de tentatives. Réessayez dans quelques instants.",
};

/** Traduit une erreur Better Auth en message pour l'utilisateur. */
export function authErrorMessage(error: { code?: string; status?: number } | null | undefined) {
  if (!error) return null;
  if (error.code && AUTH_ERRORS[error.code]) return AUTH_ERRORS[error.code];
  if (error.status === 429) return "Trop de tentatives. Réessayez dans quelques instants.";
  return "Une erreur est survenue. Réessayez.";
}
