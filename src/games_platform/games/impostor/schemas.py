from typing import Literal

from pydantic import BaseModel, Field


class ImpostorStart(BaseModel):
    mode: Literal["online", "offline"]


class TurnSubmit(BaseModel):
    clue: str | None = Field(
        default=None,
        max_length=200,
    )

class VoteSubmit(BaseModel):
    target_player_id: int