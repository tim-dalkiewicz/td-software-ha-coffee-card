import "./card/coffee-card";
import "./editor/coffee-card-editor";
import { CARD_DESCRIPTION, CARD_NAME, CARD_TAG } from "./constants";

declare global {
  interface Window {
    customCards?: Record<string, unknown>[];
  }
}

// Makes the card appear in Home Assistant's card picker.
window.customCards ??= [];
window.customCards.push({
  type: CARD_TAG,
  name: CARD_NAME,
  description: CARD_DESCRIPTION,
  preview: true,
});
