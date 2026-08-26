interface DiscussionPhaseProps {
  discussionSeconds: number;

  votingRequests: number;
  votingRequired: number;

  hasRequestedVoting: boolean;
  requestingVoting: boolean;

  onRequestVoting: () => void;
}

export default function DiscussionPhase({
  discussionSeconds,
  votingRequests,
  votingRequired,
  hasRequestedVoting,
  requestingVoting,
  onRequestVoting,
}: DiscussionPhaseProps) {
  const progress =
    votingRequired > 0
      ? Math.min((votingRequests / votingRequired) * 100, 100)
      : 0;

  return (
    <section
      className="
        rounded-2xl
        border border-amber-900/40
        bg-amber-950/20
        p-6
      "
    >
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-amber-400">
          Dyskusja
        </p>

        <h2 className="mt-3 text-3xl font-black">Kto jest impostorem?</h2>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-400">
          Porozmawiajcie o podpowiedziach i zdecydujcie, czy chcecie rozpocząć
          głosowanie.
        </p>
      </div>

      <div className="mt-8 text-center">
        <p className="text-sm text-zinc-500">Pozostały czas</p>

        <div className="mt-2 text-6xl font-black tabular-nums text-amber-300">
          {discussionSeconds}
        </div>

        <p className="mt-1 text-sm text-zinc-500">sekund</p>
      </div>

      <div
        className="
          mt-8
          rounded-xl
          border border-zinc-800
          bg-zinc-950/60
          p-4
        "
      >
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm text-zinc-400">Chce głosować</span>

          <strong className="text-zinc-200">
            {votingRequests} / {votingRequired}
          </strong>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-amber-400 transition-all duration-300"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>
      </div>

      <button
        onClick={onRequestVoting}
        disabled={hasRequestedVoting || requestingVoting}
        className="
          mt-6
          w-full
          rounded-xl
          bg-amber-500
          px-4 py-3
          font-bold
          text-zinc-950
          transition
          hover:bg-amber-400
          disabled:cursor-not-allowed
          disabled:opacity-50
        "
      >
        {hasRequestedVoting
          ? "Zgłoszono chęć głosowania"
          : requestingVoting
            ? "Wysyłanie..."
            : "Chcę głosować"}
      </button>
    </section>
  );
}
