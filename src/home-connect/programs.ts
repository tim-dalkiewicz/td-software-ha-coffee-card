import type { HomeAssistant } from "../types/home-assistant";
import { CATALOG, ENUM_VALUES } from "./catalog";
import type { DiscoveredEntities } from "./discovery";
import {
  CLEANING_PROGRAM_PREFIX,
  OPTION_ENTITY_ROLE,
  PROGRAM_PREFIX,
  type EnumField,
} from "./keys";

/** A drink program, as opposed to a cleaning/rinsing program or no program at all. */
export function isBeverageProgram(program: string | undefined): program is string {
  return (
    !!program && program.startsWith(PROGRAM_PREFIX) && !program.startsWith(CLEANING_PROGRAM_PREFIX)
  );
}

/** The string entries of a select entity's `options` attribute, if it has one. */
function selectOptions(hass: HomeAssistant, entityId: string | undefined): string[] | undefined {
  const options = entityId ? hass.states[entityId]?.attributes.options : undefined;
  return Array.isArray(options)
    ? options.filter((o): o is string => typeof o === "string")
    : undefined;
}

export interface AvailablePrograms {
  keys: string[];
  /** True when the machine reported its programs; otherwise `keys` is the static catalog. */
  live: boolean;
}

export function availablePrograms(
  hass: HomeAssistant,
  entities: DiscoveredEntities,
): AvailablePrograms {
  const reported = new Set<string>();
  for (const role of ["selected_program", "active_program"] as const) {
    selectOptions(hass, entities.roles[role])
      ?.filter(isBeverageProgram)
      .forEach((program) => reported.add(program));
  }
  if (reported.size > 0) return { keys: [...reported], live: true };
  return { keys: CATALOG.map((p) => p.key), live: false };
}

export function isProgramAvailable(programs: AvailablePrograms, program: string): boolean {
  return !programs.live || programs.keys.includes(program);
}

/**
 * Live option constraints from Home Assistant describe the program currently selected
 * on the machine, so they only apply to `program` when that program is the selected one.
 */
function liveConstraintsApply(
  hass: HomeAssistant,
  entities: DiscoveredEntities,
  program: string,
): boolean {
  const selected = entities.roles.selected_program;
  return !!selected && hass.states[selected]?.state === program;
}

/** Allowed values of an enum option for `program`: the machine's if known, else the API's. */
export function enumValues(
  hass: HomeAssistant,
  entities: DiscoveredEntities,
  field: EnumField,
  program: string,
): readonly string[] {
  if (liveConstraintsApply(hass, entities, program)) {
    const live = selectOptions(hass, entities.roles[OPTION_ENTITY_ROLE[field]]);
    if (live && live.length > 0) return live;
  }
  return ENUM_VALUES[field];
}

/** Allowed fill quantity (ml) for `program`: the machine's if known, else the API's. */
export function fillQuantityRange(
  hass: HomeAssistant,
  entities: DiscoveredEntities,
  program: string,
): { min: number; max: number; step: number } {
  const entityId = liveConstraintsApply(hass, entities, program)
    ? entities.roles[OPTION_ENTITY_ROLE.fill_quantity]
    : undefined;
  const attributes = entityId ? hass.states[entityId]?.attributes : undefined;
  const numberOr = (value: unknown, fallback: number) =>
    typeof value === "number" ? value : fallback;
  return {
    min: numberOr(attributes?.min, 0),
    max: numberOr(attributes?.max, 500),
    step: numberOr(attributes?.step, 5),
  };
}
