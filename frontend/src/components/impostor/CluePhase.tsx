import type {
  ImpostorMode,
} from "../../api/api";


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
      <section>
        <p>Oczekiwanie na turę...</p>
      </section>
    );
  }

  const isMyTurn =
    currentPlayer.id === playerId;

  return (
    <section>
      <hr />

      <p>Teraz mówi:</p>

      <h2>
        {currentPlayer.nickname}
      </h2>

      {turnPosition !== null &&
        totalPlayers !== null && (
          <p>
            {turnPosition}
            {" / "}
            {totalPlayers}
          </p>
        )}

      {isMyTurn && (
        <section>
          <p>
            <strong>
              Twoja kolej
            </strong>
          </p>

          {mode === "offline" && (
            <>
              <p>
                Powiedz swoją podpowiedź
                na głos.
              </p>

              <button
                onClick={onSubmitTurn}
                disabled={submittingTurn}
              >
                {submittingTurn
                  ? "Czekaj..."
                  : "Gotowe"}
              </button>
            </>
          )}

          {mode === "online" && (
            <>
              <input
                value={clue}
                onChange={(event) =>
                  onClueChange(
                    event.target.value,
                  )
                }
                placeholder="Wpisz podpowiedź..."
                maxLength={200}
              />

              <button
                onClick={onSubmitTurn}
                disabled={
                  submittingTurn ||
                  !clue.trim()
                }
              >
                {submittingTurn
                  ? "Wysyłanie..."
                  : "Wyślij"}
              </button>
            </>
          )}
        </section>
      )}
    </section>
  );
}