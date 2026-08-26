from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from games_platform.database import get_db
from games_platform.games.models import GameModel
from games_platform.games.schemas import Game, GameCreate

router = APIRouter(
    prefix="/games",
    tags=["games"],
)


@router.get("/", response_model=list[Game])
def get_games(db: Annotated[Session, Depends(get_db)]):
    games = db.scalars(
        select(GameModel)
    ).all()

    return games


@router.post("/", response_model=Game, status_code=201)
def create_game(
    game: GameCreate,
    db: Annotated[Session, Depends(get_db)],
):
    db_game = GameModel(**game.model_dump())

    db.add(db_game)
    db.commit()
    db.refresh(db_game)

    return db_game