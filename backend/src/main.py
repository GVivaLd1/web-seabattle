from fastapi import FastAPI
from src.websockets.router import router as ws_router

app = FastAPI()
app.include_router(ws_router)