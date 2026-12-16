from enum import Enum, StrEnum
from pydantic import BaseModel

class CellState(Enum):
    EMPTY = 0
    SHIP = 1
    HIT = 2
    MISS = 3

class Direction(StrEnum):
    UP = "up"
    DOWN = "down"
    LEFT = "left"
    RIGHT = "right"

class Point(BaseModel):
    x: int 
    y: int