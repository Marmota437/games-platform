import type { Game, Room, RoomSession } from "../types/api";

const API_URL =
  import.meta.env.VITE_API_URL ?? "/api";

export async function getGames(): Promise<Game[]> {
  const response = await fetch(`${API_URL}/games/`);

  if (!response.ok) {
    throw new Error("Failed to load games");
  }

  return response.json();
}

export async function createRoom(
  gameId: number,
  hostName: string,
): Promise<RoomSession> {
  const response = await fetch(`${API_URL}/rooms/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      game_id: gameId,
      host_name: hostName,
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to create room");
  }

  return response.json();
}

export async function joinRoom(
  code: string,
  nickname: string,
): Promise<RoomSession> {
  const response = await fetch(`${API_URL}/rooms/${code}/join`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      nickname,
    }),
  });

  if (!response.ok) {
    const data = await response.json();

    throw new Error(data.detail ?? "Nie udało się dołączyć do pokoju.");
  }

  return response.json();
}

export async function getRoom(code: string): Promise<Room> {
  const response = await fetch(`${API_URL}/rooms/${code}`);

  if (!response.ok) {
    throw new Error("Failed to load room");
  }

  return response.json();
}

export type ImpostorMode = "offline" | "online";

export async function startGame(
  code: string,
  token: string,
  mode: ImpostorMode,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/rooms/${code}/start?token=${encodeURIComponent(token)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mode,
      }),
    },
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(data.detail ?? "Failed to start game");
  }
}

export async function submitTurn(
  code: string,
  token: string,
  clue?: string,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/rooms/${code}/turn?token=${encodeURIComponent(token)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        clue,
      }),
    },
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(data.detail ?? "Failed to submit turn");
  }
}

export async function requestVoting(
  code: string,
  token: string,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/rooms/${code}/voting/request?token=${encodeURIComponent(token)}`,
    {
      method: "POST",
    },
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(data.detail ?? "Failed to request voting");
  }
}

export async function submitVote(
  code: string,
  token: string,
  targetPlayerId: number,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/rooms/${code}/vote?token=${encodeURIComponent(token)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        target_player_id: targetPlayerId,
      }),
    },
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(data.detail ?? "Failed to submit vote");
  }
}

export async function playAgain(
  code: string,
  token: string,
  mode: ImpostorMode,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/rooms/${code}/play-again?token=${encodeURIComponent(token)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mode,
      }),
    },
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(data.detail ?? "Failed to start another round");
  }
}
