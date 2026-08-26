import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { createRoom, getGames, joinRoom } from "../api/api";

import type { Game } from "../types/api";

export default function HomePage() {
  const navigate = useNavigate();

  const [games, setGames] = useState<Game[]>([]);

  const [nickname, setNickname] = useState("");
  const [roomCode, setRoomCode] = useState("");

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadGames() {
      try {
        const data = await getGames();

        setGames(data);
      } catch {
        setError("Nie udało się pobrać listy gier.");
      }
    }

    loadGames();
  }, []);

  async function handleCreateRoom() {
    setError(null);

    if (!nickname.trim()) {
      setError("Podaj nick.");
      return;
    }

    const impostor = games.find((game) => game.slug === "impostor");

    if (!impostor) {
      setError("Gra Impostor nie istnieje.");
      return;
    }

    try {
      const session = await createRoom(impostor.id, nickname.trim());

      sessionStorage.setItem("player_token", session.session_token);

      sessionStorage.setItem("player_id", session.player_id.toString());

      navigate(`/room/${session.room.code}`);
    } catch {
      setError("Nie udało się utworzyć pokoju.");
    }
  }

  async function handleJoinRoom() {
    setError(null);

    if (!nickname.trim()) {
      setError("Podaj nick.");
      return;
    }

    if (!roomCode.trim()) {
      setError("Podaj kod pokoju.");
      return;
    }

    try {
      const session = await joinRoom(
        roomCode.trim().toUpperCase(),
        nickname.trim(),
      );

      sessionStorage.setItem("player_token", session.session_token);

      sessionStorage.setItem("player_id", session.player_id.toString());

      navigate(`/room/${session.room.code}`);
    } catch {
      setError("Nie udało się dołączyć do pokoju.");
    }
  }

  return (
    <main>
      <h1>Games Platform</h1>

      <p>Multiplayer party games</p>

      <div>
        <label>Nick</label>

        <input
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
          placeholder="Kornel"
        />
      </div>

      <hr />

      <section>
        <h2>Utwórz pokój</h2>

        <button onClick={handleCreateRoom}>Graj w Impostora</button>
      </section>

      <hr />

      <section>
        <h2>Dołącz do pokoju</h2>

        <input
          value={roomCode}
          onChange={(event) => setRoomCode(event.target.value.toUpperCase())}
          placeholder="ABC123"
          maxLength={6}
        />

        <button onClick={handleJoinRoom}>Dołącz</button>
      </section>

      {error && <p>{error}</p>}
    </main>
  );
}
