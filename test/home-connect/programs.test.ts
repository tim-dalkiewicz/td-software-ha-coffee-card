import { discoverEntities } from "../../src/home-connect/discovery";
import { CATALOG, ENUM_VALUES } from "../../src/home-connect/catalog";
import { programLabel } from "../../src/home-connect/labels";
import { availablePrograms, enumValues } from "../../src/home-connect/programs";
import { makeHass, programKey } from "../fixtures";

describe("programs", () => {
  it("availablePrograms prefers live options and drops cleaning programs", () => {
    const hass = makeHass({
      entities: [
        {
          entity_id: "select.sel",
          translation_key: "selected_program",
          state: "unknown",
          attributes: {
            options: [programKey("beverage_coffee"), programKey("cleaning_modes_descale")],
          },
        },
      ],
    });
    expect(availablePrograms(hass, discoverEntities(hass, "dev1"))).toEqual({
      keys: [programKey("beverage_coffee")],
      live: true,
    });
  });

  it("availablePrograms falls back to catalog", () => {
    const hass = makeHass({ entities: [] });
    const r = availablePrograms(hass, discoverEntities(hass, "dev1"));
    expect(r.live).toBe(false);
    expect(r.keys).toContain(programKey("beverage_espresso"));
    expect(r.keys).toContain(programKey("my_coffee_my_coffee_8"));
  });

  it("programLabel uses HA translation when present", () => {
    const hass = makeHass({ entities: [] });
    hass.localize = (k: string) =>
      k === "component.home_connect.selector.programs.options." + programKey("beverage_coffee")
        ? "Kaffee"
        : "";
    expect(programLabel(hass, programKey("beverage_coffee"))).toBe("Kaffee");
  });

  it("programLabel falls back to humanized key", () => {
    const hass = makeHass({ entities: [] });
    expect(programLabel(hass, programKey("beverage_espresso_doppio"))).toBe("Espresso Doppio");
    expect(programLabel(hass, programKey("coffee_world_flat_white"))).toBe("Flat White");
    expect(programLabel(hass, programKey("my_coffee_my_coffee_3"))).toBe("My Coffee 3");
  });

  it("the catalog lists 44 distinct drink programs", () => {
    expect(CATALOG).toHaveLength(44);
    expect(new Set(CATALOG.map((p) => p.key)).size).toBe(44);
  });

  it("hot water gets hot water options, milk froth only fill quantity", () => {
    const optionsOf = (name: string) => CATALOG.find((p) => p.key === programKey(name))!.options;
    expect(optionsOf("beverage_hot_water")).toEqual(["fill_quantity", "hot_water_temperature"]);
    expect(optionsOf("beverage_milk_froth")).toEqual(["fill_quantity"]);
    expect(optionsOf("beverage_cappuccino")).toContain("coffee_milk_ratio");
    expect(optionsOf("beverage_coffee")).not.toContain("coffee_milk_ratio");
  });

  it("enumValues uses the machine's live values only for the selected program", () => {
    const left = "consumer_products_coffee_maker_enum_type_bean_container_selection_left";
    const hass = makeHass({
      entities: [
        {
          entity_id: "select.sel",
          translation_key: "selected_program",
          state: programKey("beverage_coffee"),
        },
        {
          entity_id: "select.bc",
          translation_key: "bean_container",
          state: left,
          attributes: { options: [left] },
        },
      ],
    });
    const entities = discoverEntities(hass, "dev1");
    expect(
      enumValues(hass, entities, "bean_container_selection", programKey("beverage_coffee")),
    ).toEqual([left]);
    expect(
      enumValues(hass, entities, "bean_container_selection", programKey("beverage_espresso")),
    ).toBe(ENUM_VALUES.bean_container_selection);
    expect(enumValues(hass, entities, "flow_rate", programKey("beverage_coffee"))).toBe(
      ENUM_VALUES.flow_rate,
    );
  });

  it("enum value lists match the integration's spelling", () => {
    expect(ENUM_VALUES.bean_amount).toContain(
      "consumer_products_coffee_maker_enum_type_bean_amount_double_shot_plus_plus",
    );
    expect(ENUM_VALUES.coffee_temperature).toContain(
      "consumer_products_coffee_maker_enum_type_coffee_temperature_88_c",
    );
    expect(ENUM_VALUES.coffee_milk_ratio).toContain(
      "consumer_products_coffee_maker_enum_type_coffee_milk_ratio_67_percent",
    );
    expect(ENUM_VALUES.hot_water_temperature).toContain(
      "consumer_products_coffee_maker_enum_type_hot_water_temperature_white_tea",
    );
    expect(ENUM_VALUES.hot_water_temperature).toContain(
      "consumer_products_coffee_maker_enum_type_hot_water_temperature_122_f",
    );
    expect(ENUM_VALUES.hot_water_temperature).toHaveLength(25);
    expect(ENUM_VALUES.bean_amount).toHaveLength(16);
  });
});
