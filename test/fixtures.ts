import type { HomeAssistant } from "../src/types/home-assistant";
import { OPTION_PREFIX, PROGRAM_PREFIX } from "../src/home-connect/keys";

export interface FixtureEntity {
  entity_id: string;
  translation_key: string;
  state: string;
  attributes?: Record<string, any>;
  device_id?: string;
  platform?: string;
}

export type MockHass = HomeAssistant & {
  calls: { domain: string; service: string; data: any }[];
  failNextCall(message: string): void;
  holdCalls(): () => void;
};

export function makeHass(opts: {
  entities: FixtureEntity[];
  language?: string;
  devices?: HomeAssistant["devices"];
}): MockHass {
  const states: HomeAssistant["states"] = {};
  const entities: HomeAssistant["entities"] = {};
  for (const e of opts.entities) {
    states[e.entity_id] = {
      entity_id: e.entity_id,
      state: e.state,
      attributes: e.attributes ?? {},
    };
    entities[e.entity_id] = {
      entity_id: e.entity_id,
      translation_key: e.translation_key,
      device_id: e.device_id ?? "dev1",
      platform: e.platform ?? "home_connect",
    };
  }
  let failMessage: string | undefined;
  let gate: Promise<void> | undefined;
  const hass: MockHass = {
    states,
    entities,
    devices: opts.devices ?? { dev1: { id: "dev1", name: "Kaffeemaschine" } },
    locale: { language: opts.language ?? "en" },
    calls: [],
    async callService(domain, service, data) {
      hass.calls.push({ domain, service, data });
      if (gate) await gate;
      if (failMessage !== undefined) {
        const m = failMessage;
        failMessage = undefined;
        throw new Error(m);
      }
      return undefined;
    },
    localize: () => "",
    loadBackendTranslation: async () => undefined,
    failNextCall(message: string) {
      failMessage = message;
    },
    holdCalls() {
      let release!: () => void;
      gate = new Promise<void>((r) => (release = r));
      return () => {
        gate = undefined;
        release();
      };
    },
  };
  return hass;
}

export const programKey = (name: string) => PROGRAM_PREFIX + name;
export const optionKey = (field: string) => OPTION_PREFIX + field;
