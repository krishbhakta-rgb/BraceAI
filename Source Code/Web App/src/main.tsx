import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App.jsx";
import { getState } from "./app/store.js";
import "./ui/tokens.css";
import "./ui/app.css";

// Dev-only: lets the latency measurements in Documentation/BUILD-NOTES.md be read from the console.
if (import.meta.env.DEV) (window as unknown as { __braceai: { getState: typeof getState } }).__braceai = { getState };

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
