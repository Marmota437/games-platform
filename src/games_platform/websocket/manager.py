from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        self.connections: dict[str, dict[int, WebSocket]] = {}

    async def connect(
        self,
        room_code: str,
        player_id: int,
        websocket: WebSocket,
    ) -> None:
        await websocket.accept()

        if room_code not in self.connections:
            self.connections[room_code] = {}

        old_websocket = self.connections[room_code].get(player_id)

        self.connections[room_code][player_id] = websocket

        if old_websocket is not None and old_websocket is not websocket:
            try:
                await old_websocket.close(code=4001)
            except RuntimeError:
                pass

    def disconnect(
        self,
        room_code: str,
        player_id: int,
        websocket: WebSocket,
    ) -> None:
        room_connections = self.connections.get(room_code)

        if room_connections is None:
            return

        current_websocket = room_connections.get(player_id)

        if current_websocket is not websocket:
            return

        room_connections.pop(player_id)

        if not room_connections:
            del self.connections[room_code]

    async def send_to_player(
        self,
        room_code: str,
        player_id: int,
        message: dict,
    ) -> None:
        room_connections = self.connections.get(room_code)

        if room_connections is None:
            return

        websocket = room_connections.get(player_id)

        if websocket is None:
            return

        try:
            await websocket.send_json(message)
        except Exception:  # noqa: BLE001
            self.disconnect(
                room_code,
                player_id,
                websocket,
            )

    async def broadcast(
        self,
        room_code: str,
        message: dict,
    ) -> None:
        room_connections = self.connections.get(room_code, {})

        disconnected: list[tuple[int, WebSocket]] = []

        for player_id, websocket in room_connections.items():
            try:
                await websocket.send_json(message)
            except Exception:  # noqa: BLE001
                disconnected.append(
                    (player_id, websocket)
                )

        for player_id, websocket in disconnected:
            self.disconnect(
                room_code,
                player_id,
                websocket,
            )

    async def disconnect_player(
        self,
        room_code: str,
        player_id: int,
        close_code: int = 1000,
    ) -> None:
        room_connections = self.connections.get(room_code)

        if room_connections is None:
            return

        websocket = room_connections.pop(
            player_id,
            None,
        )

        if websocket is not None:
            try:
                await websocket.close(
                    code=close_code
                )
            except RuntimeError:
                pass

        if not room_connections:
            self.connections.pop(
                room_code,
                None,
            )


manager = ConnectionManager()