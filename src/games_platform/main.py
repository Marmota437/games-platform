from fastapi import FastAPI

from games_platform.games.router import router as games_router
from games_platform.rooms.router import router as rooms_router

app = FastAPI(
    title="Games Platform API",
    version="0.1.0",
)


app.include_router(games_router)
app.include_router(rooms_router)


@app.get("/")
def root():
    return {"message": "Games Platform API"}