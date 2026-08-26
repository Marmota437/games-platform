import asyncio
from datetime import UTC, datetime, timezone
from typing import Annotated

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    HTTPException,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from fastapi.encoders import jsonable_encoder
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session, selectinload

from games_platform.database import SessionLocal, get_db
from games_platform.games.impostor.models import (
    ImpostorRoundModel,
    ImpostorTurnModel,
    ImpostorVoteModel,
    ImpostorVoteRequestModel,
)
from games_platform.games.impostor.schemas import (
    ImpostorStart,
    TurnSubmit,
    VoteSubmit,
)
from games_platform.games.impostor.service import (
    choose_impostor,
    create_impostor_round,
    finish_discussion_timer,
    generate_turn_order,
    get_current_round,
    get_game_state,
    get_random_word,
    get_role_message,
)
from games_platform.games.models import GameModel
from games_platform.rooms.models import PlayerModel, RoomModel
from games_platform.rooms.schemas import (
    Player,
    PlayerJoin,
    Room,
    RoomCreate,
    RoomSession,
)
from games_platform.rooms.service import (
    generate_player_token,
    generate_unique_room_code,
)
from games_platform.websocket.manager import manager

router = APIRouter(
    prefix="/rooms",
    tags=["rooms"],
)


@router.post(
    "/",
    response_model=RoomSession,
    status_code=status.HTTP_201_CREATED,
)
def create_room(
    room_data: RoomCreate,
    db: Annotated[Session, Depends(get_db)],
):
    game = db.get(GameModel, room_data.game_id)

    if game is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game not found",
        )

    room = RoomModel(
        code=generate_unique_room_code(db),
        game_id=room_data.game_id,
        status="waiting",
    )

    host = PlayerModel(
        nickname=room_data.host_name,
        is_host=True,
        session_token=generate_player_token(),
    )

    room.players.append(host)

    db.add(room)

    db.flush()

    room_id = room.id

    db.commit()

    created_room = db.scalar(
        select(RoomModel)
        .options(selectinload(RoomModel.players))
        .where(RoomModel.id == room_id)
    )

    return RoomSession(
        room=created_room,
        player_id=host.id,
        session_token=host.session_token,
    )


@router.get(
    "/{code}",
    response_model=Room,
)
def get_room(
    code: str,
    db: Annotated[Session, Depends(get_db)],
):
    room = db.scalar(
        select(RoomModel)
        .options(selectinload(RoomModel.players))
        .where(RoomModel.code == code.upper())
    )

    if room is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found",
        )

    return room


@router.post(
    "/{code}/join",
    response_model=RoomSession,
    status_code=status.HTTP_201_CREATED,
)
def join_room(
    code: str,
    player_data: PlayerJoin,
    background_tasks: BackgroundTasks,
    db: Annotated[Session, Depends(get_db)],
):
    room = db.scalar(
        select(RoomModel)
        .options(selectinload(RoomModel.players))
        .where(RoomModel.code == code.upper())
    )

    if room is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found",
        )

    if room.status != "waiting":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Game has already started",
        )

    nickname_exists = any(
        player.nickname.lower() == player_data.nickname.lower()
        for player in room.players
    )

    if nickname_exists:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Nickname already taken",
        )

    game = db.get(GameModel, room.game_id)

    if game is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game not found",
        )

    if len(room.players) >= game.max_players:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Room is full",
        )

    player = PlayerModel(
        room_id=room.id,
        nickname=player_data.nickname,
        is_host=False,
        session_token=generate_player_token(),
    )

    db.add(player)
    db.commit()
    db.refresh(player)

    player_response = Player.model_validate(player)

    background_tasks.add_task(
        manager.broadcast,
        code.upper(),
        {
            "type": "player_joined",
            "player": jsonable_encoder(player_response),
        },
    )

    updated_room = db.scalar(
        select(RoomModel)
        .options(selectinload(RoomModel.players))
        .where(RoomModel.id == room.id)
    )

    return RoomSession(
        room=updated_room,
        player_id=player.id,
        session_token=player.session_token,
    )


@router.websocket("/{code}/ws")
async def room_websocket(
    websocket: WebSocket,
    code: str,
    token: str,
):
    code = code.upper()

    role_message = None
    game_state = None

    with SessionLocal() as db:
        room = db.scalar(
            select(RoomModel)
            .options(selectinload(RoomModel.players))
            .where(RoomModel.code == code)
        )

        if room is None:
            await websocket.accept()

            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Room not found",
                }
            )

            await websocket.close(code=4004)
            return

        player = db.scalar(
            select(PlayerModel).where(
                PlayerModel.room_id == room.id,
                PlayerModel.session_token == token,
            )
        )

        if player is None:
            await websocket.accept()

            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Invalid player token",
                }
            )

            await websocket.close(code=4003)
            return

        player_id = player.id

        room_data = Room.model_validate(room)

        game_state = get_game_state(
            db,
            room,
            player,
        )

        round_ = get_current_round(
            db,
            room.id,
        )

        if round_ is not None and round_.phase != "finished":
            role_message = get_role_message(
                db,
                round_,
                player.id,
            )

    await manager.connect(
        code,
        player_id,
        websocket,
    )

    await manager.broadcast(
        code,
        {
            "type": "player_presence",
            "player_id": player_id,
            "status": "connected",
        },
    )

    await websocket.send_json(
        {
            "type": "presence_state",
            "connected_player_ids":
                manager.get_connected_players(
                    code
                ),
        }
    )

    await websocket.send_json(
        {
            "type": "room_state",
            "room": jsonable_encoder(room_data),
        }
    )

    if game_state is not None:
        await websocket.send_json(game_state)

    if role_message is not None:
        await websocket.send_json(role_message)

    try:
        while True:
            await websocket.receive_text()

    except WebSocketDisconnect:
        manager.disconnect(
            code,
            player_id,
            websocket,
        )

        if manager.is_connected(
            code,
            player_id,
        ):
            return

        await manager.broadcast(
            code,
            {
                "type": "player_presence",
                "player_id": player_id,
                "status": "reconnecting",
                "grace_seconds": 20,
            },
        )

        async def mark_disconnected():
            await manager.broadcast(
                code,
                {
                    "type": "player_presence",
                    "player_id": player_id,
                    "status": "disconnected",
                },
            )

        manager.schedule_disconnect(
            code,
            player_id,
            mark_disconnected,
        )


@router.post("/{code}/start")
async def start_room(
    code: str,
    token: str,
    start_data: ImpostorStart,
    db: Annotated[Session, Depends(get_db)],
):
    code = code.upper()

    room = db.scalar(
        select(RoomModel)
        .options(selectinload(RoomModel.players))
        .where(RoomModel.code == code)
    )

    if room is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found",
        )

    host = db.scalar(
        select(PlayerModel).where(
            PlayerModel.room_id == room.id,
            PlayerModel.session_token == token,
            PlayerModel.is_host.is_(True),
        )
    )

    if host is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only host can start the game",
        )

    if room.status != "waiting":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Game already started",
        )

    game = db.get(
        GameModel,
        room.game_id,
    )

    if game is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game not found",
        )

    if len(room.players) < game.min_players:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Minimum {game.min_players} players required",
        )

    round_, turn_order = create_impostor_round(
        db,
        room,
        start_data.mode,
    )

    await manager.broadcast(
        code,
        {
            "type": "game_started",
            "mode": round_.mode,
            "round_id": round_.id,
        },
    )

    for player in room.players:
        message = get_role_message(
            db,
            round_,
            player.id,
        )

        if message is not None:
            await manager.send_to_player(
                code,
                player.id,
                message,
            )

    starting_player = turn_order[0]

    await manager.broadcast(
        code,
        {
            "type": "turn_started",
            "player": {
                "id": starting_player.id,
                "nickname": starting_player.nickname,
            },
            "position": 1,
            "total_players": len(turn_order),
        },
    )

    return {
        "status": "playing",
        "mode": round_.mode,
    }


@router.post("/{code}/turn")
async def submit_turn(
    code: str,
    token: str,
    data: TurnSubmit,
    db: Annotated[Session, Depends(get_db)],
):
    code = code.upper()

    room = db.scalar(select(RoomModel).where(RoomModel.code == code))

    if room is None:
        raise HTTPException(
            status_code=404,
            detail="Room not found",
        )

    player = db.scalar(
        select(PlayerModel).where(
            PlayerModel.room_id == room.id,
            PlayerModel.session_token == token,
        )
    )

    if player is None:
        raise HTTPException(
            status_code=403,
            detail="Invalid player token",
        )

    round_ = get_current_round(
        db,
        room.id,
    )

    if round_ is None:
        raise HTTPException(
            status_code=409,
            detail="Game has not started",
        )

    if round_.phase != "clues":
        raise HTTPException(
            status_code=409,
            detail="Clue phase has finished",
        )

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

    if current_turn is None:
        raise HTTPException(
            status_code=409,
            detail="No active turn",
        )

    if current_turn.player_id != player.id:
        raise HTTPException(
            status_code=403,
            detail="It is not your turn",
        )

    if round_.mode == "online":
        if data.clue is None or not data.clue.strip():
            raise HTTPException(
                status_code=422,
                detail="Clue is required in online mode",
            )

        current_turn.clue = data.clue.strip()

    current_turn.completed = True
    current_turn.completed_at = datetime.now(UTC)

    db.commit()

    if round_.mode == "online":
        await manager.broadcast(
            code,
            {
                "type": "clue_submitted",
                "player": {
                    "id": player.id,
                    "nickname": player.nickname,
                },
                "clue": current_turn.clue,
            },
        )

    next_turn = db.scalar(
        select(ImpostorTurnModel)
        .where(
            ImpostorTurnModel.round_id == round_.id,
            ImpostorTurnModel.cycle == round_.clue_cycle,
            ImpostorTurnModel.completed.is_(False),
        )
        .order_by(ImpostorTurnModel.position)
        .limit(1)
    )

    if next_turn is not None:
        next_player = db.get(
            PlayerModel,
            next_turn.player_id,
        )

        if next_player is None:
            raise HTTPException(
                status_code=500,
                detail="Next player not found",
            )

        await manager.broadcast(
            code,
            {
                "type": "turn_started",
                "player": {
                    "id": next_player.id,
                    "nickname": next_player.nickname,
                },
                "position": next_turn.position + 1,
            },
        )

        return {
            "status": "next_turn",
        }

    round_.phase = "discussion"
    db.commit()

    await manager.broadcast(
        code,
        {
            "type": "discussion_started",
            "duration": 10,
            "required": (len(room.players) + 1) // 2,
        },
    )

    asyncio.create_task(
        finish_discussion_timer(
            room.id,
            round_.id,
            code,
        )
    )

    return {
        "status": "discussion",
    }


@router.post("/{code}/voting/request")
async def request_voting(
    code: str,
    token: str,
    db: Annotated[Session, Depends(get_db)],
):
    code = code.upper()

    room = db.scalar(
        select(RoomModel)
        .options(selectinload(RoomModel.players))
        .where(RoomModel.code == code)
    )

    if room is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found",
        )

    player = db.scalar(
        select(PlayerModel).where(
            PlayerModel.room_id == room.id,
            PlayerModel.session_token == token,
        )
    )

    if player is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid player token",
        )

    round_ = get_current_round(
        db,
        room.id,
    )

    if round_ is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Game has not started",
        )

    if round_.phase != "discussion":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Voting cannot be requested now",
        )

    existing_request = db.scalar(
        select(ImpostorVoteRequestModel).where(
            ImpostorVoteRequestModel.round_id == round_.id,
            ImpostorVoteRequestModel.player_id == player.id,
        )
    )

    if existing_request is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Player already requested voting",
        )

    vote_request = ImpostorVoteRequestModel(
        round_id=round_.id,
        player_id=player.id,
    )

    db.add(vote_request)
    db.commit()

    request_count = db.scalar(
        select(func.count())
        .select_from(ImpostorVoteRequestModel)
        .where(ImpostorVoteRequestModel.round_id == round_.id)
    )

    player_count = len(room.players)

    required_count = (player_count + 1) // 2

    await manager.broadcast(
        code,
        {
            "type": "voting_request",
            "player": {
                "id": player.id,
                "nickname": player.nickname,
            },
            "current": request_count,
            "required": required_count,
        },
    )

    if request_count >= required_count:
        round_.phase = "voting"

        db.commit()

        await manager.broadcast(
            code,
            {
                "type": "voting_started",
            },
        )

        return {
            "status": "voting",
            "current": request_count,
            "required": required_count,
        }

    return {
        "status": "discussion",
        "current": request_count,
        "required": required_count,
    }


@router.post("/{code}/vote")
async def submit_vote(
    code: str,
    token: str,
    data: VoteSubmit,
    db: Annotated[Session, Depends(get_db)],
):
    code = code.upper()

    room = db.scalar(
        select(RoomModel)
        .options(selectinload(RoomModel.players))
        .where(RoomModel.code == code)
    )

    if room is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found",
        )

    player = db.scalar(
        select(PlayerModel).where(
            PlayerModel.room_id == room.id,
            PlayerModel.session_token == token,
        )
    )

    if player is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid player token",
        )

    round_ = get_current_round(
        db,
        room.id,
    )

    if round_ is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Game has not started",
        )

    if round_.phase != "voting":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Voting is not active",
        )

    target = db.scalar(
        select(PlayerModel).where(
            PlayerModel.id == data.target_player_id,
            PlayerModel.room_id == room.id,
        )
    )

    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Target player not found",
        )

    if target.id == player.id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You cannot vote for yourself",
        )

    existing_vote = db.scalar(
        select(ImpostorVoteModel).where(
            ImpostorVoteModel.round_id == round_.id,
            ImpostorVoteModel.voter_player_id == player.id,
        )
    )

    if existing_vote is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Player already voted",
        )

    vote = ImpostorVoteModel(
        round_id=round_.id,
        voter_player_id=player.id,
        target_player_id=target.id,
    )

    db.add(vote)
    db.commit()

    vote_count = db.scalar(
        select(func.count())
        .select_from(ImpostorVoteModel)
        .where(ImpostorVoteModel.round_id == round_.id)
    )

    total_players = len(room.players)

    await manager.broadcast(
        code,
        {
            "type": "vote_submitted",
            "player": {
                "id": player.id,
                "nickname": player.nickname,
            },
            "current": vote_count,
            "total": total_players,
        },
    )

    if vote_count < total_players:
        return {
            "status": "waiting_for_votes",
            "current": vote_count,
            "total": total_players,
        }

    vote_results = db.execute(
        select(
            ImpostorVoteModel.target_player_id,
            func.count(ImpostorVoteModel.id).label("votes"),
        )
        .where(ImpostorVoteModel.round_id == round_.id)
        .group_by(ImpostorVoteModel.target_player_id)
        .order_by(func.count(ImpostorVoteModel.id).desc())
    ).all()

    max_votes = vote_results[0].votes

    top_players = [
        target_player_id
        for target_player_id, votes in vote_results
        if votes == max_votes
    ]

    results = []

    for target_player_id, votes in vote_results:
        voted_player = db.get(
            PlayerModel,
            target_player_id,
        )

        if voted_player is None:
            continue

        results.append(
            {
                "player": {
                    "id": voted_player.id,
                    "nickname": voted_player.nickname,
                },
                "votes": votes,
            }
        )
    if len(top_players) > 1:
        await manager.broadcast(
            code,
            {
                "type": "vote_result",
                "result": "tie",
                "votes": results,
            },
        )

        db.execute(
            delete(ImpostorVoteModel).where(ImpostorVoteModel.round_id == round_.id)
        )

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

        for old_turn in first_cycle_turns:
            new_turn = ImpostorTurnModel(
                round_id=round_.id,
                cycle=round_.clue_cycle,
                player_id=old_turn.player_id,
                position=old_turn.position,
            )

            db.add(new_turn)

        db.commit()

        starting_player = db.get(
            PlayerModel,
            first_cycle_turns[0].player_id,
        )

        await manager.broadcast(
            code,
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

        return {
            "status": "tie",
        }

    voted_player_id = top_players[0]

    voted_player = db.get(
        PlayerModel,
        voted_player_id,
    )

    impostor = db.get(
        PlayerModel,
        round_.impostor_player_id,
    )

    if voted_player is None or impostor is None:
        raise HTTPException(
            status_code=500,
            detail="Game state is invalid",
        )

    impostor_caught = voted_player.id == impostor.id

    round_.phase = "finished"
    room.status = "finished"

    db.commit()

    await manager.broadcast(
        code,
        {
            "type": "game_finished",
            "result": ("players_win" if impostor_caught else "impostor_wins"),
            "impostor_caught": impostor_caught,
            "voted_player": {
                "id": voted_player.id,
                "nickname": voted_player.nickname,
            },
            "impostor": {
                "id": impostor.id,
                "nickname": impostor.nickname,
            },
            "votes": results,
        },
    )

    return {
        "status": "finished",
        "impostor_caught": impostor_caught,
    }


@router.post("/{code}/play-again")
async def play_again(
    code: str,
    token: str,
    start_data: ImpostorStart,
    db: Annotated[Session, Depends(get_db)],
):
    code = code.upper()

    room = db.scalar(
        select(RoomModel)
        .options(selectinload(RoomModel.players))
        .where(RoomModel.code == code)
    )

    if room is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found",
        )

    host = db.scalar(
        select(PlayerModel).where(
            PlayerModel.room_id == room.id,
            PlayerModel.session_token == token,
            PlayerModel.is_host.is_(True),
        )
    )

    if host is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only host can start another round",
        )

    current_round = get_current_round(
        db,
        room.id,
    )

    if current_round is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No previous round found",
        )

    if current_round.phase != "finished":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Current round has not finished",
        )

    game = db.get(
        GameModel,
        room.game_id,
    )

    if game is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game not found",
        )

    if len(room.players) < game.min_players:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Minimum {game.min_players} players required",
        )

    round_, turn_order = create_impostor_round(
        db,
        room,
        start_data.mode,
    )

    await manager.broadcast(
        code,
        {
            "type": "game_started",
            "mode": round_.mode,
            "round_id": round_.id,
            "is_rematch": True,
        },
    )

    for player in room.players:
        message = get_role_message(
            db,
            round_,
            player.id,
        )

        if message is not None:
            await manager.send_to_player(
                code,
                player.id,
                message,
            )

    starting_player = turn_order[0]

    await manager.broadcast(
        code,
        {
            "type": "turn_started",
            "player": {
                "id": starting_player.id,
                "nickname": starting_player.nickname,
            },
            "position": 1,
            "total_players": len(turn_order),
        },
    )

    return {
        "status": "playing",
        "round_id": round_.id,
        "mode": round_.mode,
    }


@router.delete("/{code}/leave")
async def leave_room(
    code: str,
    token: str,
    db: Annotated[Session, Depends(get_db)],
):
    code = code.upper()

    room = db.scalar(
        select(RoomModel)
        .options(selectinload(RoomModel.players))
        .where(RoomModel.code == code)
    )

    if room is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found",
        )

    player = db.scalar(
        select(PlayerModel).where(
            PlayerModel.room_id == room.id,
            PlayerModel.session_token == token,
        )
    )

    if player is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid player token",
        )

    if room.status != "waiting":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot leave while game is running",
        )

    player_id = player.id
    nickname = player.nickname
    was_host = player.is_host

    db.delete(player)
    db.flush()

    remaining_players = db.scalars(
        select(PlayerModel)
        .where(PlayerModel.room_id == room.id)
        .order_by(PlayerModel.joined_at)
    ).all()

    if not remaining_players:
        db.delete(room)
        db.commit()

        await manager.broadcast(
            code,
            {
                "type": "room_closed",
            },
        )

        return {
            "status": "room_closed",
        }

    new_host = None

    if was_host:
        new_host = remaining_players[0]
        new_host.is_host = True

    db.commit()

    await manager.broadcast(
        code,
        {
            "type": "player_left",
            "player": {
                "id": player_id,
                "nickname": nickname,
            },
        },
    )

    if new_host is not None:
        await manager.broadcast(
            code,
            {
                "type": "host_changed",
                "player": {
                    "id": new_host.id,
                    "nickname": new_host.nickname,
                },
            },
        )

    return {
        "status": "left",
    }


@router.delete("/{code}/leave")
async def leave_room(
    code: str,
    token: str,
    db: Annotated[Session, Depends(get_db)],
):
    code = code.upper()

    room = db.scalar(
        select(RoomModel)
        .options(selectinload(RoomModel.players))
        .where(RoomModel.code == code)
    )

    if room is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found",
        )

    player = db.scalar(
        select(PlayerModel).where(
            PlayerModel.room_id == room.id,
            PlayerModel.session_token == token,
        )
    )

    if player is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid player token",
        )

    if room.status != "waiting":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot leave while game is running",
        )

    player_id = player.id
    nickname = player.nickname
    was_host = player.is_host

    db.delete(player)
    db.flush()

    remaining_players = db.scalars(
        select(PlayerModel)
        .where(PlayerModel.room_id == room.id)
        .order_by(PlayerModel.joined_at)
    ).all()

    if not remaining_players:
        db.delete(room)
        db.commit()

        await manager.disconnect_player(
            code,
            player_id,
        )

        return {
            "status": "room_closed",
        }

    new_host = None

    if was_host:
        new_host = remaining_players[0]
        new_host.is_host = True

    db.commit()

    await manager.broadcast(
        code,
        {
            "type": "player_left",
            "player": {
                "id": player_id,
                "nickname": nickname,
            },
        },
    )

    if new_host is not None:
        await manager.broadcast(
            code,
            {
                "type": "host_changed",
                "player": {
                    "id": new_host.id,
                    "nickname": new_host.nickname,
                },
            },
        )

    await manager.disconnect_player(
        code,
        player_id,
    )

    return {
        "status": "left",
    }
