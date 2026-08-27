# Games Platform

A multiplayer web platform for party games.

Implemented games:**Impostor** (might add more later)

## Check it

http://185.194.141.19/

## Features

- Room creation with unique room codes
- Joining rooms with player session tokens
- Real-time communication using WebSockets
- Host system
- Online and offline Impostor modes
- Random impostor and word selection
- Turn-based clue system
- Multiple clue rounds
- Voting requests
- Player voting
- Game results
- Play again without creating a new room
- PostgreSQL persistence
- Database migrations with Alembic
- Database seed script

## Tech Stack

### Backend

- Python
- FastAPI
- SQLAlchemy
- PostgreSQL
- Alembic
- Pydantic
- WebSockets
- uv

### Infrastructure

- Docker
- Docker Compose

## Running the Project

Clone the repository and install dependencies:

```bash
uv sync
```

Start PostgreSQL:

```bash
docker compose up -d
```

Run database migrations:

```bash
uv run alembic upgrade head
```

Seed the database:

```bash
uv run python -m games_platform.seed
```

Start the backend:

```bash
uv run uvicorn games_platform.main:app --reload
```

The API will be available at:

```text
http://127.0.0.1:8000
```

Swagger documentation:

```text
http://127.0.0.1:8000/docs
```

## Environment Variables

Create a `.env` file based on `.env.example`.

Example:

```env
DATABASE_URL=postgresql+psycopg://games_user:games_password@localhost:5432/games_platform
```
