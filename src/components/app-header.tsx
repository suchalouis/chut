import Link from "next/link";
import { APP_NAME, ChutLogo } from "./logo";
import { SignOutButton } from "./sign-out-button";

/** En-tête commun ; sans `userName`, la version visiteur (logo seul). */
export function AppHeader({ userName }: { userName?: string }) {
  return (
    <header className="border-b border-line bg-card">
      <div className="mx-auto flex min-h-16 w-full max-w-[1120px] items-center justify-between gap-3 px-5">
        <Link
          href={userName ? "/groupes" : "/"}
          className="inline-flex min-h-11 items-center gap-2.5 text-lg font-extrabold text-fg"
        >
          <ChutLogo />
          {APP_NAME}
        </Link>
        {userName && (
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <span className="truncate font-semibold">{userName}</span>
            <SignOutButton />
          </div>
        )}
      </div>
    </header>
  );
}
