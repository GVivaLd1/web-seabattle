from src.core.models import Point, Direction

class Ship:
    def __init__(self, name: str, shape_coordinates: list[Point]):
        self.name: str = name
        self.shape_coordinates: list[Point] = shape_coordinates
        self.__actual_coordinates: list[Point] = None

    @property
    def actual_coordinates(self):
        return self.__actual_coordinates

    @actual_coordinates.setter
    def actual_coordinates(self, coordinates: list[Point]):
        self.__actual_coordinates: list[Point] = coordinates

    def rotate(self, direction: Direction) -> None:
        match direction:
            case Direction.RIGHT:
                return
            
            case Direction.LEFT:
                self.shape_coordinates = [Point(x=-p.x, y=-p.y) for p in self.shape_coordinates]

            case Direction.UP:
                self.shape_coordinates = [Point(x=p.y, y=-p.x) for p in self.shape_coordinates]

            case Direction.DOWN:
                self.shape_coordinates = [Point(x=-p.y, y=p.x) for p in self.shape_coordinates]