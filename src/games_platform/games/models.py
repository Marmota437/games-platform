from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from games_platform.database import Base


class GameModel(Base):
    __tablename__ = "games"

    id: Mapped[int] = mapped_column(primary_key=True)

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    slug: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        nullable=False,
    )

    min_players: Mapped[int]
    max_players: Mapped[int]