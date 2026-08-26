export interface Game {
  id: number;
  name: string;
  slug: string;
  min_players: number;
  max_players: number;
}

export interface Player {
  id: number;
  nickname: string;
  is_host: boolean;
  joined_at: string;
}

export interface Room {
  id: number;
  code: string;
  game_id: number;
  status: string;
  created_at: string;
  players: Player[];
}

export interface RoomSession {
  room: Room;
  player_id: number;
  session_token: string;
}

export interface PlayerJoinedMessage {
  type: "player_joined";
  player: Player;
}

export interface PlayerLeftMessage {
  type: "player_left";
  player: Player;
}

export interface HostChangedMessage {
  type: "host_changed";
  player: Player;
}

export interface RoomStateMessage {
  type: "room_state";
  room: Room;
}

export type RoomWebSocketMessage =
  | PlayerJoinedMessage
  | PlayerLeftMessage
  | HostChangedMessage
  | RoomStateMessage
  | GameStartedMessage
  | PlayerRoleMessage
  | ImpostorRoleMessage
  | TurnStartedMessage
  | ClueSubmittedMessage
  | DiscussionStartedMessage
  | VotingRequestMessage
  | VotingStartedMessage
  | VoteSubmittedMessage
  | NewClueCycleMessage
  | GameFinishedMessage
  | GameStateMessage
  | PlayerPresenceMessage
  | PresenceStateMessage
  | PlayerRemovedMessage
  | GameAbortedMessage;

export interface GameStartedMessage {
  type: "game_started";
  mode: "online" | "offline";
  round_id?: number;
  is_rematch?: boolean;
}

export interface PlayerRoleMessage {
  type: "role";
  role: "player";
  word: string;
}

export interface ImpostorRoleMessage {
  type: "role";
  role: "impostor";
  hint: string;
}

export interface TurnStartedMessage {
  type: "turn_started";
  player: {
    id: number;
    nickname: string;
  };
  position: number;
  total_players: number;
}

export interface ClueSubmittedMessage {
  type: "clue_submitted";
  player: {
    id: number;
    nickname: string;
  };
  clue: string;
}

export interface DiscussionStartedMessage {
  type: "discussion_started";
  duration: number;
  required: number;
}

export interface VotingRequestMessage {
  type: "voting_request";
  player: {
    id: number;
    nickname: string;
  };
  current: number;
  required: number;
}

export interface VotingStartedMessage {
  type: "voting_started";
}

export interface NewClueCycleMessage {
  type: "new_clue_cycle";
  cycle: number;
  player: {
    id: number;
    nickname: string;
  };
  position: number;
  total_players: number;
}

export interface VoteSubmittedMessage {
  type: "vote_submitted";
  player: {
    id: number;
    nickname: string;
  };
  current: number;
  total: number;
}

export interface GameFinishedMessage {
  type: "game_finished";

  result: "players_win" | "impostor_wins";

  impostor_caught: boolean;

  voted_player: {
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
export interface GameStateMessage {
  type: "game_state";

  phase: "clues" | "discussion" | "voting" | "finished";

  mode: "online" | "offline";

  clue_cycle: number;

  current_player?: {
    id: number;
    nickname: string;
  };

  position?: number;
  total_players?: number;

  clues?: {
    player: {
      id: number;
      nickname: string;
    };
    clue: string;
    cycle: number;
  }[];

  discussion_seconds?: number;

  voting_requests?: number;
  voting_required?: number;
  has_requested_voting?: boolean;

  votes_submitted?: number;
  has_voted?: boolean;

  result?: "players_win" | "impostor_wins";

  impostor_caught?: boolean;

  voted_player?: {
    id: number;
    nickname: string;
  };

  impostor?: {
    id: number;
    nickname: string;
  };

  votes?: {
    player: {
      id: number;
      nickname: string;
    };
    votes: number;
  }[];
}
export type PlayerPresenceStatus =
  | "connected"
  | "reconnecting"
  | "disconnected";

export interface PlayerPresenceMessage {
  type: "player_presence";

  player_id: number;

  status: PlayerPresenceStatus;

  grace_seconds?: number;
}

export interface PresenceStateMessage {
  type: "presence_state";

  connected_player_ids: number[];
}

export interface PlayerRemovedMessage {
  type: "player_removed";

  player: {
    id: number;
    nickname: string;
  };
}

export interface GameAbortedMessage {
  type: "game_aborted";

  reason:
    | "player_disconnected"
    | "impostor_disconnected";
}
