import { profile, resetRoom, room, setOpponent } from "../state.js";
import { disconnect, isConnected, onMessage, send } from "../ws.js";

const DEFAULT_AVATAR = "/static/img/default-avatar.jpg";

function getLobbyTemplate() {
    return `
        <div class="lobby-screen">
            <section class="lobby-players" aria-label="Players">
                <div class="player-slot" id="player-one">
                    <img class="player-avatar" id="player-one-avatar" src="${DEFAULT_AVATAR}" alt="Your avatar">
                    <p class="player-name" id="player-one-name"></p>
                </div>

                <div class="versus" aria-hidden="true">VS</div>

                <div class="player-slot is-empty" id="player-two">
                    <img class="player-avatar" id="player-two-avatar" src="${DEFAULT_AVATAR}" alt="Opponent avatar">
                    <p class="player-name" id="player-two-name">Waiting for opponent…</p>
                </div>
            </section>

            <section class="lobby-chat" aria-label="Chat">
                <h2 class="chat-title">Chat</h2>

                <ul class="chat-log" id="chat-log" aria-live="polite"></ul>

                <form class="chat-form" id="chat-form" autocomplete="off">
                    <input
                        type="text"
                        class="chat-input"
                        id="chat-input"
                        maxlength="200"
                        placeholder="Type a message"
                        aria-label="Chat message"
                    >
                    <button type="submit" class="btn-action btn-send" id="btn-send">Send</button>
                </form>
            </section>

            <footer class="lobby-footer">
                <button type="button" class="btn-action btn-return" id="return-btn">
                    Return
                </button>

                <div class="room-info">
                    <h1 class="room-name" id="room-name"></h1>
                    <p class="room-code" id="room-code"></p>
                </div>

                <button type="button" class="btn-action btn-battle" id="battle-btn" disabled>
                    Battle
                </button>
            </footer>
        </div>
    `;
}

export function mountLobby(container, { navigate }) {
    if (!room.code || !isConnected()) {
        queueMicrotask(() => navigate("/"));
        return null;
    }

    const controller = new AbortController();
    const { signal } = controller;

    container.innerHTML = getLobbyTemplate();

    const playerOneAvatar = container.querySelector("#player-one-avatar");
    const playerOneName = container.querySelector("#player-one-name");
    const playerTwoSlot = container.querySelector("#player-two");
    const playerTwoAvatar = container.querySelector("#player-two-avatar");
    const playerTwoName = container.querySelector("#player-two-name");
    const roomNameEl = container.querySelector("#room-name");
    const roomCodeEl = container.querySelector("#room-code");

    const returnBtn = container.querySelector("#return-btn");
    const battleBtn = container.querySelector("#battle-btn");
    const chatForm = container.querySelector("#chat-form");
    const chatLog = container.querySelector("#chat-log");
    const chatInput = container.querySelector("#chat-input");
    const sendBtn = container.querySelector("#btn-send");

    const attachAvatarFallback = (img) => {
        img.addEventListener(
            "error",
            () => {
                if (!img.src.endsWith(DEFAULT_AVATAR)) {
                    img.src = DEFAULT_AVATAR;
                }
            },
            { signal }
        );
    };

    attachAvatarFallback(playerOneAvatar);
    attachAvatarFallback(playerTwoAvatar);

    playerOneAvatar.src = profile.avatar || DEFAULT_AVATAR;
    playerOneName.textContent = profile.nickname;
    roomNameEl.textContent = room.name;
    roomCodeEl.textContent = `Code: ${room.code}`;

    const renderOpponent = (opponent) => {
        if (opponent) {
            playerTwoSlot.classList.remove("is-empty");
            playerTwoAvatar.src = opponent.avatar || DEFAULT_AVATAR;
            playerTwoName.textContent = opponent.nickname;
            battleBtn.disabled = false;
        } else {
            playerTwoSlot.classList.add("is-empty");
            playerTwoAvatar.src = DEFAULT_AVATAR;
            playerTwoName.textContent = "Waiting for opponent…";
            battleBtn.disabled = true;
        }
    };

    const appendSystemMessage = (text) => {
        const item = document.createElement("li");
        item.className = "chat-system";
        item.textContent = text;
        chatLog.appendChild(item);
        chatLog.scrollTop = chatLog.scrollHeight;
    };

    const appendChatMessage = ({ senderId, senderName, text }) => {
        const item = document.createElement("li");
        item.className =
            senderId === room.playerId ? "chat-message is-own" : "chat-message";

        const author = document.createElement("span");
        author.className = "chat-author";
        author.textContent = senderName;

        item.append(author, text);
        chatLog.appendChild(item);
        chatLog.scrollTop = chatLog.scrollHeight;
    };

    renderOpponent(room.opponent);

    const unsubscribe = onMessage((msg) => {
        switch (msg.type) {
            case "player_joined":
                setOpponent(msg.player);
                renderOpponent(msg.player);
                appendSystemMessage(`${msg.player.nickname} joined the room`);
                break;

            case "player_left":
                setOpponent(null);
                renderOpponent(null);
                appendSystemMessage(`${msg.nickname} left the room`);
                break;

            case "chat_message":
                appendChatMessage({
                    senderId: msg.sender_id,
                    senderName: msg.sender_name,
                    text: msg.text,
                });
                break;

            case "disconnected":
                appendSystemMessage("Connection lost");
                chatInput.disabled = true;
                sendBtn.disabled = true;
                battleBtn.disabled = true;
                break;
        }
    });

    returnBtn.addEventListener(
        "click",
        () => {
            disconnect();
            resetRoom();
            navigate("/");
        },
        { signal }
    );

    chatForm.addEventListener(
        "submit",
        (event) => {
            event.preventDefault();

            const text = chatInput.value.trim();
            if (!text) return;

            if (send({ action: "chat", text })) {
                chatInput.value = "";
            }
        },
        { signal }
    );

    return () => {
        unsubscribe();
        controller.abort();
    };
}