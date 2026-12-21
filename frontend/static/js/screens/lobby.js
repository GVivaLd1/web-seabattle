import { profile, room, resetRoom } from "../state.js";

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
    const controller = new AbortController();
    const { signal } = controller;

    container.innerHTML = getLobbyTemplate();

    const playerOneAvatar = container.querySelector("#player-one-avatar");
    const playerOneName = container.querySelector("#player-one-name");
    const roomNameEl = container.querySelector("#room-name");
    const roomCodeEl = container.querySelector("#room-code");

    const returnBtn = container.querySelector("#return-btn");
    const chatForm = container.querySelector("#chat-form");
    const chatLog = container.querySelector("#chat-log");
    const chatInput = container.querySelector("#chat-input");

    playerOneAvatar.onerror = () => {
        playerOneAvatar.onerror = null;
        playerOneAvatar.src = DEFAULT_AVATAR;
    };
    playerOneAvatar.src = profile.avatar || DEFAULT_AVATAR;
    playerOneName.textContent = profile.nickname;

    roomNameEl.textContent = room.name || (room.code ? `Room ${room.code}` : "Lobby");
    roomCodeEl.textContent = room.code ? `Code: ${room.code}` : "No room code";

    returnBtn.addEventListener(
        "click",
        () => {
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

            const chatElement = document.createElement("li");
            chatElement.className = "chat-message is-own";

            const authorElement = document.createElement("span");
            authorElement.className = "chat-author";
            authorElement.textContent = profile.nickname;

            chatElement.append(authorElement, text);
            chatLog.appendChild(chatElement);

            chatInput.value = "";
            chatLog.scrollTop = chatLog.scrollHeight;
        },
        { signal }
    );

    return () => controller.abort();
}