import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { useAssetsFrom } from "./shared/asset";
import "./shared/fonts.css";
import "./shared/theme.css";
import "./deck/deck.css";
import { Deck } from "./deck/Deck";

useAssetsFrom((path) => `${import.meta.env.BASE_URL}${path}`);
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Deck />
  </StrictMode>,
);
