import type { ImpostorMode } from "../../api/api";

interface CluePhaseProps {
  mode: ImpostorMode;

  currentPlayer: {
    id: number;
    nickname: string;
  } | null;

  playerId: number;

  turnPosition: number | null;
  totalPlayers: number | null;

  clue: string;
  submittingTurn: boolean;

  onClueChange: (value: string) => void;
  onSubmitTurn: () => void;
}

export default function CluePhase({
  mode,
  currentPlayer,
  playerId,
  turnPosition,
  totalPlayers,
  clue,
  submittingTurn,
  onClueChange,
  onSubmitTurn,
}: CluePhaseProps) {
  if (!currentPlayer) {
    return (
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-center">
        <p className="text-zinc-400">Oczekiwanie na turę...</p>
      </section>
    );
  }

  const isMyTurn = currentPlayer.id === playerId;

  return (
    <section
      className="
        rounded-2xl
        border border-zinc-800
        bg-zinc-900/70
        p-6
      "
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-zinc-500">
            Aktualna tura
          </p>

          <h2 className="mt-2 text-2xl font-bold">{currentPlayer.nickname}</h2>
        </div>

        {turnPosition !== null && totalPlayers !== null && (
          <div
            className="
                self-start
                rounded-full
                bg-zinc-800
                px-4 py-2
                text-sm
                font-semibold
                text-zinc-300
              "
          >
            {turnPosition} / {totalPlayers}
          </div>
        )}
      </div>

      {isMyTurn ? (
        <div
          className="
            mt-6
            rounded-xl
            border border-violet-500/40
            bg-violet-500/10
            p-5
          "
        >
          <p className="font-semibold text-violet-300">Twoja kolej</p>

          {mode === "offline" && (
            <>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Powiedz swoją podpowiedź na głos, a potem potwierdź zakończenie
                tury.
              </p>

              <button
                onClick={onSubmitTurn}
                disabled={submittingTurn}
                className="
                  mt-5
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
                {submittingTurn ? "Czekaj..." : "Gotowe"}
              </button>
            </>
          )}

          {mode === "online" && (
            <>
              <p className="mt-2 text-sm text-zinc-400">
                Wpisz jedną podpowiedź.
              </p>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  value={clue}
                  onChange={(event) => onClueChange(event.target.value)}
                  placeholder="Wpisz podpowiedź..."
                  maxLength={200}
                  className="
                    min-w-0
                    flex-1
                    rounded-xl
                    border border-zinc-700
                    bg-zinc-950
                    px-4 py-3
                    outline-none
                    transition
                    placeholder:text-zinc-600
                    focus:border-violet-500
                    focus:ring-2
                    focus:ring-violet-500/20
                  "
                />

                <button
                  onClick={onSubmitTurn}
                  disabled={submittingTurn || !clue.trim()}
                  className="
                    rounded-xl
                    bg-violet-600
                    px-6 py-3
                    font-semibold
                    transition
                    hover:bg-violet-500
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "
                >
                  {submittingTurn ? "Wysyłanie..." : "Wyślij"}
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div
          className="
            mt-6
            rounded-xl
            border border-zinc-800
            bg-zinc-950/50
            p-4
            text-sm
            text-zinc-400
          "
        >
          Czekamy na podpowiedź gracza{" "}
          <strong className="text-zinc-200">{currentPlayer.nickname}</strong>.
        </div>
      )}
    </section>
  );
}
