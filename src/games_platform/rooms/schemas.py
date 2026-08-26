from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class RoomCreate(BaseModel):
    game_id: int
    host_name: str = Field(min_length=1, max_length=30)

    model_config = ConfigDict(
        str_strip_whitespace=True,
    )


class Player(BaseModel):
    id: int
    nickname: str
    is_host: bool
    joined_at: datetime

    model_config = ConfigDict(
        from_attributes=True,
    )


class Room(BaseModel):
    id: int
    code: str
    game_id: int
    status: str
    created_at: datetime
    players: list[Player]

    model_config = ConfigDict(
        from_attributes=True,
    )


class PlayerJoin(BaseModel):
    nickname: str = Field(min_length=1, max_length=30)

    model_config = ConfigDict(
        str_strip_whitespace=True,
    )

class RoomSession(BaseModel):
    room: Room
    player_id: int
    session_token: str