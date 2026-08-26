interface ClueHistoryProps {
  clues: {
    player: {
      id: number;
      nickname: string;
    };
    clue: string;
  }[];
}


export default function ClueHistory({
  clues,
}: ClueHistoryProps) {
  return (
    <section>
      <h2>Podpowiedzi</h2>

      {clues.length === 0 && (
        <p>
          Brak podpowiedzi.
        </p>
      )}

      {clues.length > 0 && (
        <ul>
          {clues.map(
            (submittedClue, index) => (
              <li key={index}>
                <strong>
                  {submittedClue.player.nickname}:
                </strong>{" "}
                {submittedClue.clue}
              </li>
            ),
          )}
        </ul>
      )}
    </section>
  );
}