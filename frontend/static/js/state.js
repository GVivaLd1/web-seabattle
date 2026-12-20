const DEFAULT_NICKNAME = "Player";
const MAX_NICKNAME_LENGTH = 16;

function normalizeNickname(rawName) {
    return (rawName || "").trim().slice(0, MAX_NICKNAME_LENGTH) || DEFAULT_NICKNAME;
}

export const profile = {
    nickname: normalizeNickname(localStorage.getItem("nickname")),
    avatar: localStorage.getItem("avatar") || null,
};

export function saveNickname(rawName) {
    const nickname = normalizeNickname(rawName);
    profile.nickname = nickname;
    try {
        localStorage.setItem("nickname", nickname);
    } catch {}
    return nickname;
}

export function saveAvatar(dataUrl) {
    profile.avatar = dataUrl || null;
    try {
        if (profile.avatar) {
            localStorage.setItem("avatar", profile.avatar);
        } else {
            localStorage.removeItem("avatar");
        }
    } catch {}
}