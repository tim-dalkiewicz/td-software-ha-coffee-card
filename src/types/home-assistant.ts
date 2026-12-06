/** The parts of Home Assistant's frontend `hass` object that the card uses. */

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
}

export interface HassEntityRegistryEntry {
  entity_id: string;
  device_id?: string;
  platform?: string;
  translation_key?: string;
}

export interface HassDevice {
  id: string;
  name?: string | null;
  name_by_user?: string | null;
}

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  entities: Record<string, HassEntityRegistryEntry>;
  devices: Record<string, HassDevice>;
  locale: { language: string };
  callService(domain: string, service: string, data?: Record<string, unknown>): Promise<unknown>;
  localize(key: string, ...args: unknown[]): string;
  loadBackendTranslation(category: string, integration?: string): Promise<unknown>;
}
