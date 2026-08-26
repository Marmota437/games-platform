import type { Player } from "../../types/api";

interface VotingPhaseProps {
  players: Player[];
  playerId: number;

  votesSubmitted: number;

  hasVoted: boolean;
  submittingVote: boolean;

  onVote: (targetPlayerId: number) => void;
}

export default function VotingPhase({
  players,
  playerId,
  votesSubmitted,
  hasVoted,
  submittingVote,
  onVote,
}: VotingPhaseProps) {
  return (
    <section
      className="
        rounded-2xl
        border border-red-900/40
        bg-red-950/20
        p-6
      "
    >
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-red-400">
          Głosowanie
        </p>

        <h2 className="mt-3 text-3xl font-black">Wybierz podejrzanego</h2>

        <p className="mt-3 text-sm text-zinc-400">
          Głosu nie można zmienić po oddaniu.
        </p>

        <div
          className="
            mx-auto
            mt-5
            inline-flex
            rounded-full
            bg-zinc-900
            px-4 py-2
            text-sm
            font-semibold
            text-zinc-300
          "
        >
          Zagłosowało: {votesSubmitted} / {players.length}
        </div>
      </div>

      {!hasVoted ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {players
            .filter((player) => player.id !== playerId)
            .map((player) => (
              <button
                key={player.id}
                onClick={() => onVote(player.id)}
                disabled={submittingVote}
                className="
                  group
                  flex
                  items-center
                  gap-3
                  rounded-xl
                  border border-zinc-800
                  bg-zinc-950/60
                  p-4
                  text-left
                  transition
                  hover:border-red-500/60
                  hover:bg-red-500/10
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                <div
                  className="
                    flex
                    h-11 w-11
                    shrink-0
                    items-center
                    justify-center
                    rounded-full
                    bg-zinc-800
                    font-bold
                    text-zinc-300
                    transition
                    group-hover:bg-red-500/20
                    group-hover:text-red-300
                  "
                >
                  {player.nickname.charAt(0).toUpperCase()}
                </div>

                <div>
                  <p className="font-semibold">{player.nickname}</p>

                  <p className="text-xs text-zinc-500">
                    Kliknij, aby zagłosować
                  </p>
                </div>
              </button>
            ))}
        </div>
      ) : (
        <div
          className="
            mt-8
            rounded-xl
            border border-emerald-900/50
            bg-emerald-950/30
            p-5
            text-center
          "
        >
          <p className="font-semibold text-emerald-300">Głos oddany</p>

          <p className="mt-2 text-sm text-zinc-400">
            Czekamy na pozostałych graczy.
          </p>
        </div>
      )}
    </section>
  );
}
