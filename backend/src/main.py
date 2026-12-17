from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from src.websockets.router import router as ws_router

BASE_DIR = Path(__file__).resolve().parent.parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"
STATIC_DIR = FRONTEND_DIR / "static"

app = FastAPI()
app.include_router(ws_router)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

@app.get("/")
@app.get("/lobby")
@app.get("/game/{room_code}")
async def serve_spa(room_code: str | None = None):
    return FileResponse(FRONTEND_DIR / "index.html")