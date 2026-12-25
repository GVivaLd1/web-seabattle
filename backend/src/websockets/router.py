from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import ValidationError

from src.websockets.manager import Player, RoomError, manager
from src.schemas.ws_responses import ROOM_CODE_RE, CreateRoomMessage, ChatMessage, handshake_adapter, room_message_adapter

router = APIRouter()

@router.websocket("/ws/{room_code}")
async def websocket_endpoint(websocket: WebSocket, room_code: str) -> None:
    await websocket.accept()

    code = room_code.strip().upper()

    code = room_code.strip().upper()
    if not ROOM_CODE_RE.fullmatch(code):
        await websocket.send_json({"type": "error", "message": "Invalid room code"})
        await websocket.close(code=1008)
        return

    player: Player | None = None
    joined_code: str | None = None

    try:
        raw_handshake = await websocket.receive_text()
        try:
            handshake = handshake_adapter.validate_json(raw_handshake)
        except ValidationError:
            await websocket.send_json({"type": "error", "message": "Invalid join payload"})
            await websocket.close(code=1008)
            return

        player = Player(ws=websocket, nickname=handshake.nickname, avatar=handshake.avatar)

        try:
            if isinstance(handshake, CreateRoomMessage):
                room = manager.create_room(code, handshake.room_name, player)
                joined_code = room.code
                await manager.send_json(player, {
                    "type": "lobby_state",
                    "player_id": player.id,
                    "room_code": room.code,
                    "room_name": room.name,
                    "opponent": None,
                })
            else:
                room, opponent = manager.join_room(code, player)
                joined_code = room.code
                await manager.send_json(player, {
                    "type": "lobby_state",
                    "player_id": player.id,
                    "room_code": room.code,
                    "room_name": room.name,
                    "opponent": opponent.to_public(),
                })
                await manager.send_json(opponent, {
                    "type": "player_joined",
                    "player": player.to_public(),
                })
        except RoomError as exc:
            await websocket.send_json({"type": "error", "message": str(exc)})
            await websocket.close(code=1008)
            return

        while True:
            raw_message = await websocket.receive_text()
            try:
                msg = room_message_adapter.validate_json(raw_message)
            except ValidationError:
                await manager.send_json(player, {"type": "error", "message": "Invalid message"})
                continue

            if isinstance(msg, ChatMessage):
                active_room = manager.rooms.get(joined_code)
                if active_room:
                    await manager.broadcast(active_room, {
                        "type": "chat_message",
                        "sender_id": player.id,
                        "sender_name": player.nickname,
                        "text": msg.text,
                    })

    except WebSocketDisconnect:
        pass
    finally:
        if joined_code and player is not None:
            remaining_room = manager.remove_player(joined_code, player.id)
            if remaining_room:
                await manager.broadcast(remaining_room, {
                    "type": "player_left",
                    "player_id": player.id,
                    "nickname": player.nickname,
                })