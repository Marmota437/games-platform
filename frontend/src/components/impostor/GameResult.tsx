interface GameResultData {
  result: "players_win" | "impostor_wins";

  impostorCaught: boolean;

  votedPlayer: {
    id: number;
    nickname: string;
  };

  impostor: {
    id: number;
    nickname: string;
  };

  votes: {
    player: {
      id: number;
      nickname: string;
    };
    votes: number;
  }[];
}

interface GameResultProps {
  gameResult: GameResultData;

  isHost: boolean;

  startingAgain: boolean;

  onPlayAgain: () => void;
}

export default function GameResult({
  gameResult,
  isHost,
  startingAgain,
  onPlayAgain,
}: GameResultProps) {
  const playersWon = gameResult.result === "players_win";

  return (
    <main>
      <h1>Impostor</h1>

      <hr />

      {playersWon ? (
        <section>
          <h1>Gracze wygrywają!</h1>

          <h2>Impostor został złapany.</h2>
        </section>
      ) : (
        <section>
          <h1>Impostor wygrywa!</h1>

          <h2>Wybraliście złą osobę.</h2>
        </section>
      )}

      <hr />

      <section>
        <p>Wybrany gracz:</p>

        <h2>{gameResult.votedPlayer.nickname}</h2>
      </section>

      <section>
        <p>Impostorem był:</p>

        <h1>{gameResult.impostor.nickname}</h1>
      </section>

      <hr />

      <section>
        <h2>Wyniki głosowania</h2>

        <ul>
          {gameResult.votes.map((vote) => (
            <li key={vote.player.id}>
              {vote.player.nickname}
              {": "}

              <strong>{vote.votes}</strong>
            </li>
          ))}
        </ul>
      </section>

      <hr />

      {isHost ? (
        <button onClick={onPlayAgain} disabled={startingAgain}>
          {startingAgain ? "Uruchamianie..." : "Zagraj ponownie"}
        </button>
      ) : (
        <p>Czekamy, aż host rozpocznie kolejną grę...</p>
      )}
    </main>
  );
}
