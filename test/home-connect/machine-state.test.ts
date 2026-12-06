import { discoverEntities } from "../../src/home-connect/discovery";
import { deriveMachineState } from "../../src/home-connect/machine-state";
import { makeHass, type FixtureEntity, programKey } from "../fixtures";

function state(entities: FixtureEntity[]) {
  const hass = makeHass({ entities });
  return deriveMachineState(hass, discoverEntities(hass, "dev1"));
}
const op = (s: string): FixtureEntity => ({
  entity_id: "sensor.op",
  translation_key: "operation_state",
  state: s,
});
const power = (s: string): FixtureEntity => ({
  entity_id: "switch.power",
  translation_key: "power",
  state: s,
});
const active = (s: string): FixtureEntity => ({
  entity_id: "select.active",
  translation_key: "active_program",
  state: s,
});
const notice = (key: string, s: string): FixtureEntity => ({
  entity_id: `sensor.${key}`,
  translation_key: key,
  state: s,
});

describe("deriveMachineState", () => {
  it("is unavailable without a known operation state", () => {
    expect(state([power("on")]).kind).toBe("unavailable");
    expect(state([op("unavailable"), power("on")]).kind).toBe("unavailable");
    expect(state([op("unknown")]).kind).toBe("unavailable");
  });

  it("is off when the power switch is off", () => {
    expect(state([op("ready"), power("off")]).kind).toBe("off");
  });

  it("is off when inactive and there is no power switch", () => {
    expect(state([op("inactive")]).kind).toBe("off");
  });

  it("is warming while a cleaning program runs", () => {
    expect(
      state([op("run"), power("on"), active(programKey("cleaning_modes_appliance_on_rinsing"))])
        .kind,
    ).toBe("warming");
  });

  it("is brewing while a drink program runs, with program and progress", () => {
    const s = state([
      op("run"),
      power("on"),
      active(programKey("beverage_coffee")),
      { entity_id: "sensor.progress", translation_key: "program_progress", state: "40" },
    ]);
    expect(s).toMatchObject({
      kind: "brewing",
      activeProgram: programKey("beverage_coffee"),
      progress: 40,
    });
  });

  it("is warming during the rinse after power-on (no drink program), with progress", () => {
    const s = state([
      op("run"),
      power("on"),
      active("unknown"),
      { entity_id: "sensor.progress", translation_key: "program_progress", state: "25" },
    ]);
    expect(s).toMatchObject({ kind: "warming", progress: 25 });
  });

  it("is brewing while running when there is no active program entity", () => {
    expect(state([op("run"), power("on")]).kind).toBe("brewing");
  });

  it("is warming when inactive but switched on", () => {
    expect(state([op("inactive"), power("on")]).kind).toBe("warming");
  });

  it("is blocked when the machine requires action or reports an error", () => {
    expect(state([op("actionrequired"), power("on")])).toMatchObject({
      kind: "blocked",
      reason: "action_required",
    });
    expect(state([op("error"), power("on")])).toMatchObject({ kind: "blocked", reason: "error" });
  });

  it("is blocked by a blocking notice such as an empty water tank", () => {
    const s = state([
      op("ready"),
      power("on"),
      notice("drip_tray_full", "present"),
      notice("water_tank_empty", "present"),
    ]);
    expect(s).toMatchObject({ kind: "blocked", reason: "notice" });
    expect(s.notices).toEqual(["drip_tray_full", "water_tank_empty"]);
  });

  it("is blocked when remote start is off", () => {
    const s = state([
      op("ready"),
      power("on"),
      { entity_id: "binary_sensor.rs", translation_key: "remote_start", state: "off" },
    ]);
    expect(s).toMatchObject({ kind: "blocked", reason: "remote_start_off" });
  });

  it("is ready when ready or finished", () => {
    expect(state([op("ready"), power("on")]).kind).toBe("ready");
    expect(state([op("finished"), power("on")]).kind).toBe("ready");
  });

  it("is ready without the optional entities", () => {
    expect(state([op("ready")]).kind).toBe("ready");
  });

  it("has no progress when the progress sensor is unknown", () => {
    const s = state([
      op("run"),
      active(programKey("beverage_espresso")),
      { entity_id: "sensor.progress", translation_key: "program_progress", state: "unknown" },
    ]);
    expect(s).toEqual({
      kind: "brewing",
      activeProgram: programKey("beverage_espresso"),
      progress: undefined,
      notices: [],
    });
  });

  it("lists only present notices, not confirmed or off ones", () => {
    const s = state([
      op("ready"),
      notice("keep_milk_tank_cool", "present"),
      notice("device_should_be_descaled", "confirmed"),
      notice("descaling_in_5_cups", "off"),
    ]);
    expect(s.notices).toEqual(["keep_milk_tank_cool"]);
    expect(s.kind).toBe("ready");
  });
});
