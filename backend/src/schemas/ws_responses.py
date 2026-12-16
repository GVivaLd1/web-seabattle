from typing import Annotated, Literal
from pydantic import BaseModel, Field, TypeAdapter
from src.core.models import Point, Direction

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
