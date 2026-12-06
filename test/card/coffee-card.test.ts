import { CoffeeCard } from "../../src/card/coffee-card";
import type { CardConfig } from "../../src/types/config";
import { makeHass, optionKey, programKey, type FixtureEntity } from "../fixtures";

const crema = {
  name: "Café Crema",
  program: programKey("beverage_coffee"),
  options: { [optionKey("fill_quantity")]: 150 },
};
const cappuccino = { name: "Cappuccino", program: programKey("beverage_cappuccino") };

function base(op: string, power = "on", extra: FixtureEntity[] = []): FixtureEntity[] {
  return [
    { entity_id: "sensor.op", translation_key: "operation_state", state: op },
    { entity_id: "switch.power", translation_key: "power", state: power },
    { entity_id: "button.stop", translation_key: "stop_program", state: "unknown" },
    ...extra,
  ];
}

async function mount(entities: FixtureEntity[], config: Partial<CardConfig> = {}, language = "en") {
  const hass = makeHass({ entities, language });
  const el = document.createElement("td-software-coffee-card");
  el.setConfig({
    type: "custom:td-software-coffee-card",
    device_id: "dev1",
    favorites: [crema, cappuccino],
    ...config,
  });
  el.hass = hass;
  document.body.appendChild(el);
  await el.updateComplete;
  return {
    el,
    hass,
    $: (s: string) => el.shadowRoot!.querySelector<HTMLElement>(s),
    $$: (s: string) => [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>(s)],
  };
}

const flush = async (el: CoffeeCard) => {
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
};

afterEach(() => (document.body.innerHTML = ""));

describe("coffee card – starting favorites", () => {
  it("one tap on a favorite starts it with a single service call", async () => {
    const { el, hass, $$ } = await mount(base("ready"));
    $$(".favorite")[0].click();
    await flush(el);
    expect(hass.calls).toEqual([
      {
        domain: "home_connect",
        service: "set_program_and_options",
        data: {
          device_id: "dev1",
          affects_to: "active_program",
          program: programKey("beverage_coffee"),
          consumer_products_coffee_maker_option_fill_quantity: 150,
        },
      },
    ]);
  });

  it("a second tap while starting sends no further call", async () => {
    const { el, hass, $$ } = await mount(base("ready"));
    const release = hass.holdCalls();
    $$(".favorite")[0].click();
    await el.updateComplete;
    expect($$(".favorite")[0].classList.contains("pending")).toBe(true);
    $$(".favorite")[0].click();
    $$(".favorite")[1].click();
    release();
    await flush(el);
    expect(hass.calls).toHaveLength(1);
  });

  it("a favorite the machine does not offer is locked and marked", async () => {
    const { $$ } = await mount(
      base("ready", "on", [
        {
          entity_id: "select.sel",
          translation_key: "selected_program",
          state: "unknown",
          attributes: { options: [programKey("beverage_coffee")] },
        },
      ]),
    );
    expect($$(".favorite")[0].disabled).toBe(false);
    expect($$(".favorite")[1].disabled).toBe(true);
    expect($$(".favorite")[1].textContent).toMatch(/not supported/i);
  });

  it("favorites stay enabled when the machine reports no programs", async () => {
    const { $$ } = await mount(base("ready"));
    expect($$(".favorite").every((b) => !b.disabled)).toBe(true);
  });

  it("a failed start shows the reason in the card and as a toast", async () => {
    const { el, hass, $, $$ } = await mount(base("ready"));
    const events: CustomEvent[] = [];
    el.addEventListener("hass-notification", (e) => events.push(e as CustomEvent));
    hass.failNextCall("Remote start not allowed");
    $$(".favorite")[0].click();
    await flush(el);
    expect(events).toHaveLength(1);
    expect(events[0].detail.message).toContain("Remote start not allowed");
    expect($(".error")!.textContent).toContain("Remote start not allowed");
    expect($$(".favorite")[0].classList.contains("pending")).toBe(false);
  });
});

describe("coffee card – confirmation before brewing", () => {
  it("with confirmation on, only the confirm button starts the drink", async () => {
    const { el, hass, $, $$ } = await mount(base("ready"), { confirm: true });
    $$(".favorite")[0].click();
    await el.updateComplete;
    expect(hass.calls).toHaveLength(0);
    $("button.confirm-no")!.click();
    await el.updateComplete;
    expect($("button.confirm-yes")).toBeNull();
    expect(hass.calls).toHaveLength(0);
    $$(".favorite")[0].click();
    await el.updateComplete;
    $("button.confirm-yes")!.click();
    await flush(el);
    expect(hass.calls).toHaveLength(1);
  });

  it("a favorite can ask for confirmation on its own", async () => {
    const { el, hass, $, $$ } = await mount(base("ready"), {
      favorites: [{ ...crema, confirm: true }, cappuccino],
    });
    $$(".favorite")[1].click();
    await flush(el);
    expect(hass.calls).toHaveLength(1);
    $$(".favorite")[0].click();
    await el.updateComplete;
    expect($("button.confirm-yes")).not.toBeNull();
  });

  it("the confirm prompt disappears when the machine stops being ready", async () => {
    const { el, $, $$ } = await mount(base("ready"), { confirm: true });
    $$(".favorite")[0].click();
    await el.updateComplete;
    expect($("button.confirm-yes")).not.toBeNull();
    el.hass = makeHass({
      entities: base("ready", "on", [
        { entity_id: "sensor.wt", translation_key: "water_tank_empty", state: "present" },
      ]),
    });
    await el.updateComplete;
    expect($("button.confirm-yes")).toBeNull();
  });

  it("the confirm prompt does not come back after a state change", async () => {
    const { el, $, $$ } = await mount(base("ready"), { confirm: true });
    $$(".favorite")[0].click();
    await el.updateComplete;
    el.hass = makeHass({ entities: base("run") });
    await el.updateComplete;
    el.hass = makeHass({ entities: base("ready") });
    await el.updateComplete;
    expect($("button.confirm-yes")).toBeNull();
  });
});

describe("coffee card – machine states", () => {
  it("while warming up, favorites are shown but locked", async () => {
    const { $$, $ } = await mount(base("inactive", "on"));
    expect($$(".favorite")).toHaveLength(2);
    expect($$(".favorite").every((b) => b.disabled)).toBe(true);
    expect($(".state")!.textContent).toContain("Warming");
  });

  it("the rinse after power-on shows as warming with progress and no stop button", async () => {
    const { $, $$ } = await mount(
      base("run", "on", [
        { entity_id: "select.active", translation_key: "active_program", state: "unknown" },
        { entity_id: "sensor.progress", translation_key: "program_progress", state: "30" },
      ]),
      {},
      "de",
    );
    expect($(".state")!.textContent).toContain("spült");
    expect($(".progress")).not.toBeNull();
    expect($("button.stop")).toBeNull();
    expect($$(".favorite").every((b) => b.disabled)).toBe(true);
  });

  it("while brewing, the stop button presses stop_program", async () => {
    const { el, hass, $, $$ } = await mount(
      base("run", "on", [
        {
          entity_id: "select.active",
          translation_key: "active_program",
          state: programKey("beverage_espresso"),
        },
        { entity_id: "sensor.progress", translation_key: "program_progress", state: "30" },
      ]),
    );
    expect($$(".favorite").every((b) => b.disabled)).toBe(true);
    expect($(".progress")).not.toBeNull();
    $("button.stop")!.click();
    await flush(el);
    expect(hass.calls).toEqual([
      { domain: "button", service: "press", data: { entity_id: "button.stop" } },
    ]);
  });

  it("an empty water tank locks the favorites and is named once", async () => {
    const { el, $, $$ } = await mount(
      base("ready", "on", [
        { entity_id: "sensor.wt", translation_key: "water_tank_empty", state: "present" },
      ]),
    );
    expect($$(".favorite").every((b) => b.disabled)).toBe(true);
    expect($(".reason")).toBeNull();
    expect($$(".notice")).toHaveLength(1);
    expect(el.shadowRoot!.textContent.match(/Water tank empty/g)).toHaveLength(1);
  });

  it("an unavailable machine shows no controls", async () => {
    const { $, $$ } = await mount(base("unavailable", "unavailable"));
    expect($$(".favorite")).toHaveLength(0);
    expect($("button.power-on")).toBeNull();
    expect($(".state")!.textContent).toMatch(/unavailable/i);
  });

  it("texts follow the Home Assistant language", async () => {
    const { $ } = await mount(base("ready"), {}, "de");
    expect($(".state")!.textContent).toContain("Bereit");
  });
});

describe("coffee card – power", () => {
  it("a switched-off machine only offers turning it on", async () => {
    const { el, hass, $, $$ } = await mount(base("inactive", "off"));
    expect($$(".favorite")).toHaveLength(0);
    $("button.power-on")!.click();
    await flush(el);
    expect(hass.calls).toEqual([
      { domain: "switch", service: "turn_on", data: { entity_id: "switch.power" } },
    ]);
  });

  it("a failed switch shows the reason in the card and as a toast", async () => {
    const { el, hass, $ } = await mount(base("ready"));
    const toasts: CustomEvent[] = [];
    el.addEventListener("hass-notification", (e) => toasts.push(e as CustomEvent));
    hass.failNextCall("PowerState currently not available or writable");
    $("button.power-off")!.click();
    await flush(el);
    expect($(".error")!.textContent).toContain("Could not switch the machine");
    expect(toasts[0].detail.message).toContain("PowerState currently not available");
  });

  it("a rejected power-on says the machine may be waiting for a confirmation", async () => {
    const { el, hass, $ } = await mount(base("inactive", "off"), {}, "de");
    hass.failNextCall(
      "Error turning on Kaffeevollautomat: BSH.Common.Setting.PowerState currently not available or writable (SDK.Error.InvalidSettingState)",
    );
    $("button.power-on")!.click();
    await flush(el);
    expect($(".error")!.textContent).toContain("wartet vermutlich auf eine Bestätigung");
    expect($(".error")!.textContent).toContain("Milchbehälter kühlen");
  });

  it("other power-on errors keep the generic message", async () => {
    const { el, hass, $ } = await mount(base("inactive", "off"));
    hass.failNextCall("Connection lost");
    $("button.power-on")!.click();
    await flush(el);
    expect($(".error")!.textContent).toBe("Could not switch the machine: Connection lost");
  });

  it("the power-off button turns the machine off", async () => {
    const { el, hass, $ } = await mount(base("ready"));
    $("button.power-off")!.click();
    await flush(el);
    expect(hass.calls).toEqual([
      { domain: "switch", service: "turn_off", data: { entity_id: "switch.power" } },
    ]);
  });

  it("the power-off button is offered while warming up and when blocked", async () => {
    expect((await mount(base("inactive"))).$("button.power-off")).not.toBeNull();
    expect((await mount(base("error"))).$("button.power-off")).not.toBeNull();
  });

  it("there is no power-off button when off, unavailable or without a power switch", async () => {
    expect((await mount(base("inactive", "off"))).$("button.power-off")).toBeNull();
    expect((await mount(base("unavailable", "unavailable"))).$("button.power-off")).toBeNull();
    expect(
      (
        await mount([
          { entity_id: "sensor.op", translation_key: "operation_state", state: "ready" },
        ])
      ).$("button.power-off"),
    ).toBeNull();
  });

  it("there is no power-on button without a power switch", async () => {
    const { $ } = await mount([
      { entity_id: "sensor.op", translation_key: "operation_state", state: "inactive" },
    ]);
    expect($("button.power-on")).toBeNull();
  });
});

describe("coffee card – notices", () => {
  it("keep milk tank cool says where to confirm it, even when off", async () => {
    const milk = {
      entity_id: "sensor.milk",
      translation_key: "keep_milk_tank_cool",
      state: "present",
    };
    const { $ } = await mount(base("inactive", "off", [milk]), {}, "de");
    expect($(".notice")!.textContent).toContain("Milchbehälter kühl halten");
    expect($(".notice .notice-hint")!.textContent).toContain(
      "an der Maschine oder in der Home Connect App bestätigen",
    );
  });

  it("other notices carry no confirm hint", async () => {
    const descale = {
      entity_id: "sensor.d",
      translation_key: "descaling_in_10_cups",
      state: "present",
    };
    const { $ } = await mount(base("ready", "on", [descale]));
    expect($(".notice")).not.toBeNull();
    expect($(".notice .notice-hint")).toBeNull();
  });
});

describe("coffee card – configuration", () => {
  it("a config without device is rejected", () => {
    const el = document.createElement("td-software-coffee-card");
    expect(() => el.setConfig({ type: "x" } as CardConfig)).toThrow();
  });

  it("a device without Home Connect entities shows a warning", async () => {
    const { $ } = await mount([]);
    expect($(".config-warning")).not.toBeNull();
  });

  it("picks the coffee machine, not another Home Connect device", async () => {
    const hass = makeHass({
      entities: [
        {
          entity_id: "sensor.oven_op",
          translation_key: "operation_state",
          state: "ready",
          device_id: "oven",
        },
        {
          entity_id: "sensor.cm_op",
          translation_key: "operation_state",
          state: "ready",
          device_id: "cm",
        },
        {
          entity_id: "sensor.cm_cups",
          translation_key: "coffee_counter",
          state: "3",
          device_id: "cm",
        },
      ],
    });
    expect(CoffeeCard.getStubConfig(hass).device_id).toBe("cm");
  });
});
