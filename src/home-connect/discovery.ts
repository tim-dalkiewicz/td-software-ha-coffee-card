import type { HassEntityRegistryEntry, HomeAssistant } from "../types/home-assistant";
import {
  isCoffeeMachineKey,
  isEntityRole,
  isNotice,
  PLATFORM,
  PROGRAM_PREFIX,
  type EntityRole,
  type Notice,
} from "./keys";

export interface DiscoveredEntities {
  roles: Partial<Record<EntityRole, string>>;
  notices: { key: Notice; entityId: string }[];
}

function homeConnectEntries(hass: HomeAssistant): HassEntityRegistryEntry[] {
  return Object.values(hass.entities).filter((e) => e.platform === PLATFORM && e.device_id);
}

/** Finds the device's entities by translation key; `overrides` replace single roles. */
export function discoverEntities(
  hass: HomeAssistant,
  deviceId: string,
  overrides?: Partial<Record<EntityRole, string>>,
): DiscoveredEntities {
  const roles: DiscoveredEntities["roles"] = {};
  const notices: DiscoveredEntities["notices"] = [];
  for (const entry of homeConnectEntries(hass)) {
    if (entry.device_id !== deviceId) continue;
    const key = entry.translation_key;
    if (isEntityRole(key)) roles[key] ??= entry.entity_id;
    else if (isNotice(key)) notices.push({ key, entityId: entry.entity_id });
  }
  for (const [role, entityId] of Object.entries(overrides ?? {})) {
    if (entityId && isEntityRole(role)) roles[role] = entityId;
  }
  return { roles, notices };
}

/** Device ids of all Home Connect devices, in registry order. */
export function homeConnectDevices(hass: HomeAssistant): string[] {
  return [...new Set(homeConnectEntries(hass).map((e) => e.device_id!))];
}

/** Device ids of Home Connect coffee machines, in registry order. */
export function coffeeMachineDevices(hass: HomeAssistant): string[] {
  const hasCoffeePrograms = (entry: HassEntityRegistryEntry): boolean => {
    const options = hass.states[entry.entity_id]?.attributes.options;
    return (
      Array.isArray(options) &&
      options.some((o) => typeof o === "string" && o.startsWith(PROGRAM_PREFIX))
    );
  };
  const ids = homeConnectEntries(hass)
    .filter((entry) => isCoffeeMachineKey(entry.translation_key) || hasCoffeePrograms(entry))
    .map((entry) => entry.device_id!);
  return [...new Set(ids)];
}
