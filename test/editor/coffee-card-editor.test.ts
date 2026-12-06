import "../../src/editor/coffee-card-editor";
import type { CardConfig, FavoriteConfig } from "../../src/types/config";
import { makeHass, optionKey, programKey } from "../fixtures";

async function mount(config: Partial<CardConfig>) {
  const el = document.createElement("td-software-coffee-card-editor");
  el.hass = makeHass({ entities: [] });
  el.setConfig({ type: "custom:td-software-coffee-card", device_id: "dev1", ...config });
  document.body.appendChild(el);
  await el.updateComplete;
  const emitted: CardConfig[] = [];
  el.addEventListener("config-changed", (e) => emitted.push((e as CustomEvent).detail.config));
  const $$ = (selector: string) => [...el.shadowRoot!.querySelectorAll<HTMLElement>(selector)];
  const click = async (selector: string, index = 0) => {
    $$(selector)[index].click();
    await el.updateComplete;
  };
  return { el, $$, click, last: () => emitted[emitted.length - 1] };
}

const changeForm = (form: Element, value: Record<string, unknown>) =>
  form.dispatchEvent(
    new CustomEvent("value-changed", { detail: { value }, bubbles: true, composed: true }),
  );

const named = (...names: string[]): FavoriteConfig[] =>
  names.map((name) => ({ name, program: programKey("beverage_coffee") }));

afterEach(() => (document.body.innerHTML = ""));

describe("coffee card editor – favorites list", () => {
  it("adding a favorite uses the first available drink and opens its form", async () => {
    const { $$, click, last } = await mount({ favorites: [] });
    await click(".favorite-add");
    expect(last().favorites).toEqual([
      { name: "Ristretto", program: programKey("beverage_ristretto") },
    ]);
    expect($$(".favorite-form")).toHaveLength(1);
  });

  it("moves and deletes favorites", async () => {
    const { click, last } = await mount({ favorites: named("a", "b", "c") });
    await click(".favorite-up", 2);
    expect(last().favorites!.map((f) => f.name)).toEqual(["a", "c", "b"]);
    await click(".favorite-down", 0);
    expect(last().favorites!.map((f) => f.name)).toEqual(["c", "a", "b"]);
    await click(".favorite-delete", 1);
    expect(last().favorites!.map((f) => f.name)).toEqual(["c", "b"]);
  });

  it("editing a favorite's form updates that favorite", async () => {
    const { $$, click, last } = await mount({ favorites: named("a", "b") });
    await click(".favorite-edit", 1);
    changeForm($$(".favorite-form")[0], {
      name: "Crema",
      program: programKey("beverage_coffee"),
      fill_quantity: 150,
    });
    expect(last().favorites![1]).toEqual({
      name: "Crema",
      program: programKey("beverage_coffee"),
      options: { [optionKey("fill_quantity")]: 150 },
    });
  });

  it("changing a favorite's drink drops options the new drink does not support", async () => {
    const { $$, click, last } = await mount({
      favorites: [
        {
          name: "a",
          program: programKey("beverage_coffee"),
          options: { [optionKey("bean_amount")]: "strong", [optionKey("fill_quantity")]: 120 },
        },
      ],
    });
    await click(".favorite-edit");
    changeForm($$(".favorite-form")[0], {
      name: "a",
      program: programKey("beverage_milk_froth"),
      bean_amount: "strong",
      fill_quantity: 120,
    });
    expect(last().favorites![0].options).toEqual({ [optionKey("fill_quantity")]: 120 });
  });
});

describe("coffee card editor – card settings", () => {
  it("emits the merged config", async () => {
    const { $$, last } = await mount({ favorites: [] });
    changeForm($$("ha-form")[0], { device_id: "dev2", name: "Küche", confirm: true });
    expect(last()).toMatchObject({
      device_id: "dev2",
      name: "Küche",
      confirm: true,
      favorites: [],
    });
  });

  it("an empty name falls back to the device name", async () => {
    const { $$, last } = await mount({ name: "Alt" });
    changeForm($$("ha-form")[0], { device_id: "dev1", name: "", confirm: false });
    expect(last()).not.toHaveProperty("name");
  });

  it("form events do not escape the editor", async () => {
    const { $$ } = await mount({ favorites: [] });
    let escaped = 0;
    document.body.addEventListener("value-changed", () => escaped++);
    changeForm($$("ha-form")[0], { device_id: "dev1" });
    expect(escaped).toBe(0);
  });
});
