import secrets

from sqlalchemy import select
from sqlalchemy.orm import Session

from games_platform.rooms.models import RoomModel

ROOM_CODE_LENGTH = 6

ROOM_CODE_CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def generate_room_code() -> str:
    return "".join(
        secrets.choice(ROOM_CODE_CHARACTERS)
        for _ in range(ROOM_CODE_LENGTH)
    )


def generate_unique_room_code(db: Session) -> str:
    for _ in range(10):
        code = generate_room_code()

        existing_room = db.scalar(
            select(RoomModel.id).where(
                RoomModel.code == code
            )
        )

        if existing_room is None:
            return code

    raise RuntimeError("Could not generate unique room code")

def generate_player_token() -> str:
    return secrets.token_urlsafe(32)