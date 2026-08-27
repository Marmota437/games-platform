from datetime import datetime

from sqlalchemy import (
    DateTime,
    ForeignKey,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from games_platform.database import Base


class ImpostorWordModel(Base):
    __tablename__ = "impostor_words"

    id: Mapped[int] = mapped_column(primary_key=True)

    word: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    hint: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    category: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )


class ImpostorRoundModel(Base):
    __tablename__ = "impostor_rounds"

    id: Mapped[int] = mapped_column(primary_key=True)

    room_id: Mapped[int] = mapped_column(
        ForeignKey("rooms.id", ondelete="CASCADE"),
        nullable=False,
    )

    word_id: Mapped[int | None] = mapped_column(
        ForeignKey("impostor_words.id"),
        nullable=True,
    )

    custom_word: Mapped[str | None] = mapped_column(
    nullable=True,
)

    custom_hint: Mapped[str | None] = mapped_column(
        nullable=True,
    )

    impostor_player_id: Mapped[int] = mapped_column(
        ForeignKey("players.id"),
        nullable=False,
    )

    mode: Mapped[str] = mapped_column(
        String(10),
        nullable=False,
        server_default="offline",
    )

    phase: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        server_default="clues",
    )

    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    clue_cycle: Mapped[int] = mapped_column(
        default=1,
        server_default="1",
        nullable=False,
    )
    
class ImpostorTurnModel(Base):
    __tablename__ = "impostor_turns"

    __table_args__ = (
        UniqueConstraint(
            "round_id",
            "cycle",
            "player_id",
            name="uq_impostor_turn_cycle_player",
        ),
        UniqueConstraint(
            "round_id",
            "cycle",
            "position",
            name="uq_impostor_turn_cycle_position",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    round_id: Mapped[int] = mapped_column(
        ForeignKey("impostor_rounds.id", ondelete="CASCADE"),
        nullable=False,
    )

    cycle: Mapped[int] = mapped_column(
        default=1,
        server_default="1",
        nullable=False,
    )

    player_id: Mapped[int] = mapped_column(
        ForeignKey("players.id", ondelete="CASCADE"),
        nullable=False,
    )

    position: Mapped[int] = mapped_column(
        nullable=False,
    )

    clue: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True,
    )

    completed: Mapped[bool] = mapped_column(
        default=False,
        server_default="false",
        nullable=False,
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

class ImpostorVoteRequestModel(Base):
    __tablename__ = "impostor_vote_requests"

    __table_args__ = (
        UniqueConstraint(
            "round_id",
            "player_id",
            name="uq_impostor_vote_request_player",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    round_id: Mapped[int] = mapped_column(
        ForeignKey("impostor_rounds.id", ondelete="CASCADE"),
        nullable=False,
    )

    player_id: Mapped[int] = mapped_column(
        ForeignKey("players.id", ondelete="CASCADE"),
        nullable=False,
    )

class ImpostorVoteModel(Base):
    __tablename__ = "impostor_votes"

    __table_args__ = (
        UniqueConstraint(
            "round_id",
            "voter_player_id",
            name="uq_impostor_vote_voter",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
    )

    round_id: Mapped[int] = mapped_column(
        ForeignKey(
            "impostor_rounds.id",
            ondelete="CASCADE",
        ),
        nullable=False,
    )

    voter_player_id: Mapped[int] = mapped_column(
        ForeignKey(
            "players.id",
            ondelete="CASCADE",
        ),
        nullable=False,
    )

    target_player_id: Mapped[int] = mapped_column(
        ForeignKey(
            "players.id",
            ondelete="CASCADE",
        ),
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )