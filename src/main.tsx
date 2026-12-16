import family from "@family";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import type { Family } from "./types";
import "./app.css";

createRoot(document.getElementById("root")!).render(<App family={family as unknown as Family} />);
