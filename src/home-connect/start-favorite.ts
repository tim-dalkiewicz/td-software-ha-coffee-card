import type { FavoriteConfig } from "../types/config";
import type { HomeAssistant } from "../types/home-assistant";
import { PLATFORM } from "./keys";

/**
 * Selects and starts the favorite's program with its options in one call.
 * Empty option values (possible in hand-written YAML) are left out.
 * Rejects with Home Assistant's error if the machine refuses.
 */
export function startFavorite(
  hass: HomeAssistant,
  deviceId: string,
  favorite: FavoriteConfig,
): Promise<unknown> {
  const data: Record<string, unknown> = {
    device_id: deviceId,
    affects_to: "active_program",
    program: favorite.program,
  };
  for (const [key, value] of Object.entries(favorite.options ?? {})) {
    if (value !== "") data[key] = value;
  }
  return hass.callService(PLATFORM, "set_program_and_options", data);
}
