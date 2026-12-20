import { navigate } from "./router.js";

const path = window.location.pathname;

navigate(path);

window.addEventListener("popstate", () => {
    const path = window.location.pathname;
    navigate(path);
});
