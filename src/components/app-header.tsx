import Link from "next/link";
import { SignOutButton } from "./sign-out-button";

export function AppHeader({ userName }: { userName: string }) {
  return (
    <header className="border-b border-black/10 dark:border-white/10">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/groupes" className="font-semibold text-red-700 dark:text-red-400">
          🎁 Secret Santa
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden text-zinc-600 sm:inline dark:text-zinc-400">{userName}</span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}

export const buttonPrimary =
  "inline-flex items-center justify-center rounded-lg bg-red-700 px-4 py-2 font-medium text-white transition-colors hover:bg-red-800 disabled:opacity-60";

export const buttonSecondary =
  "inline-flex items-center justify-center rounded-lg border border-black/15 px-4 py-2 font-medium transition-colors hover:bg-black/5 disabled:opacity-60 dark:border-white/20 dark:hover:bg-white/10";

export const card =
  "rounded-2xl border border-black/10 bg-white p-6 dark:border-white/15 dark:bg-zinc-900";
