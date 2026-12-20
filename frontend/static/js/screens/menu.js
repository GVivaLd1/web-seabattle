import { profile, saveAvatar, saveNickname } from "../state.js";
import { processAvatarFile } from "../utils.js";

const DEFAULT_AVATAR = "/static/img/default-avatar.jpg";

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

    avatarPreview.onerror = () => {
        avatarPreview.onerror = null;
        avatarPreview.src = DEFAULT_AVATAR;
    };
    avatarPreview.src = profile.avatar || DEFAULT_AVATAR;
    nicknameInput.value = profile.nickname;

    const showAvatarError = (message) => {
        if (message) {
            avatarError.textContent = message;
            avatarError.classList.remove("hidden");
        } else {
            avatarError.textContent = "";
            avatarError.classList.add("hidden");
        }
    };

    const commitNickname = () => {
        nicknameInput.value = saveNickname(nicknameInput.value);
    };

    playHumanBtn.addEventListener(
        "click",
        () => {
            navigate("/lobby");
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

            showAvatarError("");

            try {
                const compressedAvatar = await processAvatarFile(file);

                if (signal.aborted) return;

                saveAvatar(compressedAvatar);
                avatarPreview.src = compressedAvatar;
            } catch (err) {
                if (signal.aborted) return;
                showAvatarError(err.message || "Failed to load avatar");
            } finally {
                avatarInput.value = "";
            }
        },
        { signal }
    );

    return () => controller.abort();
}