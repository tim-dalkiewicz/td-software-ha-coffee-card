import { coffeeMachineDevices, discoverEntities } from "../../src/home-connect/discovery";
import { makeHass, programKey, type FixtureEntity } from "../fixtures";

describe("discoverEntities", () => {
  it("maps roles by translation_key for the selected device only", () => {
    const hass = makeHass({
      entities: [
        { entity_id: "sensor.kaffee_status", translation_key: "operation_state", state: "ready" },
        { entity_id: "switch.kaffee_power", translation_key: "power", state: "on" },
        {
          entity_id: "sensor.other",
          translation_key: "operation_state",
          state: "ready",
          device_id: "dev2",
        },
        {
          entity_id: "sensor.foreign",
          translation_key: "operation_state",
          state: "ready",
          platform: "miele",
        },
      ],
    });
    const entities = discoverEntities(hass, "dev1");
    expect(entities.roles.operation_state).toBe("sensor.kaffee_status");
    expect(entities.roles.power).toBe("switch.kaffee_power");
  });

  it("collects notice sensors", () => {
    const hass = makeHass({
      entities: [
        { entity_id: "sensor.tank", translation_key: "water_tank_empty", state: "off" },
        { entity_id: "sensor.tray", translation_key: "drip_tray_full", state: "present" },
      ],
    });
    const entities = discoverEntities(hass, "dev1");
    expect(entities.notices).toEqual(
      expect.arrayContaining([
        { key: "water_tank_empty", entityId: "sensor.tank" },
        { key: "drip_tray_full", entityId: "sensor.tray" },
      ]),
    );
    expect(entities.notices).toHaveLength(2);
  });

  it("override wins over discovery", () => {
    const hass = makeHass({
      entities: [
        { entity_id: "sensor.kaffee_status", translation_key: "operation_state", state: "ready" },
      ],
    });
    const entities = discoverEntities(hass, "dev1", { operation_state: "sensor.x" });
    expect(entities.roles.operation_state).toBe("sensor.x");
  });

  it("returns empty roles for unknown device", () => {
    const hass = makeHass({
      entities: [
        { entity_id: "sensor.kaffee_status", translation_key: "operation_state", state: "ready" },
      ],
    });
    const entities = discoverEntities(hass, "nope");
    expect(entities.roles).toEqual({});
    expect(entities.notices).toEqual([]);
  });
});

describe("coffeeMachineDevices", () => {
  const oven: FixtureEntity[] = [
    {
      entity_id: "sensor.oven_op",
      translation_key: "operation_state",
      state: "ready",
      device_id: "oven",
    },
    {
      entity_id: "select.oven_sel",
      translation_key: "selected_program",
      state: "unknown",
      attributes: { options: ["cooking_oven_program_heating_mode_hot_air"] },
      device_id: "oven",
    },
  ];

  it("keeps devices with coffee programs and drops the oven", () => {
    const hass = makeHass({
      entities: [
        ...oven,
        {
          entity_id: "select.cm_sel",
          translation_key: "selected_program",
          state: "unknown",
          attributes: { options: [programKey("beverage_espresso")] },
          device_id: "cm",
        },
      ],
    });
    expect(coffeeMachineDevices(hass)).toEqual(["cm"]);
  });

  it("recognises a coffee machine by coffee-only entities such as counters", () => {
    const hass = makeHass({
      entities: [
        ...oven,
        {
          entity_id: "sensor.cm_cups",
          translation_key: "coffee_counter",
          state: "12",
          device_id: "cm",
        },
      ],
    });
    expect(coffeeMachineDevices(hass)).toEqual(["cm"]);
  });

  it("ignores entities of other integrations", () => {
    const hass = makeHass({
      entities: [
        {
          entity_id: "sensor.x",
          translation_key: "coffee_counter",
          state: "1",
          device_id: "x",
          platform: "other",
        },
      ],
    });
    expect(coffeeMachineDevices(hass)).toEqual([]);
  });
});
