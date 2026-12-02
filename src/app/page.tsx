export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">Secret Santa</h1>
      <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
        Organisez vos échanges de cadeaux : invitez vos proches, définissez les
        exclusions et laissez le tirage au sort garder le secret.
      </p>
    </main>
  );
}
