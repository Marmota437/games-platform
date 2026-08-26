import type { Player, PlayerPresenceStatus } from "../../types/api";

interface GamePlayersProps {
  players: Player[];
  playerId: number;

  playerPresence: Record<number, PlayerPresenceStatus>;
}

export default function GamePlayers({
  players,
  playerId,
  playerPresence,
}: GamePlayersProps) {
  return (
    <section
      className="
        rounded-2xl
        border border-zinc-800
        bg-zinc-900/70
        p-5
      "
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-bold">Gracze</h2>

        <span
          className="
            rounded-full
            bg-zinc-800
            px-3 py-1
            text-xs
            text-zinc-400
          "
        >
          {players.length}
        </span>
      </div>

      <div
        className="
          grid
          gap-2
          sm:grid-cols-2
          lg:grid-cols-3
        "
      >
        {players.map((player) => {
          const isMe = player.id === playerId;

          const presence = playerPresence[player.id] ?? "disconnected";

          return (
            <div
              key={player.id}
              className={`
                flex
                items-center
                justify-between
                rounded-xl
                border
                px-3
                py-3
                ${
                  isMe
                    ? "border-violet-500/40 bg-violet-500/10"
                    : "border-zinc-800 bg-zinc-950/50"
                }
              `}
            >
              <div className="flex min-w-0 items-center gap-3">
                {/* STATUS */}

                <span
                  className={`
                    h-2.5
                    w-2.5
                    shrink-0
                    rounded-full
                    ${
                      presence === "connected"
                        ? "bg-emerald-400"
                        : presence === "reconnecting"
                          ? "animate-pulse bg-amber-400"
                          : "bg-red-500"
                    }
                  `}
                />

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {player.nickname}
                  </p>

                  <p className="text-xs text-zinc-500">
                    {presence === "connected"
                      ? "Online"
                      : presence === "reconnecting"
                        ? "Łączenie ponownie..."
                        : "Offline"}
                  </p>
                </div>
              </div>

              <div className="ml-2 flex gap-1">
                {player.is_host && (
                  <span
                    className="
                      rounded-full
                      bg-amber-500/10
                      px-2
                      py-1
                      text-[10px]
                      font-bold
                      text-amber-300
                    "
                  >
                    HOST
                  </span>
                )}

                {isMe && (
                  <span
                    className="
                      rounded-full
                      bg-violet-500/10
                      px-2
                      py-1
                      text-[10px]
                      font-bold
                      text-violet-300
                    "
                  >
                    TY
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
