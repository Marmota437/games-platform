import asyncio
import math
import random
from datetime import UTC, datetime

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session, selectinload

from games_platform.database import SessionLocal
from games_platform.games.impostor.models import (
    ImpostorRoundModel,
    ImpostorTurnModel,
    ImpostorVoteModel,
    ImpostorVoteRequestModel,
    ImpostorWordModel,
)
from games_platform.rooms.models import (
    PlayerModel,
    RoomModel,
)
from games_platform.websocket.manager import manager


def get_random_word(
    db: Session,
    categories: list[str],
) -> ImpostorWordModel | None:
    if not categories:
        return None

    words = list(
        db.scalars(
            select(ImpostorWordModel).where(ImpostorWordModel.category.in_(categories))
        ).all()
    )

    if not words:
        return None

    return random.choice(words)


def choose_impostor(
    players: list[PlayerModel],
) -> PlayerModel:
    if not players:
        raise RuntimeError("No players available")

    return random.choice(players)


def get_current_round(
    db: Session,
    room_id: int,
) -> ImpostorRoundModel | None:
    return db.scalar(
        select(ImpostorRoundModel)
        .where(ImpostorRoundModel.room_id == room_id)
        .order_by(ImpostorRoundModel.id.desc())
        .limit(1)
    )


def get_role_message(
    db: Session,
    round_: ImpostorRoundModel,
    player_id: int,
) -> dict | None:
    word = db.get(
        ImpostorWordModel,
        round_.word_id,
    )

    if word is None:
        return None

    if round_.impostor_player_id == player_id:
        return {
            "type": "role",
            "role": "impostor",
            "hint": word.hint,
        }

    return {
        "type": "role",
        "role": "player",
        "word": word.word,
    }


def generate_turn_order(
    players: list[PlayerModel],
) -> list[PlayerModel]:

    ordered_players = players.copy()

    random.shuffle(ordered_players)

    return ordered_players


async def finish_discussion_timer(
    room_id: int,
    round_id: int,
    room_code: str,
) -> None:
    await asyncio.sleep(10)

    with SessionLocal() as db:
        round_ = db.get(
            ImpostorRoundModel,
            round_id,
        )

        if round_ is None:
            return

        if round_.phase != "discussion":
            return

        room = db.scalar(
            select(RoomModel)
            .options(selectinload(RoomModel.players))
            .where(RoomModel.id == room_id)
        )

        if room is None:
            return

        request_count = db.scalar(
            select(func.count())
            .select_from(ImpostorVoteRequestModel)
            .where(ImpostorVoteRequestModel.round_id == round_.id)
        )

        required_count = (len(room.players) + 1) // 2

        if request_count >= required_count:
            round_.phase = "voting"

            db.commit()

            await manager.broadcast(
                room_code,
                {
                    "type": "voting_started",
                },
            )

            return

        db.execute(
            delete(ImpostorVoteRequestModel).where(
                ImpostorVoteRequestModel.round_id == round_.id
            )
        )

        round_.clue_cycle += 1
        round_.phase = "clues"

        first_cycle_turns = db.scalars(
            select(ImpostorTurnModel)
            .where(
                ImpostorTurnModel.round_id == round_.id,
                ImpostorTurnModel.cycle == 1,
            )
            .order_by(ImpostorTurnModel.position)
        ).all()

        if not first_cycle_turns:
            return

        for old_turn in first_cycle_turns:
            turn = ImpostorTurnModel(
                round_id=round_.id,
                cycle=round_.clue_cycle,
                player_id=old_turn.player_id,
                position=old_turn.position,
            )

            db.add(turn)

        db.commit()

        starting_player = db.get(
            PlayerModel,
            first_cycle_turns[0].player_id,
        )

        if starting_player is None:
            return

        await manager.broadcast(
            room_code,
            {
                "type": "new_clue_cycle",
                "cycle": round_.clue_cycle,
                "player": {
                    "id": starting_player.id,
                    "nickname": starting_player.nickname,
                },
                "position": 1,
                "total_players": len(first_cycle_turns),
            },
        )


def get_game_state(
    db: Session,
    room: RoomModel,
    player: PlayerModel,
) -> dict | None:
    round_ = get_current_round(
        db,
        room.id,
    )

    if round_ is None or round_.phase == "aborted":
        return None

    state = {
        "type": "game_state",
        "phase": round_.phase,
        "mode": round_.mode,
        "clue_cycle": round_.clue_cycle,
    }

    if round_.mode == "online":
        completed_turns = db.scalars(
            select(ImpostorTurnModel)
            .where(
                ImpostorTurnModel.round_id == round_.id,
                ImpostorTurnModel.completed.is_(True),
                ImpostorTurnModel.clue.is_not(None),
            )
            .order_by(
                ImpostorTurnModel.cycle,
                ImpostorTurnModel.position,
            )
        ).all()

        clues = []

        for turn in completed_turns:
            clue_player = db.get(
                PlayerModel,
                turn.player_id,
            )

            if clue_player is None:
                continue

            clues.append(
                {
                    "player": {
                        "id": clue_player.id,
                        "nickname": clue_player.nickname,
                    },
                    "clue": turn.clue,
                    "cycle": turn.cycle,
                }
            )

        state["clues"] = clues

    if round_.phase == "clues":
        current_turn = db.scalar(
            select(ImpostorTurnModel)
            .where(
                ImpostorTurnModel.round_id == round_.id,
                ImpostorTurnModel.cycle == round_.clue_cycle,
                ImpostorTurnModel.completed.is_(False),
            )
            .order_by(ImpostorTurnModel.position)
            .limit(1)
        )

        if current_turn is not None:
            current_player = db.get(
                PlayerModel,
                current_turn.player_id,
            )

            if current_player is not None:
                state["current_player"] = {
                    "id": current_player.id,
                    "nickname": current_player.nickname,
                }

                state["position"] = current_turn.position + 1

        total_players = db.scalar(
            select(func.count())
            .select_from(ImpostorTurnModel)
            .where(
                ImpostorTurnModel.round_id == round_.id,
                ImpostorTurnModel.cycle == round_.clue_cycle,
            )
        )

        state["total_players"] = total_players

    if round_.phase == "discussion":
        request_count = db.scalar(
            select(func.count())
            .select_from(ImpostorVoteRequestModel)
            .where(ImpostorVoteRequestModel.round_id == round_.id)
        )

        required_count = (len(room.players) + 1) // 2

        has_requested = db.scalar(
            select(ImpostorVoteRequestModel.id).where(
                ImpostorVoteRequestModel.round_id == round_.id,
                ImpostorVoteRequestModel.player_id == player.id,
            )
        )

        last_completed_at = db.scalar(
            select(func.max(ImpostorTurnModel.completed_at)).where(
                ImpostorTurnModel.round_id == round_.id,
                ImpostorTurnModel.cycle == round_.clue_cycle,
            )
        )

        discussion_seconds = 10

        if last_completed_at is not None:
            elapsed = (datetime.now(UTC) - last_completed_at).total_seconds()

            discussion_seconds = max(
                0,
                math.ceil(10 - elapsed),
            )

        state["voting_requests"] = request_count
        state["voting_required"] = required_count
        state["has_requested_voting"] = has_requested is not None
        state["discussion_seconds"] = discussion_seconds

    if round_.phase == "voting":
        vote_count = db.scalar(
            select(func.count())
            .select_from(ImpostorVoteModel)
            .where(ImpostorVoteModel.round_id == round_.id)
        )

        has_voted = db.scalar(
            select(ImpostorVoteModel.id).where(
                ImpostorVoteModel.round_id == round_.id,
                ImpostorVoteModel.voter_player_id == player.id,
            )
        )

        state["votes_submitted"] = vote_count
        state["total_players"] = len(room.players)
        state["has_voted"] = has_voted is not None

    if round_.phase == "finished":
        vote_results = db.execute(
            select(
                ImpostorVoteModel.target_player_id,
                func.count(ImpostorVoteModel.id).label("votes"),
            )
            .where(ImpostorVoteModel.round_id == round_.id)
            .group_by(ImpostorVoteModel.target_player_id)
            .order_by(func.count(ImpostorVoteModel.id).desc())
        ).all()

        if vote_results:
            voted_player_id = vote_results[0].target_player_id

            voted_player = db.get(
                PlayerModel,
                voted_player_id,
            )

            impostor = db.get(
                PlayerModel,
                round_.impostor_player_id,
            )

            if voted_player is not None and impostor is not None:
                results = []

                for result in vote_results:
                    result_player = db.get(
                        PlayerModel,
                        result.target_player_id,
                    )

                    if result_player is None:
                        continue

                    results.append(
                        {
                            "player": {
                                "id": result_player.id,
                                "nickname": result_player.nickname,
                            },
                            "votes": result.votes,
                        }
                    )

                impostor_caught = voted_player.id == impostor.id

                state["result"] = "players_win" if impostor_caught else "impostor_wins"

                state["impostor_caught"] = impostor_caught

                state["voted_player"] = {
                    "id": voted_player.id,
                    "nickname": voted_player.nickname,
                }

                state["impostor"] = {
                    "id": impostor.id,
                    "nickname": impostor.nickname,
                }

                state["votes"] = results

    return state


def create_impostor_round(
    db: Session,
    room: RoomModel,
    mode: str,
    categories: list[str],
    custom_words: list[dict],
) -> tuple[ImpostorRoundModel, list[PlayerModel]]:

    players = [player for player in room.players if player.is_active]

    if not players:
        raise RuntimeError("No active players available")

    public_words = []

    if categories:
        public_words = list(
            db.scalars(
                select(ImpostorWordModel).where(
                    ImpostorWordModel.category.in_(categories)
                )
            ).all()
        )

    word_pool = []

    for word in public_words:
        word_pool.append(
            {
                "type": "public",
                "word": word,
            }
        )

    for custom_word in custom_words:
        word_pool.append(
            {
                "type": "custom",
                "word": custom_word,
            }
        )

    if not word_pool:
        raise RuntimeError("No words available for selected categories")

    selected = random.choice(word_pool)

    impostor = choose_impostor(players)

    if selected["type"] == "public":
        word = selected["word"]

        round_ = ImpostorRoundModel(
            room_id=room.id,
            word_id=word.id,
            custom_word=None,
            custom_hint=None,
            impostor_player_id=impostor.id,
            mode=mode,
            phase="clues",
            clue_cycle=1,
        )

    else:
        custom_word = selected["word"]

        round_ = ImpostorRoundModel(
            room_id=room.id,
            word_id=None,
            custom_word=custom_word["word"],
            custom_hint=custom_word["hint"],
            impostor_player_id=impostor.id,
            mode=mode,
            phase="clues",
            clue_cycle=1,
        )

    db.add(round_)
    db.flush()

    turn_order = generate_turn_order(players)

    for position, player in enumerate(turn_order):
        turn = ImpostorTurnModel(
            round_id=round_.id,
            cycle=1,
            player_id=player.id,
            position=position,
        )

        db.add(turn)

    room.status = "playing"

    db.commit()

    return round_, turn_order
