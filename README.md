# Games Platform

A multiplayer web platform for party games.

Implemented games:**Impostor** (might add more later)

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

## Running the project

Clone the repository and install dependencies:

```bash
uv sync