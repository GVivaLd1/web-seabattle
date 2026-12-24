import base64
import binascii
import re
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, field_validator
from src.core.models import Point, Direction

ROOM_CODE_RE = re.compile(r"^[A-Z0-9_-]{3,12}$")
AVATAR_DATA_URL_RE = re.compile(
    r"^data:image/(webp|png|jpeg);base64,([A-Za-z0-9+/=]+)$"
)

class PlayerProfileMixin(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    nickname: str = Field(default="Player", min_length=1, max_length=16)
    avatar: str | None = Field(default=None, max_length=64_000)

    @field_validator("avatar")
    @classmethod
    def validate_avatar(cls, value: str | None) -> str | None:
        if value is None:
            return None

        match = AVATAR_DATA_URL_RE.fullmatch(value)
        if not match:
            raise ValueError("Invalid avatar format")

        img_format, raw_b64 = match.groups()
        try:
            data = base64.b64decode(raw_b64, validate=True)
        except binascii.Error as exc:
            raise ValueError("Invalid base64 data") from exc

        valid_header = (
            (img_format == "png" and data.startswith(b"\x89PNG\r\n\x1a\n"))
            or (img_format == "jpeg" and data.startswith(b"\xff\xd8\xff"))
            or (
                img_format == "webp"
                and data.startswith(b"RIFF")
                and data[8:12] == b"WEBP"
            )
        )
        if not valid_header:
            raise ValueError("Avatar bytes do not match image format")

        return value

class CreateRoomMessage(PlayerProfileMixin):
    action: Literal["create_room"]
    room_name: str = Field(min_length=1, max_length=24)

class JoinRoomMessage(PlayerProfileMixin):
    action: Literal["join_room"]

class ChatMessage(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    action: Literal["chat"]
    text: str = Field(min_length=1, max_length=200)

class ShipInput(BaseModel):
    name: str
    start: Point
    direction: Direction

class PlaceShipsMessage(BaseModel):
    action: Literal["place_ships"]
    ships: list[ShipInput]

class ShootMessage(BaseModel):
    action: Literal["shoot"]
    target: Point

HandshakeMessage = Annotated[
    CreateRoomMessage | JoinRoomMessage,
    Field(discriminator="action"),
]
handshake_adapter = TypeAdapter(HandshakeMessage)

RoomMessage = Annotated[
    ChatMessage | PlaceShipsMessage | ShootMessage,
    Field(discriminator="action"),
]
room_message_adapter = TypeAdapter(RoomMessage)
