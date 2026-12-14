import pytest
from fastapi import WebSocketDisconnect
from fastapi.testclient import TestClient

from src.main import app
from src.websockets.router import manager

# clears the manager state before and after each test
@pytest.fixture(autouse=True)
def reset_manager():
    manager.rooms.clear()
    yield
    manager.rooms.clear()
    
@pytest.fixture
def client():
    return TestClient(app)

def test_one_player_connects(client: TestClient):
    assert "room1" not in manager.rooms

    with client.websocket_connect("/ws/room1") as ws:
        msg = ws.receive_json()

        assert msg == {"status": "Player joined. (1/2)"}
        assert "room1" in manager.rooms
        assert len(manager.rooms["room1"]) == 1

def test_second_player_connects(client: TestClient):
    with client.websocket_connect("/ws/room1") as ws1:
        ws1.receive_json()

        with client.websocket_connect("/ws/room1") as ws2:
            assert ws1.receive_json() == {"status": "Player joined. (2/2)"}
            assert ws2.receive_json() == {"status": "Player joined. (2/2)"}

            assert len(manager.rooms["room1"]) == 2

def test_third_player_connects(client: TestClient):
    with (
        client.websocket_connect("/ws/room1") as ws1,
        client.websocket_connect("/ws/room1") as ws2
    ):

        ws1.receive_json()
        ws1.receive_json()
        ws2.receive_json()
        
        with client.websocket_connect("/ws/room1") as ws3:
            assert ws3.receive_json() == {"error": "Room is full"}
            assert len(manager.rooms["room1"]) == 2

            with pytest.raises(WebSocketDisconnect):
                ws3.receive_json()

def test_player_disconnects_during_game(client: TestClient):
    with client.websocket_connect("/ws/room1") as ws1:
            ws1.receive_json()

            with client.websocket_connect("/ws/room1") as ws2:
                ws1.receive_json()
                ws2.receive_json()

                assert len(manager.rooms["room1"]) == 2

            assert ws1.receive_json() == {"error": "The opponent has disconnected. The game has been stopped."}
            assert len(manager.rooms["room1"]) == 1

def test_player_disconnects_with_no_one_left(client: TestClient):
    
    with client.websocket_connect("/ws/room1") as ws:
        ws.receive_json()
        assert len(manager.rooms["room1"]) == 1

    assert "room1" not in manager.rooms

def test_player_makes_move(client: TestClient):
    with (
            client.websocket_connect("/ws/room1") as ws1,
            client.websocket_connect("/ws/room1") as ws2
        ):
    
            ws1.receive_json()
            ws1.receive_json()
            ws2.receive_json()

            ws1.send_json({"x": 1, "y": 2})
            assert ws2.receive_json() == {"event": "new_move", "data": {"x": 1, "y": 2}}