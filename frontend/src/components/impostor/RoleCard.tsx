interface RoleCardProps {
  role: "player" | "impostor" | null;
  word: string | null;
  hint: string | null;
}

export default function RoleCard({ role, word, hint }: RoleCardProps) {
  if (role === null) {
    return (
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-center">
        <p className="text-zinc-400">Oczekiwanie na rolę...</p>
      </section>
    );
  }

  if (role === "player") {
    return (
      <section
        className="
          rounded-2xl
          border border-emerald-900/50
          bg-emerald-950/30
          p-6
          text-center
        "
      >
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-emerald-400">
          Twoje hasło
        </p>

        <h2 className="mt-4 text-4xl font-black sm:text-5xl">{word}</h2>

        <p className="mt-4 text-sm text-zinc-400">Nie zdradź go impostorowi.</p>
      </section>
    );
  }

  return (
    <section
      className="
        rounded-2xl
        border border-red-900/50
        bg-red-950/30
        p-6
        text-center
      "
    >
      <p className="text-sm font-semibold uppercase tracking-[0.25em] text-red-400">
        Impostor
      </p>

      <h2 className="mt-4 text-3xl font-black">Jesteś impostorem</h2>

      <p className="mt-5 text-sm text-zinc-400">Twoja podpowiedź:</p>

      <div
        className="
          mx-auto
          mt-3
          max-w-md
          rounded-xl
          border border-red-900/40
          bg-zinc-950/60
          px-5 py-4
          text-3xl
          font-black
        "
      >
        {hint}
      </div>

      <p className="mt-4 text-sm text-zinc-500">
        Udawaj, że znasz właściwe hasło.
      </p>
    </section>
  );
}
