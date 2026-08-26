import type { ImpostorMode } from "../../api/api";

import type { Player } from "../../types/api";

import ClueHistory from "./ClueHistory";
import CluePhase from "./CluePhase";
import DiscussionPhase from "./DiscussionPhase";
import RoleCard from "./RoleCard";
import VotingPhase from "./VotingPhase";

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

  votesSubmitted,
  hasVoted,
  submittingVote,

  onVote,
}: ImpostorGameProps) {
  return (
    <main>
      <h1>Impostor</h1>

      <p>
        Tryb: <strong>{mode === "online" ? "Online" : "Offline"}</strong>
      </p>

      <p>WebSocket: {connected ? "połączono" : "rozłączono"}</p>

      <p>
        Seria podpowiedzi: <strong>{clueCycle}</strong>
      </p>

      <hr />

      <RoleCard role={role} word={word} hint={hint} />

      <hr />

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
    </main>
  );
}
