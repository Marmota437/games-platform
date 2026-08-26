from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from games_platform.games.router import router as games_router
from games_platform.rooms.router import router as rooms_router

app = FastAPI(
    title="Games Platform API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(games_router)
app.include_router(rooms_router)


@app.get("/")
def root():
    return {"message": "Games Platform API"}