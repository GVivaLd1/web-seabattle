import { mountMenu } from "./screens/menu.js";
import { mountLobby } from "./screens/lobby.js";

const app = document.querySelector("#app");

let cleanupCurrentListeners = null;

export function navigate(path) {
    if (cleanupCurrentListeners) {
        cleanupCurrentListeners();
        cleanupCurrentListeners = null;
    }

    if (path === "/") {
        cleanupCurrentListeners = mountMenu(app, { navigate });
    }
    else if (path === "/lobby") {
        cleanupCurrentListeners = mountLobby(app, { navigate });
    }
}