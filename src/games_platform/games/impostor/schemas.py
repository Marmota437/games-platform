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


class CustomWord(BaseModel):
    word: str = Field(min_length=1, max_length=100)
    hint: str = Field(min_length=1, max_length=100)


class StartImpostorGameRequest(BaseModel):
    mode: str

    categories: list[str] = []

    custom_words: list[CustomWord] = []
