from dataclasses import dataclass, field
from uuid import uuid4
from fastapi import WebSocket

@dataclass
class Player:
    ws: WebSocket
    nickname: str
    avatar: str | None = None
    id: str = field(default_factory=lambda: uuid4().hex)

    def to_public(self) -> dict:
        return {"id": self.id, "nickname": self.nickname, "avatar": self.avatar}

@dataclass
class Room:
    code: str 
    name: str 
    players: dict[str, Player] = field(default_factory=dict)

class RoomError(Exception):
    pass

class RoomManager:
    def __init__(self) -> None:
        # Structure: {"room_123": [websocket1, websocket2]}
        self.rooms: dict[str, Room] = {}

    def create_room(self, code: str, name: str, player: Player) -> Room:
        if code in self.rooms:
            raise RoomError("Room code is already taken")

        room = Room(code=code, name=name, players={player.id: player})
        self.rooms[code] = room
        return room

    def join_room(self, code: str, player: Player) -> tuple[Room, Player]:
        room = self.rooms.get(code)
        if room is None:
            raise RoomError("Room not found")
        if len(room.players) >= 2:
            raise RoomError("Room is full")

        opponent = next(iter(room.players.values()))
        room.players[player.id] = player
        return room, opponent

    def remove_player(self, code: str, player_id: str) -> Room | None:
        room = self.rooms.get(code)
        if room is None:
            return None

        room.players.pop(player_id, None)
        if not room.players:
            del self.rooms[code]
            return None

        return room

    async def send_json(self, player: Player, payload: dict) -> None:
        try:
            await player.ws.send_json(payload)
        except Exception:
            pass

    async def broadcast(self, room: Room, payload: dict) -> None:
        for player in list(room.players.values()):
            await self.send_json(player, payload)

manager = RoomManager()