import Link from "next/link";
import type { ReactNode } from "react";

export function AuthCard({
  title,
  children,
  footer,
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-black/10 bg-white p-8 shadow-sm dark:border-white/15 dark:bg-zinc-900">
        <Link href="/" className="text-sm font-medium text-red-700 dark:text-red-400">
          🎁 Secret Santa
        </Link>
        <h1 className="mt-2 mb-6 text-2xl font-semibold tracking-tight">{title}</h1>
        {children}
        {footer && (
          <div className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">{footer}</div>
        )}
      </div>
    </main>
  );
}

export function Field({
  label,
  name,
  type = "text",
  autoComplete,
  minLength,
  hint,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  minLength?: number;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input
        name={name}
        type={type}
        required
        autoComplete={autoComplete}
        minLength={minLength}
        className="mt-1 block w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20 dark:border-white/20"
      />
      {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-red-700 px-4 py-2.5 font-medium text-white transition-colors hover:bg-red-800 disabled:opacity-60"
    >
      {pending ? "Patientez…" : children}
    </button>
  );
}

export function FormMessage({
  tone = "error",
  children,
}: {
  tone?: "error" | "success";
  children: ReactNode;
}) {
  if (!children) return null;
  const styles =
    tone === "error"
      ? "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200"
      : "bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-200";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm ${styles}`}>
      {children}
    </p>
  );
}

const AUTH_ERRORS: Record<string, string> = {
  USER_ALREADY_EXISTS: "Un compte existe déjà avec cet e-mail. Connectez-vous plutôt.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Un compte existe déjà avec cet e-mail. Connectez-vous plutôt.",
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou mot de passe incorrect.",
  INVALID_EMAIL: "Adresse e-mail invalide.",
  PASSWORD_TOO_SHORT: "Le mot de passe est trop court.",
  PASSWORD_TOO_LONG: "Le mot de passe est trop long.",
  INVALID_TOKEN: "Ce lien n'est plus valide. Demandez-en un nouveau.",
};

/** Traduit une erreur Better Auth en message pour l'utilisateur. */
export function authErrorMessage(error: { code?: string; status?: number } | null | undefined) {
  if (!error) return null;
  if (error.code && AUTH_ERRORS[error.code]) return AUTH_ERRORS[error.code];
  if (error.status === 429) return "Trop de tentatives. Réessayez dans quelques instants.";
  return "Une erreur est survenue. Réessayez.";
}
