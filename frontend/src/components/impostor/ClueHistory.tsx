interface ClueHistoryProps {
  clues: {
    player: {
      id: number;
      nickname: string;
    };

    clue: string;
  }[];
}

export default function ClueHistory({ clues }: ClueHistoryProps) {
  return (
    <section
      className="
        rounded-2xl
        border border-zinc-800
        bg-zinc-900/70
        p-6
      "
    >
      <div className="flex items-center justify-between">
        <div>
          <p
            className="
              text-sm
              font-semibold
              uppercase
              tracking-[0.2em]
              text-zinc-500
            "
          >
            Historia
          </p>

          <h2 className="mt-1 text-xl font-bold">Podpowiedzi</h2>
        </div>

        <span
          className="
            rounded-full
            bg-zinc-800
            px-3 py-1
            text-sm
            font-semibold
            text-zinc-400
          "
        >
          {clues.length}
        </span>
      </div>

      {clues.length === 0 ? (
        <div
          className="
            mt-5
            rounded-xl
            border border-dashed
            border-zinc-800
            bg-zinc-950/40
            p-5
            text-center
            text-sm
            text-zinc-500
          "
        >
          Nie ma jeszcze żadnych podpowiedzi.
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {clues.map((submittedClue, index) => (
            <div
              key={`${submittedClue.player.id}-${index}`}
              className="
                  flex
                  gap-3
                  rounded-xl
                  border border-zinc-800
                  bg-zinc-950/50
                  p-4
                "
            >
              <div
                className="
                    flex
                    h-10
                    w-10
                    shrink-0
                    items-center
                    justify-center
                    rounded-full
                    bg-violet-500/10
                    font-bold
                    text-violet-300
                  "
              >
                {submittedClue.player.nickname.charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-300">
                  {submittedClue.player.nickname}
                </p>

                <p className="mt-1 break-words text-zinc-100">
                  {submittedClue.clue}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
