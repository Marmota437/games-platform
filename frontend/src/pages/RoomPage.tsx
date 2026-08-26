import { useEffect, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import {
  getRoom,
  joinRoom,
  playAgain,
  requestVoting,
  startGame,
  submitTurn,
  submitVote,
} from "../api/api";

import type { ImpostorMode } from "../api/api";

import type {
  Room,
  RoomWebSocketMessage,
  PlayerPresenceStatus,
} from "../types/api";

import GameResult from "../components/impostor/GameResult";
import ImpostorGame from "../components/impostor/ImpostorGame";
import Lobby from "../components/impostor/Lobby";

const WS_PROTOCOL =
  window.location.protocol === "https:"
    ? "wss"
    : "ws";

const WS_URL =
  `${WS_PROTOCOL}://${window.location.host}/api`;

export default function RoomPage() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [room, setRoom] = useState<Room | null>(null);

  const [error, setError] = useState<string | null>(null);

  const [actionError, setActionError] = useState<string | null>(null);

  const [connected, setConnected] = useState(false);

  const [mode, setMode] = useState<ImpostorMode>("offline");

  const [gameStarted, setGameStarted] = useState(false);

  const [role, setRole] = useState<"player" | "impostor" | null>(null);

  const [word, setWord] = useState<string | null>(null);

  const [hint, setHint] = useState<string | null>(null);

  const [currentPlayer, setCurrentPlayer] = useState<{
    id: number;
    nickname: string;
  } | null>(null);

  const [turnPosition, setTurnPosition] = useState<number | null>(null);

  const [totalPlayers, setTotalPlayers] = useState<number | null>(null);

  const [starting, setStarting] = useState(false);

  const [clue, setClue] = useState("");

  const [submittingTurn, setSubmittingTurn] = useState(false);

  const [clues, setClues] = useState<
    {
      player: {
        id: number;
        nickname: string;
      };
      clue: string;
    }[]
  >([]);

  const [phase, setPhase] = useState<
    "clues" | "discussion" | "voting" | "finished"
  >("clues");

  const [clueCycle, setClueCycle] = useState(1);

  const [discussionSeconds, setDiscussionSeconds] = useState(0);

  const [votingRequests, setVotingRequests] = useState(0);

  const [votingRequired, setVotingRequired] = useState(0);

  const [hasRequestedVoting, setHasRequestedVoting] = useState(false);

  const [requestingVoting, setRequestingVoting] = useState(false);

  const [hasVoted, setHasVoted] = useState(false);

  const [submittingVote, setSubmittingVote] = useState(false);

  const [votesSubmitted, setVotesSubmitted] = useState(0);

  const [gameResult, setGameResult] = useState<{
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
  } | null>(null);

  const [startingAgain, setStartingAgain] = useState(false);

  const [playerPresence, setPlayerPresence] = useState<
    Record<number, PlayerPresenceStatus>
  >({});

  const [token, setToken] = useState<string | null>(() =>
    sessionStorage.getItem("player_token"),
  );

  const [playerId, setPlayerId] = useState<number>(() => {
    const storedPlayerId = sessionStorage.getItem("player_id");

    return storedPlayerId ? Number(storedPlayerId) : 0;
  });

  const [joinNickname, setJoinNickname] = useState("");

  const [joiningByLink, setJoiningByLink] = useState(false);

  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) {
      return;
    }

    async function loadRoom() {
      try {
        const data = await getRoom(code!);

        setRoom(data);
      } catch {
        setError("Nie udało się pobrać pokoju.");
      }
    }

    loadRoom();
  }, [code]);

  useEffect(() => {
    if (!code || !token) {
      return;
    }

    let active = true;

    const socket = new WebSocket(
      `${WS_URL}/rooms/${code}/ws?token=${encodeURIComponent(token)}`,
    );

    socket.onopen = () => {
      if (!active) {
        return;
      }

      console.log("WebSocket connected");

      setConnected(true);
      setError(null);
    };

    socket.onmessage = (event) => {
      if (!active) {
        return;
      }

      const message = JSON.parse(event.data) as RoomWebSocketMessage;

      console.log("WS:", message);

      if (message.type === "room_state") {
        setRoom(message.room);
        return;
      }

      if (message.type === "game_state") {
        setGameStarted(true);

        setMode(message.mode);

        setPhase(message.phase);

        setClueCycle(message.clue_cycle);

        if (message.clues) {
          setClues(
            message.clues.map((clue) => ({
              player: clue.player,
              clue: clue.clue,
            })),
          );
        } else {
          setClues([]);
        }

        if (message.current_player) {
          setCurrentPlayer(message.current_player);
        } else {
          setCurrentPlayer(null);
        }

        setTurnPosition(message.position ?? null);

        setTotalPlayers(message.total_players ?? null);

        setDiscussionSeconds(message.discussion_seconds ?? 0);

        setVotingRequests(message.voting_requests ?? 0);

        setVotingRequired(message.voting_required ?? 0);

        setHasRequestedVoting(message.has_requested_voting ?? false);

        setVotesSubmitted(message.votes_submitted ?? 0);

        setHasVoted(message.has_voted ?? false);

        if (
          message.phase === "finished" &&
          message.result &&
          message.voted_player &&
          message.impostor &&
          message.votes
        ) {
          setGameResult({
            result: message.result,

            impostorCaught: message.impostor_caught ?? false,

            votedPlayer: message.voted_player,

            impostor: message.impostor,

            votes: message.votes,
          });
        } else {
          setGameResult(null);
        }

        return;
      }

      if (message.type === "player_joined") {
        setRoom((currentRoom) => {
          if (!currentRoom) {
            return currentRoom;
          }

          const alreadyExists = currentRoom.players.some(
            (player) => player.id === message.player.id,
          );

          if (alreadyExists) {
            return currentRoom;
          }

          return {
            ...currentRoom,
            players: [...currentRoom.players, message.player],
          };
        });

        setPlayerPresence((current) => ({
          ...current,
          [message.player.id]: "connected",
        }));

        return;
      }

      if (message.type === "player_left") {
        setRoom((currentRoom) => {
          if (!currentRoom) {
            return currentRoom;
          }

          return {
            ...currentRoom,
            players: currentRoom.players.filter(
              (player) => player.id !== message.player.id,
            ),
          };
        });

        setPlayerPresence((current) => ({
          ...current,
          [message.player.id]: "disconnected",
        }));

        return;
      }

      if (message.type === "host_changed") {
        setRoom((currentRoom) => {
          if (!currentRoom) {
            return currentRoom;
          }

          return {
            ...currentRoom,
            players: currentRoom.players.map((player) => ({
              ...player,
              is_host: player.id === message.player.id,
            })),
          };
        });

        return;
      }

      if (message.type === "game_started") {
        setGameStarted(true);
        setMode(message.mode);

        setPhase("clues");
        setClueCycle(1);

        setGameResult(null);

        setRole(null);
        setWord(null);
        setHint(null);

        setCurrentPlayer(null);
        setTurnPosition(null);
        setTotalPlayers(null);

        setClues([]);

        setClue("");

        setVotingRequests(0);
        setVotingRequired(0);
        setHasRequestedVoting(false);

        setHasVoted(false);
        setVotesSubmitted(0);

        setDiscussionSeconds(0);

        return;
      }

      if (message.type === "role") {
        setRole(message.role);

        if (message.role === "player") {
          setWord(message.word);
          setHint(null);
        }

        if (message.role === "impostor") {
          setHint(message.hint);
          setWord(null);
        }

        return;
      }

      if (message.type === "turn_started") {
        setCurrentPlayer(message.player);

        setTurnPosition(message.position);

        setTotalPlayers(message.total_players);

        return;
      }

      if (message.type === "discussion_started") {
        setPhase("discussion");

        setDiscussionSeconds(message.duration);

        setVotingRequests(0);

        setVotingRequired(message.required);

        setHasRequestedVoting(false);

        return;
      }

      if (message.type === "voting_request") {
        setVotingRequests(message.current);

        setVotingRequired(message.required);

        if (message.player.id === playerId) {
          setHasRequestedVoting(true);
        }

        return;
      }

      if (message.type === "voting_started") {
        setPhase("voting");

        setDiscussionSeconds(0);

        setHasVoted(false);
        setVotesSubmitted(0);
        setSubmittingVote(false);

        return;
      }

      if (message.type === "new_clue_cycle") {
        setPhase("clues");

        setClueCycle(message.cycle);

        setCurrentPlayer(message.player);

        setTurnPosition(message.position);

        setTotalPlayers(message.total_players);

        setVotingRequests(0);
        setVotingRequired(0);
        setHasRequestedVoting(false);
        setDiscussionSeconds(0);
        setHasVoted(false);
        setVotesSubmitted(0);
        setSubmittingVote(false);
        return;
      }

      if (message.type === "clue_submitted") {
        setClues((currentClues) => [
          ...currentClues,
          {
            player: message.player,
            clue: message.clue,
          },
        ]);

        return;
      }

      if (message.type === "vote_submitted") {
        setVotesSubmitted(message.current);

        return;
      }

      if (message.type === "game_finished") {
        setGameResult({
          result: message.result,

          impostorCaught: message.impostor_caught,

          votedPlayer: message.voted_player,

          impostor: message.impostor,

          votes: message.votes,
        });

        return;
      }

      if (message.type === "presence_state") {
        const presence: Record<number, PlayerPresenceStatus> = {};

        for (const playerId of message.connected_player_ids) {
          presence[playerId] = "connected";
        }

        setPlayerPresence(presence);

        return;
      }

      if (message.type === "player_presence") {
        setPlayerPresence((current) => ({
          ...current,

          [message.player_id]: message.status,
        }));

        return;
      }

      if (message.type === "player_removed") {
        setRoom((currentRoom) => {
          if (!currentRoom) {
            return currentRoom;
          }

          return {
            ...currentRoom,

            players: currentRoom.players.filter(
              (player) => player.id !== message.player.id,
            ),
          };
        });

        setPlayerPresence((current) => {
          const next = {
            ...current,
          };

          delete next[message.player.id];

          return next;
        });

        return;
      }

      if (message.type === "game_aborted") {
        setGameStarted(false);
        setGameResult(null);

        setPhase("clues");
        setClueCycle(1);

        setRole(null);
        setWord(null);
        setHint(null);

        setCurrentPlayer(null);
        setTurnPosition(null);
        setTotalPlayers(null);

        setClues([]);
        setClue("");

        setVotingRequests(0);
        setVotingRequired(0);
        setHasRequestedVoting(false);

        setVotesSubmitted(0);
        setHasVoted(false);

        setDiscussionSeconds(0);

        setRoom((currentRoom) => {
          if (!currentRoom) {
            return currentRoom;
          }

          return {
            ...currentRoom,
            status: "waiting",
          };
        });

        return;
      }
    };

    socket.onclose = (event) => {
      if (!active) {
        return;
      }

      console.log("WebSocket closed:", event.code, event.reason);

      setConnected(false);
    };

    socket.onerror = (event) => {
      if (!active) {
        return;
      }

      console.error("WebSocket error:", event);

      setConnected(false);
    };

    return () => {
      active = false;

      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close();
      }
    };
  }, [code, token, playerId]);

  useEffect(() => {
    if (phase !== "discussion" || discussionSeconds <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setDiscussionSeconds((seconds) => Math.max(seconds - 1, 0));
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [phase, discussionSeconds]);

  async function handleStartGame() {
    if (!code || !token) {
      return;
    }

    try {
      setStarting(true);
      setActionError(null);

      await startGame(code, token, mode);
    } catch (error) {
      if (error instanceof Error) {
        setActionError(error.message);
      } else {
        setActionError("Nie udało się rozpocząć gry.");
      }
    } finally {
      setStarting(false);
    }
  }

  async function handleSubmitTurn() {
    if (!code || !token) {
      return;
    }

    if (currentPlayer?.id !== playerId) {
      return;
    }

    if (mode === "online" && !clue.trim()) {
      setError("Wpisz podpowiedź.");

      return;
    }

    try {
      setSubmittingTurn(true);
      setError(null);

      await submitTurn(
        code,
        token,
        mode === "online" ? clue.trim() : undefined,
      );

      setClue("");
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError("Nie udało się zakończyć tury.");
      }
    } finally {
      setSubmittingTurn(false);
    }
  }

  async function handleRequestVoting() {
    if (!code || !token || phase !== "discussion") {
      return;
    }

    try {
      setRequestingVoting(true);
      setError(null);

      await requestVoting(code, token);

      setHasRequestedVoting(true);
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError("Nie udało się zgłosić głosowania.");
      }
    } finally {
      setRequestingVoting(false);
    }
  }

  async function handleVote(targetPlayerId: number) {
    if (!code || !token || phase !== "voting") {
      return;
    }

    try {
      setSubmittingVote(true);
      setError(null);

      await submitVote(code, token, targetPlayerId);

      setHasVoted(true);
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError("Nie udało się oddać głosu.");
      }
    } finally {
      setSubmittingVote(false);
    }
  }

  async function handlePlayAgain() {
    if (!code || !token || !gameResult) {
      return;
    }

    try {
      setStartingAgain(true);
      setError(null);

      await playAgain(code, token, mode);
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError("Nie udało się rozpocząć kolejnej gry.");
      }
    } finally {
      setStartingAgain(false);
    }
  }

  async function handleJoinByLink() {
    if (!code) {
      return;
    }

    if (!joinNickname.trim()) {
      setJoinError("Podaj nick.");
      return;
    }

    try {
      setJoiningByLink(true);
      setJoinError(null);

      const session = await joinRoom(code.toUpperCase(), joinNickname.trim());

      sessionStorage.setItem("player_token", session.session_token);

      sessionStorage.setItem("player_id", session.player_id.toString());

      setToken(session.session_token);

      setPlayerId(session.player_id);

      setRoom(session.room);
    } catch (error) {
      if (error instanceof Error) {
        setJoinError(error.message);
      } else {
        setJoinError("Nie udało się dołączyć do pokoju.");
      }
    } finally {
      setJoiningByLink(false);
    }
  }

  if (!token) {
    return (
      <main className="min-h-screen bg-zinc-950 px-4 py-12 text-zinc-100">
        <div className="mx-auto w-full max-w-md">
          <div
            className="
            rounded-2xl
            border border-zinc-800
            bg-zinc-900/70
            p-6
          "
          >
            <p
              className="
              text-sm
              font-semibold
              uppercase
              tracking-[0.25em]
              text-violet-400
            "
            >
              Zaproszenie
            </p>

            <h1 className="mt-3 text-3xl font-black">Dołącz do pokoju</h1>

            <p className="mt-2 text-zinc-400">Kod pokoju:</p>

            <div
              className="
              mt-3
              text-center
              text-3xl
              font-black
              tracking-[0.25em]
              text-violet-300
            "
            >
              {code?.toUpperCase()}
            </div>

            <label className="mt-8 block text-sm font-medium text-zinc-300">
              Twój nick
            </label>

            <input
              value={joinNickname}
              onChange={(event) => setJoinNickname(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  handleJoinByLink();
                }
              }}
              placeholder="Wpisz nick"
              maxLength={30}
              autoFocus
              className="
              mt-2
              w-full
              rounded-xl
              border border-zinc-800
              bg-zinc-950
              px-4 py-3
              outline-none
              transition
              placeholder:text-zinc-600
              focus:border-violet-500
              focus:ring-2
              focus:ring-violet-500/20
            "
            />

            {joinError && (
              <div
                className="
                mt-4
                rounded-xl
                border border-red-900/50
                bg-red-950/40
                px-4 py-3
                text-sm
                text-red-300
              "
              >
                {joinError}
              </div>
            )}

            <button
              onClick={handleJoinByLink}
              disabled={joiningByLink || !joinNickname.trim()}
              className="
              mt-5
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
              {joiningByLink ? "Dołączanie..." : "Dołącz"}
            </button>

            <button
              onClick={() => navigate("/")}
              className="
              mt-3
              w-full
              rounded-xl
              px-4 py-3
              text-sm
              text-zinc-400
              transition
              hover:bg-zinc-800
              hover:text-zinc-200
            "
            >
              Wróć na stronę główną
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main>
        <h1>Błąd</h1>

        <p>{error}</p>

        <button onClick={() => navigate("/")}>Wróć</button>
      </main>
    );
  }

  if (!room) {
    return (
      <main>
        <p>Ładowanie pokoju...</p>
      </main>
    );
  }

  const currentRoomPlayer = room.players.find(
    (player) => player.id === playerId,
  );

  const isHost = currentRoomPlayer?.is_host ?? false;

  if (gameStarted && gameResult) {
    return (
      <GameResult
        gameResult={gameResult}
        isHost={isHost}
        startingAgain={startingAgain}
        onPlayAgain={handlePlayAgain}
      />
    );
  }

  if (gameStarted) {
    return (
      <ImpostorGame
        mode={mode}
        connected={connected}
        clueCycle={clueCycle}
        role={role}
        word={word}
        hint={hint}
        clues={clues}
        phase={phase}
        currentPlayer={currentPlayer}
        playerId={playerId}
        turnPosition={turnPosition}
        totalPlayers={totalPlayers}
        clue={clue}
        submittingTurn={submittingTurn}
        onClueChange={setClue}
        onSubmitTurn={handleSubmitTurn}
        discussionSeconds={discussionSeconds}
        votingRequests={votingRequests}
        votingRequired={votingRequired}
        hasRequestedVoting={hasRequestedVoting}
        requestingVoting={requestingVoting}
        onRequestVoting={handleRequestVoting}
        players={room.players}
        playerPresence={playerPresence}
        votesSubmitted={votesSubmitted}
        hasVoted={hasVoted}
        submittingVote={submittingVote}
        onVote={handleVote}
      />
    );
  }

  return (
    <Lobby
      room={room}
      playerId={playerId}
      playerPresence={playerPresence}
      connected={connected}
      isHost={isHost}
      mode={mode}
      starting={starting}
      actionError={actionError}
      onModeChange={setMode}
      onStartGame={handleStartGame}
    />
  );
}
