import { profile, saveAvatar, saveNickname, setRoomFromServer } from "../state.js";
import { processAvatarFile } from "../utils.js";
import { disconnect, enterRoom } from "../ws.js";

const DEFAULT_AVATAR = "/static/img/default-avatar.jpg";
const MAX_ROOM_NAME_LENGTH = 24;
const ROOM_CODE_RE = /^[A-Z0-9_-]{3,12}$/;

const DIALOG_TITLES = {
    choice: "Play against human",
    create: "Create room",
    join: "Join room",
};

function getMenuTemplate() {
    return `
        <div class="menu-screen">
            <header class="title-block">
                <h1 class="game-title">Web Seabattle</h1>
                <div class="fleet" aria-hidden="true">
                    <span></span><span></span><span class="hit"></span><span></span>
                </div>
            </header>

            <div class="profile-card">
                <label class="avatar-box" title="Change avatar">
                    <img id="avatar-preview" src="${DEFAULT_AVATAR}" alt="Player avatar">
                    <span class="avatar-overlay">Edit</span>
                    <input type="file" id="avatar-input" class="sr-only" accept="image/png, image/jpeg, image/webp">
                </label>

                <input
                    type="text"
                    id="nickname-input"
                    class="nickname-input"
                    maxlength="16"
                    aria-label="Player nickname"
                    autocomplete="off"
                >

                <p class="avatar-error hidden" id="avatar-error" role="alert"></p>
            </div>

            <div class="menu-actions">
                <button type="button" class="btn-mode" id="play-bot-btn">
                    Play against computer
                </button>
                <button type="button" class="btn-mode" id="play-human-btn">
                    Play against human
                </button>
            </div>

            <dialog class="room-dialog" id="room-dialog" aria-labelledby="dialog-title">
                <div class="dialog-content">
                    <header class="dialog-header">
                        <h2 class="dialog-title" id="dialog-title">Play against human</h2>
                        <button type="button" class="dialog-close" id="dialog-close-btn" aria-label="Close">×</button>
                    </header>

                    <div class="dialog-view" data-view="choice">
                        <p class="dialog-text">Create a new room or join an existing one.</p>
                        <div class="dialog-actions-stack">
                            <button type="button" class="btn-mode dialog-btn" id="open-create-btn">
                                Create room
                            </button>
                            <button type="button" class="btn-mode dialog-btn" id="open-join-btn">
                                Join room
                            </button>
                        </div>
                    </div>

                    <form class="dialog-view dialog-form hidden" data-view="create" id="create-room-form" autocomplete="off" novalidate>
                        <label class="dialog-field">
                            <span>Room name</span>
                            <input
                                type="text"
                                class="dialog-input"
                                id="create-room-name"
                                maxlength="${MAX_ROOM_NAME_LENGTH}"
                                placeholder="e.g. Admiral's Duel"
                            >
                        </label>

                        <label class="dialog-field">
                            <span>Room code</span>
                            <input
                                type="text"
                                class="dialog-input dialog-input-code"
                                id="create-room-code"
                                maxlength="12"
                                placeholder="e.g. SHIP42"
                            >
                        </label>

                        <p class="dialog-error hidden" id="create-error" role="alert"></p>

                        <div class="dialog-footer">
                            <button type="button" class="dialog-btn-secondary" data-action="back">Back</button>
                            <button type="submit" class="dialog-btn-primary">Create room</button>
                        </div>
                    </form>

                    <form class="dialog-view dialog-form hidden" data-view="join" id="join-room-form" autocomplete="off" novalidate>
                        <label class="dialog-field">
                            <span>Room code</span>
                            <input
                                type="text"
                                class="dialog-input dialog-input-code"
                                id="join-room-code"
                                maxlength="12"
                                placeholder="Enter room code"
                            >
                        </label>

                        <p class="dialog-error hidden" id="join-error" role="alert"></p>

                        <div class="dialog-footer">
                            <button type="button" class="dialog-btn-secondary" data-action="back">Back</button>
                            <button type="submit" class="dialog-btn-primary">Join</button>
                        </div>
                    </form>
                </div>
            </dialog>
        </div>
    `;
}

export function mountMenu(container, { navigate }) {
    const controller = new AbortController();
    const { signal } = controller;

    container.innerHTML = getMenuTemplate();

    const avatarPreview = container.querySelector("#avatar-preview");
    const avatarInput = container.querySelector("#avatar-input");
    const avatarError = container.querySelector("#avatar-error");
    const nicknameInput = container.querySelector("#nickname-input");
    const playHumanBtn = container.querySelector("#play-human-btn");

    const dialog = container.querySelector("#room-dialog");
    const dialogTitle = container.querySelector("#dialog-title");
    const dialogCloseBtn = container.querySelector("#dialog-close-btn");
    const views = container.querySelectorAll(".dialog-view");
    const openCreateBtn = container.querySelector("#open-create-btn");
    const openJoinBtn = container.querySelector("#open-join-btn");
    const backButtons = container.querySelectorAll('[data-action="back"]');

    const createForm = container.querySelector("#create-room-form");
    const createRoomName = container.querySelector("#create-room-name");
    const createRoomCode = container.querySelector("#create-room-code");
    const createError = container.querySelector("#create-error");

    const joinForm = container.querySelector("#join-room-form");
    const joinRoomCode = container.querySelector("#join-room-code");
    const joinError = container.querySelector("#join-error");

    avatarPreview.onerror = () => {
        avatarPreview.onerror = null;
        avatarPreview.src = DEFAULT_AVATAR;
    };
    avatarPreview.src = profile.avatar || DEFAULT_AVATAR;
    nicknameInput.value = profile.nickname;

    const toggleError = (element, message) => {
        if (message) {
            element.textContent = message;
            element.classList.remove("hidden");
        } else {
            element.textContent = "";
            element.classList.add("hidden");
        }
    };

    const setDialogView = (viewName) => {
        dialogTitle.textContent = DIALOG_TITLES[viewName];
        toggleError(createError, "");
        toggleError(joinError, "");

        views.forEach((view) => {
            view.classList.toggle("hidden", view.dataset.view !== viewName);
        });

        if (viewName === "create") {
            createRoomName.focus();
        } else if (viewName === "join") {
            joinRoomCode.focus();
        }
    };

    const commitNickname = () => {
        nicknameInput.value = saveNickname(nicknameInput.value);
    };

    playHumanBtn.addEventListener(
        "click",
        () => {
            setDialogView("choice");
            dialog.showModal();
        },
        { signal }
    );

    dialogCloseBtn.addEventListener("click", () => dialog.close(), { signal });

    dialog.addEventListener(
        "click",
        (event) => {
            if (event.target === dialog) {
                dialog.close();
            }
        },
        { signal }
    );

    dialog.addEventListener(
        "close",
        () => {
            createForm.reset();
            joinForm.reset();
            setDialogView("choice");
        },
        { signal }
    );

    openCreateBtn.addEventListener("click", () => setDialogView("create"), { signal });
    openJoinBtn.addEventListener("click", () => setDialogView("join"), { signal });

    backButtons.forEach((btn) => {
        btn.addEventListener("click", () => setDialogView("choice"), { signal });
    });

    createForm.addEventListener(
        "submit",
        async (event) => {
            event.preventDefault();

            const name = createRoomName.value.trim().slice(0, MAX_ROOM_NAME_LENGTH);
            const code = createRoomCode.value.trim().toUpperCase();

            if (!name) {
                toggleError(createError, "Enter a room name");
                createRoomName.focus();
                return;
            }
            if (!ROOM_CODE_RE.test(code)) {
                toggleError(createError, "Code must be 3–12 chars (A–Z, 0–9, _ or -)");
                createRoomCode.focus();
                return;
            }

            const submitBtn = createForm.querySelector('button[type="submit"]');
            toggleError(createError, "");
            submitBtn.disabled = true;

            try {
                const lobbyState = await enterRoom(code, {
                    action: "create_room",
                    room_name: name,
                    nickname: profile.nickname,
                    avatar: profile.avatar,
                });

                if (signal.aborted) {
                    disconnect();
                    return;
                }

                setRoomFromServer(lobbyState);
                dialog.close();
                navigate("/lobby");
            } catch (err) {
                if (signal.aborted) return;
                toggleError(createError, err.message);
            } finally {
                submitBtn.disabled = false;
            }
        },
        { signal }
    );

    joinForm.addEventListener(
        "submit",
        async (event) => {
            event.preventDefault();

            const code = joinRoomCode.value.trim().toUpperCase();

            if (!ROOM_CODE_RE.test(code)) {
                toggleError(joinError, "Code must be 3–12 chars (A–Z, 0–9, _ or -)");
                joinRoomCode.focus();
                return;
            }

            const submitBtn = joinForm.querySelector('button[type="submit"]');
            toggleError(joinError, "");
            submitBtn.disabled = true;

            try {
                const lobbyState = await enterRoom(code, {
                    action: "join_room",
                    nickname: profile.nickname,
                    avatar: profile.avatar,
                });

                if (signal.aborted) {
                    disconnect();
                    return;
                }

                setRoomFromServer(lobbyState);
                dialog.close();
                navigate("/lobby");
            } catch (err) {
                if (signal.aborted) return;
                toggleError(joinError, err.message);
            } finally {
                submitBtn.disabled = false;
            }
        },
        { signal }
    );

    nicknameInput.addEventListener("blur", commitNickname, { signal });

    nicknameInput.addEventListener(
        "keydown",
        (event) => {
            if (event.key === "Enter") {
                nicknameInput.blur();
            } else if (event.key === "Escape") {
                nicknameInput.value = profile.nickname;
                nicknameInput.blur();
            }
        },
        { signal }
    );

    avatarInput.addEventListener(
        "change",
        async () => {
            const file = avatarInput.files?.[0];
            if (!file) return;

            toggleError(avatarError, "");

            try {
                const compressedAvatar = await processAvatarFile(file);

                if (signal.aborted) return;

                saveAvatar(compressedAvatar);
                avatarPreview.src = compressedAvatar;
            } catch (err) {
                if (signal.aborted) return;
                toggleError(avatarError, err.message || "Failed to load avatar");
            } finally {
                avatarInput.value = "";
            }
        },
        { signal }
    );

    return () => {
        if (dialog.open) dialog.close();
        controller.abort();
    };
}