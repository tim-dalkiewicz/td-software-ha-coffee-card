import { discoverEntities } from "../../src/home-connect/discovery";
import {
  favoriteSchema,
  favoriteToFormData,
  formDataToFavorite,
  programOptions,
} from "../../src/editor/favorite-form";
import { makeHass, optionKey, programKey, type FixtureEntity } from "../fixtures";

const selector = (schema: Record<string, any>[], name: string) =>
  schema.find((field) => field.name === name)!.selector;

describe("favorite form data", () => {
  it("exposes options as fields without their prefix", () => {
    const favorite = {
      name: "x",
      program: programKey("beverage_coffee"),
      options: { [optionKey("fill_quantity")]: 120 },
      confirm: true,
    };
    expect(favoriteToFormData(favorite)).toEqual({
      name: "x",
      program: programKey("beverage_coffee"),
      fill_quantity: 120,
      confirm: true,
    });
  });

  it("keeps only options the chosen program supports", () => {
    const favorite = formDataToFavorite({
      name: "x",
      program: programKey("beverage_milk_froth"),
      bean_amount: "v",
      fill_quantity: 120,
    });
    expect(favorite).toEqual({
      name: "x",
      program: programKey("beverage_milk_froth"),
      options: { [optionKey("fill_quantity")]: 120 },
    });
  });

  it("drops cleared options", () => {
    const favorite = formDataToFavorite({
      name: "x",
      program: programKey("beverage_coffee"),
      fill_quantity: undefined,
    });
    expect(favorite).not.toHaveProperty("options");
  });

  it("keeps the options of a program the catalog does not know", () => {
    const previous = {
      name: "x",
      program: programKey("beverage_new_drink"),
      options: { [optionKey("fill_quantity")]: 90 },
    };
    const favorite = formDataToFavorite(
      { ...favoriteToFormData(previous), name: "renamed" },
      previous,
    );
    expect(favorite).toEqual({ ...previous, name: "renamed" });
  });

  it("drops old options when switching to a program the catalog does not know", () => {
    const previous = {
      name: "x",
      program: programKey("beverage_coffee"),
      options: { [optionKey("fill_quantity")]: 90 },
    };
    const favorite = formDataToFavorite(
      { name: "x", program: programKey("beverage_new_drink"), fill_quantity: 90 },
      previous,
    );
    expect(favorite).not.toHaveProperty("options");
  });

  it("an unchecked confirm box inherits the card setting", () => {
    const favorite = formDataToFavorite({
      name: "x",
      program: programKey("beverage_coffee"),
      confirm: false,
    });
    expect(favorite).not.toHaveProperty("confirm");
  });
});

describe("favorite form options", () => {
  it("program list comes from the machine when it reports programs", () => {
    const hass = makeHass({
      entities: [
        {
          entity_id: "select.sel",
          translation_key: "selected_program",
          state: "unknown",
          attributes: { options: [programKey("beverage_espresso")] },
        },
      ],
    });
    const options = programOptions(hass, discoverEntities(hass, "dev1"), "(unconfirmed)");
    expect(options).toEqual([{ value: programKey("beverage_espresso"), label: "Espresso" }]);
  });

  it("catalog programs are marked as unconfirmed", () => {
    const hass = makeHass({ entities: [] });
    const options = programOptions(hass, discoverEntities(hass, "dev1"), "(unconfirmed)");
    expect(options[0].label).toBe("Ristretto (unconfirmed)");
  });

  describe("value ranges", () => {
    const entities: FixtureEntity[] = [
      {
        entity_id: "select.sel",
        translation_key: "selected_program",
        state: programKey("beverage_espresso"),
      },
      {
        entity_id: "number.fq",
        translation_key: "fill_quantity",
        state: "40",
        attributes: { min: 35, max: 60, step: 5 },
      },
      {
        entity_id: "select.ba",
        translation_key: "bean_amount",
        state: "x",
        attributes: { options: ["consumer_products_coffee_maker_enum_type_bean_amount_mild"] },
      },
    ];
    const schemaFor = (program: string) => {
      const hass = makeHass({ entities });
      return favoriteSchema(hass, discoverEntities(hass, "dev1"), { name: "x", program }, []);
    };

    it("are the machine's when it has the favorite's program selected", () => {
      const schema = schemaFor(programKey("beverage_espresso"));
      expect(selector(schema, "fill_quantity").number).toMatchObject({ min: 35, max: 60 });
      expect(selector(schema, "bean_amount").select.options).toHaveLength(1);
    });

    it("are the API's when the machine has another program selected", () => {
      const schema = schemaFor(programKey("beverage_x_l_coffee"));
      expect(selector(schema, "fill_quantity").number.max).toBe(500);
      expect(selector(schema, "bean_amount").select.options).toHaveLength(16);
    });
  });
});
