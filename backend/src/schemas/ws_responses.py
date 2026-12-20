import base64
import binascii
import re
from typing import Annotated, Literal
from pydantic import BaseModel, Field, TypeAdapter, field_validator
from src.core.models import Point, Direction

AVATAR_DATA_URL_RE = re.compile(
    r"^data:image/(webp|png|jpeg);base64,([A-Za-z0-9+/=]+)$"
)

class JoinRoomMessage(BaseModel):
    type: Literal["join_room"]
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

ClientMessage = Annotated[
    PlaceShipsMessage | ShootMessage,
    Field(discriminator="action"),
]

client_message_adapter = TypeAdapter(ClientMessage)
