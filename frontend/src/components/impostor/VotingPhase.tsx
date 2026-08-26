import type {
  Player,
} from "../../types/api";


interface VotingPhaseProps {
  players: Player[];
  playerId: number;

  votesSubmitted: number;

  hasVoted: boolean;
  submittingVote: boolean;

  onVote: (
    targetPlayerId: number,
  ) => void;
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
    <section>
      <hr />

      <h2>Głosowanie</h2>

      <p>
        Wybierz osobę, którą
        podejrzewasz o bycie impostorem.
      </p>

      <p>
        Zagłosowało:{" "}
        <strong>
          {votesSubmitted}
          {" / "}
          {players.length}
        </strong>
      </p>

      {!hasVoted && (
        <div>
          {players
            .filter(
              (player) =>
                player.id !== playerId,
            )
            .map((player) => (
              <button
                key={player.id}
                onClick={() =>
                  onVote(player.id)
                }
                disabled={submittingVote}
              >
                {player.nickname}
              </button>
            ))}
        </div>
      )}

      {hasVoted && (
        <p>
          Głos oddany. Czekamy
          na pozostałych.
        </p>
      )}
    </section>
  );
}