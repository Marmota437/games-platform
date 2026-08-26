from sqlalchemy import select
from sqlalchemy.orm import Session

from games_platform.database import SessionLocal
from games_platform.games.impostor.models import ImpostorWordModel
from games_platform.games.models import GameModel

IMPOSTOR_WORDS = [
    # Gry
    ("Minecraft", "Klocki", "Gry"),
    ("Fortnite", "Battle Royale", "Gry"),
    ("Counter-Strike", "Terroryści", "Gry"),
    ("GTA", "Przestępstwa", "Gry"),
    ("League of Legends", "Aleja", "Gry"),
    ("The Sims", "Życie", "Gry"),
    ("Among Us", "Statek", "Gry"),
    ("FIFA", "Piłka", "Gry"),

    # Jedzenie
    ("Pizza", "Włochy", "Jedzenie"),
    ("McDonald's", "Fast food", "Jedzenie"),
    ("Sushi", "Japonia", "Jedzenie"),
    ("Kebab", "Mięso", "Jedzenie"),
    ("Spaghetti", "Makaron", "Jedzenie"),
    ("Burger", "Bułka", "Jedzenie"),
    ("Pierogi", "Farsz", "Jedzenie"),
    ("Lody", "Zimne", "Jedzenie"),

    # Miejsca
    ("Paryż", "Francja", "Miejsca"),
    ("Warszawa", "Stolica", "Miejsca"),
    ("Nowy Jork", "USA", "Miejsca"),
    ("Tokio", "Japonia", "Miejsca"),
    ("Plaża", "Piasek", "Miejsca"),
    ("Siłownia", "Ciężary", "Miejsca"),
    ("Lotnisko", "Samolot", "Miejsca"),
    ("Szkoła", "Nauka", "Miejsca"),

    # Internet
    ("YouTube", "Wideo", "Internet"),
    ("Netflix", "Streaming", "Internet"),
    ("Discord", "Rozmowy", "Internet"),
    ("TikTok", "Krótkie filmy", "Internet"),
    ("Instagram", "Zdjęcia", "Internet"),
    ("Twitch", "Stream", "Internet"),
    ("Reddit", "Forum", "Internet"),
    ("Spotify", "Muzyka", "Internet"),

    # Przedmioty
    ("Telefon", "Ekran", "Przedmioty"),
    ("Komputer", "Klawiatura", "Przedmioty"),
    ("Lodówka", "Zimno", "Przedmioty"),
    ("Samochód", "Koła", "Przedmioty"),
    ("Młotek", "Gwóźdź", "Przedmioty"),
    ("Zegarek", "Czas", "Przedmioty"),
    ("Plecak", "Szkoła", "Przedmioty"),
    ("Okulary", "Wzrok", "Przedmioty"),
]


def seed_game(db: Session) -> None:
    game = db.scalar(
        select(GameModel).where(
            GameModel.slug == "impostor"
        )
    )

    if game is not None:
        print("Game 'Impostor' already exists")
        return

    game = GameModel(
        name="Impostor",
        slug="impostor",
        min_players=3,
        max_players=12,
    )

    db.add(game)

    print("Added game: Impostor")


def seed_impostor_words(db: Session) -> None:
    existing_words = db.scalars(
        select(ImpostorWordModel)
    ).all()

    existing = {
        (
            word.word.casefold(),
            word.category.casefold(),
        )
        for word in existing_words
    }

    added = 0

    for word, hint, category in IMPOSTOR_WORDS:
        key = (
            word.casefold(),
            category.casefold(),
        )

        if key in existing:
            continue

        db.add(
            ImpostorWordModel(
                word=word,
                hint=hint,
                category=category,
            )
        )

        existing.add(key)
        added += 1

    print(f"Added {added} impostor words")


def main() -> None:
    with SessionLocal() as db:
        try:
            seed_game(db)
            seed_impostor_words(db)

            db.commit()

            print("Database seeded successfully")

        except Exception:
            db.rollback()
            raise


if __name__ == "__main__":
    main()