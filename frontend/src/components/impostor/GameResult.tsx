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
    <main className="min-h-screen bg-zinc-950 px-4 py-10 text-zinc-100">
      <div className="mx-auto w-full max-w-3xl">
        <section
          className={`
            rounded-3xl
            border
            p-6
            text-center
            sm:p-10
            ${
              playersWon
                ? "border-emerald-900/50 bg-emerald-950/25"
                : "border-red-900/50 bg-red-950/25"
            }
          `}
        >
          <p
            className={`
              text-sm
              font-semibold
              uppercase
              tracking-[0.3em]
              ${playersWon ? "text-emerald-400" : "text-red-400"}
            `}
          >
            Koniec rundy
          </p>

          <h1 className="mt-4 text-4xl font-black sm:text-5xl">
            {playersWon ? "Gracze wygrywają!" : "Impostor wygrywa!"}
          </h1>

          <p className="mt-4 text-zinc-400">
            {playersWon
              ? "Impostor został poprawnie wskazany."
              : "Gracze wskazali niewłaściwą osobę."}
          </p>
        </section>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <section
            className="
              rounded-2xl
              border border-zinc-800
              bg-zinc-900/70
              p-6
              text-center
            "
          >
            <p className="text-sm uppercase tracking-[0.2em] text-zinc-500">
              Wybrany gracz
            </p>

            <h2 className="mt-3 text-2xl font-bold">
              {gameResult.votedPlayer.nickname}
            </h2>
          </section>

          <section
            className="
              rounded-2xl
              border border-red-900/40
              bg-red-950/20
              p-6
              text-center
            "
          >
            <p className="text-sm uppercase tracking-[0.2em] text-red-400">
              Impostor
            </p>

            <h2 className="mt-3 text-2xl font-bold">
              {gameResult.impostor.nickname}
            </h2>
          </section>
        </div>

        <section
          className="
            mt-6
            rounded-2xl
            border border-zinc-800
            bg-zinc-900/70
            p-6
          "
        >
          <h2 className="text-xl font-bold">Wyniki głosowania</h2>

          <div className="mt-5 space-y-3">
            {gameResult.votes.map((vote) => (
              <div
                key={vote.player.id}
                className="
                    flex
                    items-center
                    justify-between
                    rounded-xl
                    border border-zinc-800
                    bg-zinc-950/50
                    px-4 py-3
                  "
              >
                <span className="font-medium">{vote.player.nickname}</span>

                <span
                  className="
                      rounded-full
                      bg-zinc-800
                      px-3 py-1
                      text-sm
                      font-bold
                    "
                >
                  {vote.votes}
                </span>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-6">
          {isHost ? (
            <button
              onClick={onPlayAgain}
              disabled={startingAgain}
              className="
                w-full
                rounded-xl
                bg-violet-600
                px-4 py-4
                text-lg
                font-bold
                transition
                hover:bg-violet-500
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {startingAgain ? "Uruchamianie..." : "Zagraj ponownie"}
            </button>
          ) : (
            <div
              className="
                rounded-xl
                border border-zinc-800
                bg-zinc-900/70
                p-4
                text-center
                text-sm
                text-zinc-400
              "
            >
              Czekamy, aż host rozpocznie kolejną grę...
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
