from pydantic import BaseModel, ConfigDict


class GameBase(BaseModel):
    name: str
    slug: str
    min_players: int
    max_players: int


class GameCreate(GameBase):
    pass


class Game(GameBase):
    id: int

    model_config = ConfigDict(from_attributes=True)