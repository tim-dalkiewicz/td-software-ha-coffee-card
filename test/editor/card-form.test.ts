import { applyCardForm, deviceOptions } from "../../src/editor/card-form";
import type { CardConfig } from "../../src/types/config";
import { makeHass, programKey, type FixtureEntity } from "../fixtures";

describe("device options", () => {
  const coffeeMachine: FixtureEntity = {
    entity_id: "select.cm",
    translation_key: "selected_program",
    state: "unknown",
    attributes: { options: [programKey("beverage_espresso")] },
    device_id: "dev1",
  };
  const oven: FixtureEntity = {
    entity_id: "sensor.oven_op",
    translation_key: "operation_state",
    state: "ready",
    device_id: "oven",
  };
  const devices = {
    dev1: { id: "dev1", name: "Kaffeevollautomat" },
    oven: { id: "oven", name: "Backofen" },
  };

  it("lists only coffee machines, labelled with their names", () => {
    const hass = makeHass({ entities: [coffeeMachine, oven], devices });
    expect(deviceOptions(hass, "dev1")).toEqual([{ value: "dev1", label: "Kaffeevollautomat" }]);
  });

  it("falls back to all Home Connect devices when none looks like a coffee machine", () => {
    const hass = makeHass({ entities: [oven], devices });
    expect(deviceOptions(hass, "").map((o) => o.value)).toEqual(["oven"]);
  });

  it("keeps the configured device even if it is not recognised", () => {
    const hass = makeHass({ entities: [coffeeMachine, oven], devices });
    expect(deviceOptions(hass, "oven").map((o) => o.value)).toEqual(["dev1", "oven"]);
  });
});

describe("card form", () => {
  const config: CardConfig = {
    type: "custom:td-software-coffee-card",
    device_id: "dev1",
    name: "Kitchen",
    entities: { power: "switch.power" },
  };

  it("leaves out an empty name and an unchecked confirmation", () => {
    const next = applyCardForm(config, { device_id: "dev1", name: "", confirm: false });
    expect(next).not.toHaveProperty("name");
    expect(next).not.toHaveProperty("confirm");
  });

  it("drops entity overrides when the device changes", () => {
    expect(applyCardForm(config, { device_id: "dev1", name: "Kitchen" }).entities).toEqual({
      power: "switch.power",
    });
    expect(applyCardForm(config, { device_id: "dev2", name: "Kitchen" })).not.toHaveProperty(
      "entities",
    );
  });
});
