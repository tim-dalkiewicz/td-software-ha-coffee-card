/** The editor's card settings form: device, name and card-wide confirmation. */
import { coffeeMachineDevices, homeConnectDevices } from "../home-connect/discovery";
import type { CardConfig } from "../types/config";
import type { HomeAssistant } from "../types/home-assistant";
import type { FormData, FormSchema, SelectOption } from "./form-types";

/** Coffee machines, or all Home Connect devices if none is recognised. Keeps the current device. */
export function deviceOptions(hass: HomeAssistant, currentDeviceId: string): SelectOption[] {
  const coffeeMachines = coffeeMachineDevices(hass);
  const ids = coffeeMachines.length > 0 ? coffeeMachines : homeConnectDevices(hass);
  if (currentDeviceId && !ids.includes(currentDeviceId)) ids.push(currentDeviceId);
  return ids.map((id) => {
    const device = hass.devices[id];
    return { value: id, label: device?.name_by_user ?? device?.name ?? id };
  });
}

export function cardSchema(devices: SelectOption[]): FormSchema[] {
  return [
    {
      name: "device_id",
      required: true,
      selector: { select: { mode: "dropdown", options: devices } },
    },
    { name: "name", selector: { text: {} } },
    { name: "confirm", selector: { boolean: {} } },
  ];
}

export function cardToFormData(config: CardConfig): FormData {
  return { device_id: config.device_id, name: config.name ?? "", confirm: config.confirm ?? false };
}

/**
 * Applies the card form to the config. Empty name and unchecked confirmation are left out
 * (they are the defaults); entity overrides are dropped when the device changes.
 */
export function applyCardForm(config: CardConfig, data: FormData): CardConfig {
  const deviceId = typeof data.device_id === "string" ? data.device_id : config.device_id;
  const next: CardConfig = { ...config, device_id: deviceId };
  if (typeof data.name === "string" && data.name) next.name = data.name;
  else delete next.name;
  if (data.confirm === true) next.confirm = true;
  else delete next.confirm;
  if (next.device_id !== config.device_id) delete next.entities;
  return next;
}
