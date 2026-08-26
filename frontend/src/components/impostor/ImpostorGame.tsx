import type { ImpostorMode } from "../../api/api";
import type { Player, PlayerPresenceStatus } from "../../types/api";

import ClueHistory from "./ClueHistory";
import CluePhase from "./CluePhase";
import DiscussionPhase from "./DiscussionPhase";
import RoleCard from "./RoleCard";
import VotingPhase from "./VotingPhase";
import GamePlayers from "./GamePlayers";

type GamePhase = "clues" | "discussion" | "voting" | "finished";

interface Clue {
  player: {
    id: number;
    nickname: string;
  };

  clue: string;
}

interface ImpostorGameProps {
  mode: ImpostorMode;
  connected: boolean;

  clueCycle: number;

  role: "player" | "impostor" | null;

  word: string | null;
  hint: string | null;

  clues: Clue[];

  phase: GamePhase;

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

  discussionSeconds: number;

  votingRequests: number;
  votingRequired: number;

  hasRequestedVoting: boolean;
  requestingVoting: boolean;

  onRequestVoting: () => void;

  players: Player[];

  playerPresence: Record<number, PlayerPresenceStatus>;

  votesSubmitted: number;
  hasVoted: boolean;
  submittingVote: boolean;

  onVote: (targetPlayerId: number) => void;
}

export default function ImpostorGame({
  mode,
  connected,
  clueCycle,

  role,
  word,
  hint,

  clues,

  phase,

  currentPlayer,
  playerId,

  turnPosition,
  totalPlayers,

  clue,
  submittingTurn,

  onClueChange,
  onSubmitTurn,

  discussionSeconds,

  votingRequests,
  votingRequired,

  hasRequestedVoting,
  requestingVoting,

  onRequestVoting,

  players,

  playerPresence,

  votesSubmitted,
  hasVoted,
  submittingVote,

  onVote,
}: ImpostorGameProps) {
  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-100 sm:py-10">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <header
          className="
            flex
            flex-col
            gap-4
            rounded-2xl
            border border-zinc-800
            bg-zinc-900/70
            p-5
            sm:flex-row
            sm:items-center
            sm:justify-between
          "
        >
          <div>
            <p
              className="
                text-sm
                font-semibold
                uppercase
                tracking-[0.25em]
                text-violet-400
              "
            >
              Games Platform
            </p>

            <h1 className="mt-2 text-3xl font-black">Impostor</h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <span
              className="
                rounded-full
                border border-zinc-800
                bg-zinc-950/70
                px-3 py-2
                text-sm
                font-medium
                text-zinc-300
              "
            >
              {mode === "online" ? "Online" : "Offline"}
            </span>

            <span
              className="
                rounded-full
                border border-zinc-800
                bg-zinc-950/70
                px-3 py-2
                text-sm
                font-medium
                text-zinc-300
              "
            >
              Seria {clueCycle}
            </span>

            <span
              className={`
                inline-flex
                items-center
                gap-2
                rounded-full
                border
                px-3 py-2
                text-sm
                font-medium
                ${
                  connected
                    ? "border-emerald-900/60 bg-emerald-950/50 text-emerald-300"
                    : "border-red-900/60 bg-red-950/50 text-red-300"
                }
              `}
            >
              <span
                className={`
                  h-2
                  w-2
                  rounded-full
                  ${connected ? "bg-emerald-400" : "bg-red-400"}
                `}
              />

              {connected ? "Połączono" : "Rozłączono"}
            </span>
          </div>
        </header>

        <GamePlayers
          players={players}
          playerId={playerId}
          playerPresence={playerPresence}
        />

        <RoleCard role={role} word={word} hint={hint} />

        {mode === "online" && <ClueHistory clues={clues} />}

        {phase === "clues" && (
          <CluePhase
            mode={mode}
            currentPlayer={currentPlayer}
            playerId={playerId}
            turnPosition={turnPosition}
            totalPlayers={totalPlayers}
            clue={clue}
            submittingTurn={submittingTurn}
            onClueChange={onClueChange}
            onSubmitTurn={onSubmitTurn}
          />
        )}

        {phase === "discussion" && (
          <DiscussionPhase
            discussionSeconds={discussionSeconds}
            votingRequests={votingRequests}
            votingRequired={votingRequired}
            hasRequestedVoting={hasRequestedVoting}
            requestingVoting={requestingVoting}
            onRequestVoting={onRequestVoting}
          />
        )}

        {phase === "voting" && (
          <VotingPhase
            players={players}
            playerId={playerId}
            votesSubmitted={votesSubmitted}
            hasVoted={hasVoted}
            submittingVote={submittingVote}
            onVote={onVote}
          />
        )}
      </div>
    </main>
  );
}
