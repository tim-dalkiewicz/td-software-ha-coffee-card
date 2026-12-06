/** Display names of programs and option values: Home Assistant's translations, else humanized keys. */
import type { HomeAssistant } from "../types/home-assistant";
import { ENUM_PREFIX, OPTION_ENTITY_ROLE, PLATFORM, PROGRAM_PREFIX, type EnumField } from "./keys";

/** Loads Home Assistant's translated program and option names. */
export async function loadProgramLabels(hass: HomeAssistant): Promise<void> {
  try {
    await hass.loadBackendTranslation("selector", PLATFORM);
  } catch {
    // Labels fall back to humanized keys.
  }
}

const titleCase = (text: string) =>
  text
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

export function humanizeProgram(program: string): string {
  let name = program.startsWith(PROGRAM_PREFIX) ? program.slice(PROGRAM_PREFIX.length) : program;
  const category = ["beverage_", "coffee_world_", "my_coffee_"].find((c) => name.startsWith(c));
  if (category) name = name.slice(category.length);
  return titleCase(name);
}

export function humanizeEnumValue(field: EnumField, value: string): string {
  const prefix = `${ENUM_PREFIX}${field}_`;
  return titleCase(value.startsWith(prefix) ? value.slice(prefix.length) : value);
}

// hass.localize() returns "" for unknown keys, hence `||` below.

export function programLabel(hass: HomeAssistant, program: string): string {
  return (
    hass.localize(`component.${PLATFORM}.selector.programs.options.${program}`) ||
    humanizeProgram(program)
  );
}

export function enumValueLabel(hass: HomeAssistant, field: EnumField, value: string): string {
  const role = OPTION_ENTITY_ROLE[field];
  return (
    hass.localize(`component.${PLATFORM}.selector.${role}.options.${value}`) ||
    humanizeEnumValue(field, value)
  );
}
