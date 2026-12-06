import type { HomeAssistant } from "../types/home-assistant";
import type { DiscoveredEntities } from "./discovery";
import { BLOCKING_NOTICES, type Notice } from "./keys";
import { isBeverageProgram } from "./programs";

/** Why favorites are locked. `notice`: a blocking notice (e.g. water tank empty) is present. */
export type BlockReason = "notice" | "remote_start_off" | "action_required" | "error";

/** `notices`: the notices that are currently present. */
export type MachineState = { notices: Notice[] } & (
  | { kind: "unavailable" | "off" | "ready" }
  | { kind: "warming"; progress?: number }
  | { kind: "brewing"; activeProgram?: string; progress?: number }
  | { kind: "blocked"; reason: BlockReason }
);
export type MachineKind = MachineState["kind"];

const PROGRAM_RUNNING_STATES: ReadonlySet<string> = new Set([
  "run",
  "pause",
  "delayedstart",
  "aborting",
]);

function parseProgress(state: string | undefined): number | undefined {
  const value = Number(state);
  return state !== undefined && Number.isFinite(value) ? value : undefined;
}

export function deriveMachineState(
  hass: HomeAssistant,
  entities: DiscoveredEntities,
): MachineState {
  const { roles } = entities;
  const stateOf = (entityId?: string) => (entityId ? hass.states[entityId]?.state : undefined);
  const notices = entities.notices
    .filter((n) => stateOf(n.entityId) === "present")
    .map((n) => n.key);

  const operation = stateOf(roles.operation_state);
  if (operation === undefined || operation === "unavailable" || operation === "unknown") {
    return { kind: "unavailable", notices };
  }

  const isOff = roles.power ? stateOf(roles.power) === "off" : operation === "inactive";
  if (isOff) return { kind: "off", notices };

  if (PROGRAM_RUNNING_STATES.has(operation)) {
    const program = stateOf(roles.active_program);
    const beverage = isBeverageProgram(program) ? program : undefined;
    const progress = parseProgress(stateOf(roles.program_progress));
    // The rinse after power-on runs without a beverage program ("unknown" or a cleaning mode).
    if (roles.active_program && !beverage) return { kind: "warming", progress, notices };
    return { kind: "brewing", activeProgram: beverage, progress, notices };
  }

  if (operation === "inactive") return { kind: "warming", notices };
  if (operation === "actionrequired")
    return { kind: "blocked", reason: "action_required", notices };
  if (operation === "error") return { kind: "blocked", reason: "error", notices };
  if (BLOCKING_NOTICES.some((key) => notices.includes(key))) {
    return { kind: "blocked", reason: "notice", notices };
  }
  if (roles.remote_start && stateOf(roles.remote_start) === "off") {
    return { kind: "blocked", reason: "remote_start_off", notices };
  }
  return { kind: "ready", notices };
}
