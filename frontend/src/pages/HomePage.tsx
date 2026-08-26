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

  const [loading, setLoading] = useState(false);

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
      setLoading(true);

      const session = await createRoom(impostor.id, nickname.trim());

      sessionStorage.setItem("player_token", session.session_token);

      sessionStorage.setItem("player_id", session.player_id.toString());

      navigate(`/room/${session.room.code}`);
    } catch {
      setError("Nie udało się utworzyć pokoju.");
    } finally {
      setLoading(false);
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
      setLoading(true);

      const session = await joinRoom(
        roomCode.trim().toUpperCase(),

        nickname.trim(),
      );

      sessionStorage.setItem("player_token", session.session_token);

      sessionStorage.setItem("player_id", session.player_id.toString());

      navigate(`/room/${session.room.code}`);
    } catch {
      setError("Nie udało się dołączyć do pokoju.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-12 text-zinc-100">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10">

        <header className="text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-violet-400">
            Party Games
          </p>

          <h1 className="text-5xl font-black tracking-tight sm:text-6xl">
            Games Platform
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-zinc-400">
            Stwórz pokój, zaproś znajomych i rozpocznij grę.
          </p>
        </header>

        <section className="mx-auto w-full max-w-md">
          <label className="mb-2 block text-sm font-medium text-zinc-300">
            Twój nick
          </label>

          <input
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            placeholder="CoolNickname"
            maxLength={30}
            className="
              w-full rounded-xl
              border border-zinc-800
              bg-zinc-900
              px-4 py-3
              outline-none
              transition
              placeholder:text-zinc-600
              focus:border-violet-500
              focus:ring-2
              focus:ring-violet-500/20
            "
          />
        </section>

        <div className="grid gap-6 md:grid-cols-2">

          <section
            className="
              rounded-2xl
              border border-zinc-800
              bg-zinc-900/70
              p-6
              shadow-xl
            "
          >
            <div className="mb-6">
              <span
                className="
                  inline-flex
                  rounded-full
                  bg-violet-500/10
                  px-3 py-1
                  text-sm
                  font-medium
                  text-violet-300
                "
              >
                Impostor
              </span>

              <h2 className="mt-4 text-2xl font-bold">Utwórz pokój</h2>

              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Zostań hostem, wybierz tryb gry i udostępnij kod znajomym.
              </p>
            </div>

            <button
              onClick={handleCreateRoom}
              disabled={loading}
              className="
                w-full
                rounded-xl
                bg-violet-600
                px-4 py-3
                font-semibold
                transition
                hover:bg-violet-500
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {loading ? "Ładowanie..." : "Graj w Impostora"}
            </button>
          </section>

          <section
            className="
              rounded-2xl
              border border-zinc-800
              bg-zinc-900/70
              p-6
              shadow-xl
            "
          >
            <div className="mb-6">
              <span
                className="
                  inline-flex
                  rounded-full
                  bg-zinc-800
                  px-3 py-1
                  text-sm
                  font-medium
                  text-zinc-300
                "
              >
                Masz kod?
              </span>

              <h2 className="mt-4 text-2xl font-bold">Dołącz do pokoju</h2>

              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Wpisz kod otrzymany od hosta i dołącz do trwającego lobby.
              </p>
            </div>

            <input
              value={roomCode}
              onChange={(event) =>
                setRoomCode(event.target.value.toUpperCase())
              }
              placeholder="ABC123"
              maxLength={6}
              className="
                mb-3
                w-full
                rounded-xl
                border border-zinc-800
                bg-zinc-950
                px-4 py-3
                text-center
                text-lg
                font-bold
                uppercase
                tracking-[0.25em]
                outline-none
                transition
                placeholder:text-zinc-700
                focus:border-violet-500
                focus:ring-2
                focus:ring-violet-500/20
              "
            />

            <button
              onClick={handleJoinRoom}
              disabled={loading}
              className="
                w-full
                rounded-xl
                border border-zinc-700
                bg-zinc-800
                px-4 py-3
                font-semibold
                transition
                hover:bg-zinc-700
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {loading ? "Ładowanie..." : "Dołącz"}
            </button>
          </section>
        </div>

        {error && (
          <div
            className="
              mx-auto
              w-full
              max-w-md
              rounded-xl
              border border-red-900/50
              bg-red-950/40
              px-4 py-3
              text-center
              text-sm
              text-red-300
            "
          >
            {error}
          </div>
        )}
      </div>
    </main>
  );
}
