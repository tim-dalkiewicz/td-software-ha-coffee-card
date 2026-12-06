import { startFavorite } from "../../src/home-connect/start-favorite";
import { makeHass, optionKey, programKey } from "../fixtures";

describe("startFavorite", () => {
  it("selects and starts the program with its options in one call", async () => {
    const hass = makeHass({ entities: [] });
    await startFavorite(hass, "dev1", {
      name: "Café Crema",
      program: programKey("beverage_coffee"),
      options: { [optionKey("fill_quantity")]: 150, [optionKey("multiple_beverages")]: false },
    });
    expect(hass.calls).toEqual([
      {
        domain: "home_connect",
        service: "set_program_and_options",
        data: {
          device_id: "dev1",
          affects_to: "active_program",
          program: programKey("beverage_coffee"),
          [optionKey("fill_quantity")]: 150,
          [optionKey("multiple_beverages")]: false,
        },
      },
    ]);
  });

  it("leaves out empty option values from hand-written YAML", async () => {
    const hass = makeHass({ entities: [] });
    await startFavorite(hass, "dev1", {
      name: "x",
      program: programKey("beverage_coffee"),
      options: { [optionKey("bean_amount")]: "" },
    });
    expect(hass.calls[0].data).not.toHaveProperty(optionKey("bean_amount"));
  });

  it("passes Home Assistant's error on", async () => {
    const hass = makeHass({ entities: [] });
    hass.failNextCall("Remote start not allowed");
    await expect(
      startFavorite(hass, "dev1", { name: "x", program: programKey("beverage_coffee") }),
    ).rejects.toThrow("Remote start not allowed");
  });
});
