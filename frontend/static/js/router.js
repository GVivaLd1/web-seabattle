import { mountMenu } from "./screens/menu.js";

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
        console.log("Entered lobby");
    }
}