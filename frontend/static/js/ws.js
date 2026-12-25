let socket = null;
const listeners = new Set();

function emit(message) {
    listeners.forEach((listener) => listener(message));
}

export function onMessage(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function send(payload) {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
        return false;
    }
    socket.send(JSON.stringify(payload));
    return true;
}

export function isConnected() {
    return socket !== null && socket.readyState == WebSocket.OPEN;
}

export function disconnect() {
    if (socket) {
        const oldSocket = socket;
        socket = null;
        oldSocket.close();
    }
}

export function enterRoom(roomCode, handshakePayload) {
    disconnect();

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${protocol}//${window.location.host}/ws/${encodeURIComponent(roomCode)}`;

    return new Promise((resolve, reject) => {
        const ws = new WebSocket(url);
        socket = ws;
        let settled = false;

        const fail = (message) => {
            if (settled) return;
            settled = true;
            if (socket === ws) {
                socket = null;
            }
            ws.close();
            reject(new Error(message));
        };

        ws.addEventListener("open", () => {
            ws.send(JSON.stringify(handshakePayload));
        });

        ws.addEventListener("message", (event) => {
            let data;
            try {
                data = JSON.parse(event.data);
            } catch {
                return;
            }

            if (!settled) {
                if (data.type === "lobby_state") {
                    settled = true;
                    resolve(data);
                    return;
                }
                if (data.type === "error") {
                    fail(data.message || "Failed to enter room");
                    return;
                }
            }

            emit(data);
        });

        ws.addEventListener("error", () => {
            fail("Could not connect to server");
        });

        ws.addEventListener("close", () => {
            if (!settled) {
                fail("Connection closed");
                return;
            }
            if (socket === ws) {
                socket = null;
                emit({ type: "disconnected" });
            }
        });
    });
}