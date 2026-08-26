import type { ImpostorMode } from "../../api/api";

import type { PlayerPresenceStatus, Room } from "../../types/api";

interface LobbyProps {
  room: Room;
  playerId: number;

  connected: boolean;

  isHost: boolean;

  mode: ImpostorMode;

  starting: boolean;

  playerPresence: Record<number, PlayerPresenceStatus>;

  actionError: string | null;

  onModeChange: (mode: ImpostorMode) => void;

  onStartGame: () => void;
}

export default function Lobby({
  room,
  playerId,
  connected,
  isHost,
  mode,
  starting,
  playerPresence,
  actionError,
  onModeChange,
  onStartGame,
}: LobbyProps) {
  const activePlayers = room.players.length;
  const canStart = activePlayers >= 3 && connected;

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-10 text-zinc-100">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-violet-400">
              Lobby
            </p>

            <h1 className="mt-2 text-4xl font-black">Impostor</h1>
          </div>

          <div
            className={`
              inline-flex items-center gap-2
              self-start rounded-full
              border px-3 py-2
              text-sm font-medium
              ${
                connected
                  ? "border-emerald-900/60 bg-emerald-950/50 text-emerald-300"
                  : "border-red-900/60 bg-red-950/50 text-red-300"
              }
            `}
          >
            <span
              className={`
                h-2.5 w-2.5 rounded-full
                ${connected ? "bg-emerald-400" : "bg-red-400"}
              `}
            />

            {connected ? "Połączono" : "Rozłączono"}
          </div>
        </header>

        <section
          className="
            rounded-2xl
            border border-zinc-800
            bg-zinc-900/70
            p-6
            text-center
          "
        >
          <p className="text-sm uppercase tracking-[0.25em] text-zinc-500">
            Kod pokoju
          </p>

          <div
            className="
              mt-3
              text-4xl
              font-black
              tracking-[0.3em]
              text-violet-300
              sm:text-5xl
            "
          >
            {room.code}
          </div>

          <p className="mt-3 text-sm text-zinc-500">
            Udostępnij ten kod znajomym.
          </p>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <section
            className="
              rounded-2xl
              border border-zinc-800
              bg-zinc-900/70
              p-6
            "
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">Gracze</h2>

              <span
                className="
                  rounded-full
                  bg-zinc-800
                  px-3 py-1
                  text-sm
                  text-zinc-400
                "
              >
                {room.players.length}
              </span>
            </div>

            <div className="space-y-3">
              {room.players.map((player) => {
                const isMe = player.id === playerId;

                const presence = playerPresence[player.id] ?? "disconnected";

                return (
                  <div
                    key={player.id}
                    className={`
                        flex items-center
                        justify-between
                        rounded-xl
                        border
                        px-4 py-3
                        ${
                          isMe
                            ? "border-violet-500/50 bg-violet-500/10"
                            : "border-zinc-800 bg-zinc-950/50"
                        }
                      `}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="
                            flex h-10 w-10
                            items-center justify-center
                            rounded-full
                            bg-zinc-800
                            font-bold
                            text-zinc-300
                          "
                      >
                        {player.nickname.charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`
                                h-2.5
                                w-2.5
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

                          <p className="font-semibold">{player.nickname}</p>
                        </div>

                        <p className="mt-1 text-xs text-zinc-500">
                          {presence === "connected"
                            ? "Online"
                            : presence === "reconnecting"
                              ? "Łączenie ponownie..."
                              : "Offline"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {player.is_host && (
                        <span
                          className="
                              rounded-full
                              bg-amber-500/10
                              px-2.5 py-1
                              text-xs
                              font-semibold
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
                              px-2.5 py-1
                              text-xs
                              font-semibold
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

          <section
            className="
              rounded-2xl
              border border-zinc-800
              bg-zinc-900/70
              p-6
            "
          >
            <h2 className="text-xl font-bold">Ustawienia gry</h2>

            {isHost ? (
              <>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  Wybierz sposób przekazywania podpowiedzi.
                </p>

                <div className="mt-6 grid gap-3">
                  <button
                    type="button"
                    onClick={() => onModeChange("offline")}
                    className={`
                      rounded-xl
                      border
                      p-4
                      text-left
                      transition
                      ${
                        mode === "offline"
                          ? "border-violet-500 bg-violet-500/10"
                          : "border-zinc-800 bg-zinc-950/50 hover:border-zinc-700"
                      }
                    `}
                  >
                    <div className="font-semibold">Offline</div>

                    <p className="mt-1 text-sm text-zinc-400">
                      Podpowiedzi są mówione na głos.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onModeChange("online")}
                    className={`
                      rounded-xl
                      border
                      p-4
                      text-left
                      transition
                      ${
                        mode === "online"
                          ? "border-violet-500 bg-violet-500/10"
                          : "border-zinc-800 bg-zinc-950/50 hover:border-zinc-700"
                      }
                    `}
                  >
                    <div className="font-semibold">Online</div>

                    <p className="mt-1 text-sm text-zinc-400">
                      Podpowiedzi są wpisywane na ekranie.
                    </p>
                  </button>
                </div>

                {actionError && (
                  <div
                    className="
                    mt-4
                    rounded-xl
                    border border-red-900/50
                    bg-red-950/40
                    px-4 py-3
                    text-sm
                    text-red-300
                    "
                  >
                    {actionError}
                  </div>
                )}

                <button
                  onClick={onStartGame}
                  disabled={starting || !canStart}
                  className="
                    mt-6
                    w-full
                    rounded-xl
                    bg-violet-600
                    px-4 py-3
                    font-semibold
                    transition
                    hover:bg-violet-500
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "
                >
                  {starting ? "Uruchamianie..." : "Rozpocznij grę"}
                </button>
                {room.players.length < 3 && (
                  <p className="mt-3 text-center text-sm text-zinc-500">
                    Potrzeba minimum 3 graczy.
                  </p>
                )}
              </>
            ) : (
              <div
                className="
                  mt-6
                  rounded-xl
                  border border-zinc-800
                  bg-zinc-950/50
                  p-4
                  text-sm
                  leading-6
                  text-zinc-400
                "
              >
                Czekamy, aż host rozpocznie grę.
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
