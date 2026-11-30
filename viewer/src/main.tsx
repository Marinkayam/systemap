// The project's own CSS first (tokens, Tailwind), then the library's chrome on top.
import "virtual:systemap/project-css";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { App } from "./app";

// Stages render components the way the project's own pages would: with the
// body's font and colour, not the library's chrome.
const body = getComputedStyle(document.body);
const rootStyle = document.documentElement.style;
rootStyle.setProperty("--sm-body-font", body.fontFamily);
rootStyle.setProperty("--sm-body-color", body.color);
rootStyle.setProperty("--sm-body-size", body.fontSize);
rootStyle.setProperty("--sm-body-leading", body.lineHeight);

const root = document.getElementById("systemap-root");
if (root) createRoot(root).render(<App />);
