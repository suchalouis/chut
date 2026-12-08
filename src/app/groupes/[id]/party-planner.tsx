"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { AlertIcon, CalendarIcon, CheckIcon } from "@/components/icons";
import {
  buttonLink,
  buttonPrimary,
  buttonSecondary,
  fieldLabel,
  FormMessage,
  input,
} from "@/components/ui";
import { formatDay } from "@/lib/format";
import {
  confirmPartyDateAction,
  remindWaitingAction,
  saveAvailabilityAction,
  setPartyWindowAction,
  type ActionState,
} from "../actions";

export interface PartyData {
  start: string;
  end: string;
  days: string[];
  myDays: string[];
  /** Nombre d'autres participants libres, par jour (absent = personne). */
  othersFree: Record<string, number>;
  /** Noms des participants libres, soi compris, par jour (absent = personne). */
  freeByDay: Record<string, string[]>;
  memberCount: number;
  respondedCount: number;
  waiting: string[];
  ranking: { day: string; available: string[]; unavailable: string[] }[];
  confirmedDate: string | null;
}

type View = "periode" | "saisie" | "resultats" | "fixee";

const WEEKDAYS = [
  ["L", "lundi"],
  ["M", "mardi"],
  ["M", "mercredi"],
  ["J", "jeudi"],
  ["V", "vendredi"],
  ["S", "samedi"],
  ["D", "dimanche"],
] as const;

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const fmt = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" }).format(utc(iso));
const dayNumber = (iso: string) => (iso.endsWith("-01") ? "1er" : String(Number(iso.slice(8))));

/** « du 1er au 31 décembre » ou « du 15 novembre au 15 janvier ». */
function periodText(start: string, end: string) {
  const month = (iso: string) => fmt(iso, { month: "long" });
  return start.slice(0, 7) === end.slice(0, 7)
    ? `du ${dayNumber(start)} au ${dayNumber(end)} ${month(end)}`
    : `du ${dayNumber(start)} ${month(start)} au ${dayNumber(end)} ${month(end)}`;
}

/** « 1er – 31 déc. » ou « 15 nov. – 15 janv. ». */
function periodChip(start: string, end: string) {
  const month = (iso: string) => fmt(iso, { month: "short" });
  return start.slice(0, 7) === end.slice(0, 7)
    ? `${dayNumber(start)} – ${dayNumber(end)} ${month(end)}`
    : `${dayNumber(start)} ${month(start)} – ${dayNumber(end)} ${month(end)}`;
}

/** Regroupe les jours par mois ; `offset` décale le premier jour (semaine commençant le lundi). */
function months(days: string[]) {
  const byMonth = new Map<string, string[]>();
  for (const d of days) byMonth.set(d.slice(0, 7), [...(byMonth.get(d.slice(0, 7)) ?? []), d]);
  return [...byMonth.values()].map((list) => ({
    label: fmt(list[0], { month: "long", year: "numeric" }),
    offset: (utc(list[0]).getUTCDay() + 6) % 7,
    days: list,
  }));
}

/** Ajoute la soirée à l'agenda de l'utilisateur (fichier .ics, événement sur la journée). */
function downloadIcs(groupName: string, day: string) {
  const compact = day.replaceAll("-", "");
  const next = new Date(utc(day).getTime() + 86_400_000).toISOString().slice(0, 10).replaceAll("-", "");
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  const summary = `Soirée « ${groupName} »`.replace(/([,;\\])/g, "\\$1");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Chut.//Soiree//FR",
    "BEGIN:VEVENT",
    `UID:${compact}-${crypto.randomUUID()}@chut`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact}`,
    `DTEND;VALUE=DATE:${next}`,
    `SUMMARY:${summary}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "soiree.ics";
  a.click();
  URL.revokeObjectURL(url);
}

function Dots({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-flex gap-[3px] ${className}`}>
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className={`dot ${n > 1 ? `dot-${n}` : ""} size-[5px] rounded-full bg-current`}
        />
      ))}
    </span>
  );
}

function PeriodForm({
  party,
  memberCount,
  pending,
  error,
  onSubmit,
}: {
  party: PartyData | null;
  memberCount: number;
  pending: boolean;
  error?: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const year = new Date().getFullYear();
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-[18px]">
      {memberCount <= 2 && (
        <div role="note" className="flex gap-2.5 rounded-xl bg-soft px-3.5 py-3 text-sm leading-relaxed">
          <AlertIcon size={18} className="mt-px shrink-0" />
          <span>
            Vous n&apos;êtes que {memberCount} pour l&apos;instant. Vous pouvez déjà ouvrir les
            disponibilités : les prochains participants répondront en arrivant.
          </span>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <div className="flex flex-[1_1_180px] flex-col gap-1.5">
          <label htmlFor="party-start" className={fieldLabel}>Du</label>
          <input
            id="party-start"
            name="start"
            type="date"
            required
            defaultValue={party?.start ?? `${year}-12-01`}
            aria-invalid={error ? true : undefined}
            aria-describedby="party-help"
            className={input}
          />
        </div>
        <div className="flex flex-[1_1_180px] flex-col gap-1.5">
          <label htmlFor="party-end" className={fieldLabel}>Au</label>
          <input
            id="party-end"
            name="end"
            type="date"
            required
            defaultValue={party?.end ?? `${year}-12-31`}
            aria-invalid={error ? true : undefined}
            aria-describedby="party-help"
            className={input}
          />
        </div>
      </div>
      {error ? (
        <p id="party-help" role="alert" className="flex items-start gap-2 text-sm text-accent-fg">
          <AlertIcon size={16} className="mt-0.5 shrink-0" />
          {error}
        </p>
      ) : (
        <p id="party-help" className="text-[13px] text-muted">
          62 jours maximum. Vous pourrez fixer la date dès les premières réponses.
        </p>
      )}
      <button type="submit" disabled={pending} aria-busy={pending} className={`${buttonPrimary} self-start`}>
        {party ? "Enregistrer la période" : "Ouvrir les disponibilités"}
      </button>
    </form>
  );
}

/** Une grille par mois ; `renderDay` dessine la case d'un jour de la période. */
function MonthGrids({
  days,
  renderDay,
}: {
  days: string[];
  renderDay: (day: string, column: number) => ReactNode;
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-x-7 gap-y-5">
      {months(days).map((m) => (
        <div key={m.label} role="group" aria-label={m.label} className="flex flex-col gap-2">
          <h3 className="text-[15px] font-bold capitalize">{m.label}</h3>
          <div className="grid grid-cols-7 gap-[3px]">
            {WEEKDAYS.map(([letter, name]) => (
              <abbr
                key={name}
                title={name}
                className="py-1 text-center text-xs font-semibold text-muted no-underline"
              >
                {letter}
              </abbr>
            ))}
            {Array.from({ length: m.offset }, (_, i) => (
              <span key={`blank-${i}`} aria-hidden="true" />
            ))}
            {m.days.map((day, i) => renderDay(day, (m.offset + i) % 7))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Calendrier en lecture seule : nombre de personnes libres par jour, noms au survol. */
function Overview({ party }: { party: PartyData }) {
  // Survol à la souris, focus au clavier, toucher sur mobile.
  const [active, setActive] = useState<string | null>(null);

  return (
    <MonthGrids
      days={party.days}
      renderDay={(day, column) => {
        const names = party.freeByDay[day] ?? [];
        const count = names.length;
        // Aux bords de la semaine, la bulle s'aligne sur la case pour rester dans la carte.
        const align = column < 2 ? "left-0" : column > 4 ? "right-0" : "left-1/2 -translate-x-1/2";
        return (
          <div
            key={day}
            className="relative"
            onPointerEnter={(e) => e.pointerType === "mouse" && setActive(day)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
          >
            <button
              type="button"
              aria-label={`${formatDay(day)}, ${
                count === 0 ? "personne de disponible" : `${count} disponible${count > 1 ? "s" : ""} : ${names.join(", ")}`
              }`}
              onClick={() => setActive(day)}
              onFocus={() => setActive(day)}
              onBlur={() => setActive(null)}
              onKeyDown={(e) => e.key === "Escape" && setActive(null)}
              className={`flex min-h-12 w-full flex-col items-center justify-center rounded-[10px] border leading-tight hover:border-accent focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent ${
                count > 0 ? "border-line bg-soft" : "border-line bg-card"
              }`}
            >
              <span className="text-[15px] font-medium">{Number(day.slice(8))}</span>
              <span className={`text-[10px] whitespace-nowrap ${count > 0 ? "font-bold text-accent-fg" : "text-muted"}`}>
                {count} dispo
              </span>
            </button>
            {active === day && (
              <div
                aria-hidden="true"
                className={`absolute bottom-full z-10 w-max max-w-[200px] pb-1.5 ${align}`}
              >
                <div className="rounded-lg bg-fg px-3 py-2 text-left text-[13px] leading-snug text-bg shadow-lg">
                  <strong className="block first-letter:uppercase">{formatDay(day)}</strong>
                  {count === 0 ? (
                    <span>Personne de disponible</span>
                  ) : (
                    <ul>
                      {names.map((name, i) => (
                        <li key={i} className="break-words">{name}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      }}
    />
  );
}

function Calendar({
  groupId,
  party,
  hasResults,
  onSeeResults,
}: {
  groupId: string;
  party: PartyData;
  hasResults: boolean;
  onSeeResults: () => void;
}) {
  const [selected, setSelected] = useState(() => new Set(party.myDays));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const count = selected.size;

  function toggle(day: string) {
    setSaved(false);
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(day)) next.add(day);
      return next;
    });
  }

  function save() {
    startTransition(async () => {
      const result = await saveAvailabilityAction(groupId, [...selected].sort());
      setError(result?.error);
      setSaved(!result?.error);
    });
  }

  return (
    <>
      <ul aria-label="Légende" className="flex flex-wrap gap-x-[18px] gap-y-2 text-[13px] text-muted">
        <li className="flex items-center gap-2">
          <span className="inline-flex size-[22px] items-center justify-center rounded-md bg-accent text-white">
            <CheckIcon size={12} strokeWidth={4} />
          </span>
          Libre
        </li>
        <li className="flex items-center gap-2">
          <span className="size-5 rounded-md border border-line bg-card" />
          Pas libre
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-line bg-soft px-1 text-[11px] font-bold text-fg">
            3
          </span>
          autres personnes libres ce jour-là
        </li>
        <li>Les jours hors période ne s&apos;affichent pas.</li>
      </ul>

      <MonthGrids
        days={party.days}
        renderDay={(day) => {
          const on = selected.has(day);
          const others = party.othersFree[day] ?? 0;
          return (
            <button
              key={day}
              type="button"
              aria-pressed={on}
              aria-label={`${formatDay(day)}, ${on ? "disponible" : "pas disponible"}${
                others > 0 ? `, ${others} autre${others > 1 ? "s personnes libres" : " personne libre"}` : ""
              }`}
              onClick={() => toggle(day)}
              className={`relative min-h-11 rounded-[10px] border text-[15px] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent ${
                on
                  ? "border-accent bg-accent font-extrabold text-white"
                  : "border-line bg-card font-medium hover:border-accent"
              }`}
            >
              {Number(day.slice(8))}
              {on && <CheckIcon size={10} strokeWidth={4} className="absolute top-1 left-1" />}
              {others > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute top-0.5 right-0.5 h-[15px] min-w-[15px] rounded-full px-[3px] text-[10px] leading-[15px] font-bold ${
                    on ? "bg-white/25 text-white" : "bg-soft text-fg"
                  }`}
                >
                  {others}
                </span>
              )}
            </button>
          );
        }}
      />

      <FormMessage>{error}</FormMessage>
      {saved && (
        <FormMessage tone="success">
          C&apos;est noté : {count} jour{count > 1 ? "s" : ""} enregistré{count > 1 ? "s" : ""}.
          Vous pourrez {count > 1 ? "les" : "le"} modifier tant que la date n&apos;est pas fixée.
        </FormMessage>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          disabled={count === 0 || pending}
          aria-busy={pending}
          onClick={save}
          className={`${buttonPrimary} disabled:cursor-not-allowed`}
        >
          {count === 0
            ? "Cochez au moins un jour"
            : `Enregistrer mes disponibilités (${count} jour${count > 1 ? "s" : ""})`}
        </button>
        {(saved || hasResults) && (
          <button type="button" onClick={onSeeResults} className={buttonLink}>
            Voir les meilleures dates
          </button>
        )}
      </div>
    </>
  );
}

export function PartyPlanner({
  groupId,
  groupName,
  party,
  memberCount,
  isOrganizer,
  isMember,
}: {
  groupId: string;
  groupName: string;
  party: PartyData | null;
  memberCount: number;
  isOrganizer: boolean;
  isMember: boolean;
}) {
  const [dialog, confirm] = useConfirm();
  const [pending, startTransition] = useTransition();
  const [view, setView] = useState<View>(() => {
    if (!party) return "periode";
    if (party.confirmedDate) return "fixee";
    if (isMember && party.myDays.length === 0) return "saisie";
    return "resultats";
  });
  const [windowError, setWindowError] = useState<string>();
  const [message, setMessage] = useState<ActionState>();
  const [showOverview, setShowOverview] = useState(false);

  if (!party && !isOrganizer) return null;

  const shown: View = !party ? "periode" : view === "fixee" && !party.confirmedDate ? "resultats" : view;
  const subtitle = {
    periode:
      "Choisissez une période : chacun cochera les jours où il est libre, et Chut. trouvera la date qui arrange le plus de monde.",
    saisie: party && `Cochez les jours où vous êtes libre, ${periodText(party.start, party.end)}.`,
    fixee: "La date est choisie. Il ne reste plus qu’à trouver le cadeau.",
    resultats:
      party &&
      `Disponibilités ${periodText(party.start, party.end)} · ${
        party.respondedCount === 0
          ? `aucune réponse sur ${party.memberCount}`
          : `${party.respondedCount} réponse${party.respondedCount > 1 ? "s" : ""} sur ${party.memberCount}`
      }`,
  }[shown];

  function submitWindow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await setPartyWindowAction(groupId, undefined, form);
      setWindowError(result?.error);
      if (!result?.error) setView(isMember ? "saisie" : "resultats");
    });
  }

  async function fix(day: string) {
    const ok = await confirm({
      title: "Fixer cette date ?",
      text: `La soirée sera fixée au ${formatDay(day)}. Chaque participant recevra un e-mail.`,
      confirmLabel: "Fixer la date",
    });
    if (!ok) return;
    startTransition(async () => {
      const result = await confirmPartyDateAction(groupId, day);
      setMessage(result);
      if (!result?.error) setView("fixee");
    });
  }

  function remind() {
    startTransition(async () => setMessage(await remindWaitingAction(groupId)));
  }

  return (
    <section
      aria-labelledby="party-title"
      className="flex flex-col gap-[18px] rounded-2xl border border-line bg-card p-3.5 sm:p-6"
    >
      {dialog}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-[260px] flex-1 flex-col gap-1">
          <h2 id="party-title" className="text-[19px] font-bold">Organiser la soirée</h2>
          <p className="text-sm leading-normal text-muted">{subtitle}</p>
        </div>
        {party && shown !== "periode" && shown !== "fixee" && (
          <span className="rounded-full bg-soft px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-muted">
            {periodChip(party.start, party.end)}
          </span>
        )}
      </div>

      {shown === "periode" && (
        <PeriodForm
          party={party}
          memberCount={memberCount}
          pending={pending}
          error={windowError}
          onSubmit={submitWindow}
        />
      )}

      {party && shown === "saisie" && (
        <Calendar
          groupId={groupId}
          party={party}
          hasResults={party.respondedCount > 0}
          onSeeResults={() => setView("resultats")}
        />
      )}

      {party && shown === "resultats" && party.respondedCount === 0 && (
        <div className="flex flex-col items-center gap-2.5 rounded-[14px] border border-dashed border-line px-5 py-7 text-center">
          <Dots className="text-accent-fg [&>span]:size-2" />
          <strong className="text-base">Aucune disponibilité pour l&apos;instant</strong>
          <span className="max-w-[420px] text-sm leading-normal text-muted">
            Les meilleures dates s&apos;afficheront dès les premières réponses. En attente des{" "}
            {party.memberCount} participants.
          </span>
          {isMember && (
            <button type="button" onClick={() => setView("saisie")} className={buttonSecondary}>
              Saisir mes disponibilités
            </button>
          )}
        </div>
      )}

      {party && shown === "resultats" && party.respondedCount > 0 && (
        <>
          <h3 className="text-base font-bold">Meilleures dates</h3>
          <ol className="flex flex-col gap-2.5">
            {party.ranking.map((r, i) => (
              <li
                key={r.day}
                className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[14px] px-4 py-3.5 ${
                  i === 0 ? "border-[1.5px] border-accent bg-accent-soft" : "border border-line bg-card"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-8 flex-none items-center justify-center rounded-full font-extrabold ${
                    i === 0 ? "bg-accent text-white" : "bg-soft text-fg"
                  }`}
                >
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-[5px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-[17px]">{formatDay(r.day)}</strong>
                    {i === 0 && (
                      <span className="rounded-full bg-accent px-[9px] py-[3px] text-xs font-bold text-white">
                        La plus consensuelle
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 text-sm">
                    <span className="font-semibold">
                      {r.available.length}/{party.respondedCount} disponibles
                    </span>
                    <span aria-hidden="true" className="h-1.5 max-w-24 flex-[0_1_96px] overflow-hidden rounded-full bg-soft">
                      <span
                        className="block h-full bg-accent"
                        style={{ width: `${Math.round((r.available.length / party.respondedCount) * 100)}%` }}
                      />
                    </span>
                  </div>
                  <span className="text-[13px] text-muted">
                    {r.unavailable.length === 0
                      ? "Tout le monde est disponible"
                      : `${r.unavailable.length > 1 ? "Absents" : "Absent"} : ${r.unavailable.join(", ")}`}
                  </span>
                </div>
                {isOrganizer && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => fix(r.day)}
                    aria-label={`Fixer la soirée au ${formatDay(r.day)}`}
                    className={i === 0 ? buttonPrimary : buttonSecondary}
                  >
                    Fixer cette date
                  </button>
                )}
              </li>
            ))}
          </ol>
        </>
      )}

      {party && shown === "resultats" && party.respondedCount > 0 && (
        <>
          <button
            type="button"
            aria-expanded={showOverview}
            aria-controls="party-overview"
            onClick={() => setShowOverview((v) => !v)}
            className={`${buttonSecondary} self-start`}
          >
            <CalendarIcon size={16} />
            {showOverview ? "Masquer le calendrier complet" : "Afficher le calendrier complet"}
          </button>
          <div id="party-overview" hidden={!showOverview}>
            {showOverview && <Overview party={party} />}
          </div>
        </>
      )}

      {party && shown === "resultats" && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          {party.waiting.length > 0 && (
            <>
              <Dots />
              <span>En attente de : {party.waiting.join(", ")}</span>
              {isOrganizer && (
                <button type="button" disabled={pending} onClick={remind} className={buttonLink}>
                  Leur glisser un rappel
                </button>
              )}
            </>
          )}
          <span className="ml-auto flex flex-wrap gap-x-4">
            {isOrganizer && (
              <button type="button" onClick={() => setView("periode")} className={buttonLink}>
                Modifier la période
              </button>
            )}
            {isMember && (
              <button type="button" onClick={() => setView("saisie")} className={buttonLink}>
                Modifier mes disponibilités
              </button>
            )}
          </span>
        </div>
      )}

      {party && shown === "fixee" && party.confirmedDate && (
        <>
          <div role="status" className="flex flex-wrap items-start gap-3.5 rounded-[14px] bg-ok-soft p-[18px] text-ok">
            <CheckIcon size={28} className="shrink-0" />
            <div className="flex min-w-[220px] flex-1 flex-col gap-1">
              <strong className="text-lg">Soirée fixée le {formatDay(party.confirmedDate)}</strong>
              <span className="text-sm leading-normal">Chut… n&apos;oubliez pas votre cadeau !</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={() => downloadIcs(groupName, party.confirmedDate!)}
              className={buttonSecondary}
            >
              <CalendarIcon size={16} />
              Ajouter à mon agenda
            </button>
            {isOrganizer && (
              <button type="button" onClick={() => setView("resultats")} className={buttonLink}>
                Changer la date
              </button>
            )}
          </div>
        </>
      )}

      <FormMessage>{message?.error}</FormMessage>
      {shown === "resultats" && <FormMessage tone="success">{message?.success}</FormMessage>}
    </section>
  );
}
