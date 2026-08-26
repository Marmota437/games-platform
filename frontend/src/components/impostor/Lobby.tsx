import type { ImpostorMode } from "../../api/api";

import type { Room } from "../../types/api";

interface LobbyProps {
  room: Room;
  playerId: number;

  connected: boolean;

  isHost: boolean;

  mode: ImpostorMode;

  starting: boolean;

  onModeChange: (mode: ImpostorMode) => void;

  onStartGame: () => void;
}

export default function Lobby({
  room,
  playerId,
  connected,
  isHost,
  mode,
  starting,
  onModeChange,
  onStartGame,
}: LobbyProps) {
  return (
    <main>
      <h1>Pokój {room.code}</h1>

      <p>WebSocket: {connected ? "połączono" : "rozłączono"}</p>

      <section>
        <h2>Gracze</h2>

        <ul>
          {room.players.map((player) => (
            <li key={player.id}>
              {player.is_host ? "👑 " : ""}

              {player.nickname}

              {player.id === playerId && " (Ty)"}
            </li>
          ))}
        </ul>
      </section>

      <hr />

      <p>
        Kod pokoju: <strong>{room.code}</strong>
      </p>

      {isHost && (
        <section>
          <h2>Tryb gry</h2>

          <label>
            <input
              type="radio"
              name="mode"
              value="offline"
              checked={mode === "offline"}
              onChange={() => onModeChange("offline")}
            />
            Offline
          </label>

          <br />

          <label>
            <input
              type="radio"
              name="mode"
              value="online"
              checked={mode === "online"}
              onChange={() => onModeChange("online")}
            />
            Online
          </label>

          <br />
          <br />

          <button onClick={onStartGame} disabled={starting}>
            {starting ? "Uruchamianie..." : "Rozpocznij grę"}
          </button>
        </section>
      )}
    </main>
  );
}
