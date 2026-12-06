/** Static data from the Home Connect API: drink programs, their option fields and enum option values. */
import { ENUM_PREFIX, PROGRAM_PREFIX, type EnumField, type OptionField } from "./keys";

const enumList = (type: string, values: string[]) =>
  values.map((v) => `${ENUM_PREFIX}${type}_${v}`);

export const ENUM_VALUES: Record<EnumField, readonly string[]> = {
  bean_amount: enumList("bean_amount", [
    "very_mild",
    "mild",
    "mild_plus",
    "normal",
    "normal_plus",
    "strong",
    "strong_plus",
    "very_strong",
    "very_strong_plus",
    "extra_strong",
    "double_shot",
    "double_shot_plus",
    "double_shot_plus_plus",
    "triple_shot",
    "triple_shot_plus",
    "coffee_ground",
  ]),
  coffee_temperature: enumList("coffee_temperature", [
    "88_c",
    "90_c",
    "92_c",
    "94_c",
    "95_c",
    "96_c",
    "98_c",
  ]),
  bean_container_selection: enumList("bean_container_selection", ["right", "left"]),
  flow_rate: enumList("flow_rate", ["normal", "intense", "intense_plus"]),
  coffee_milk_ratio: enumList(
    "coffee_milk_ratio",
    [10, 20, 25, 30, 40, 50, 55, 60, 65, 67, 70, 75, 80, 85, 90].map((n) => `${n}_percent`),
  ),
  hot_water_temperature: enumList("hot_water_temperature", [
    "white_tea",
    "green_tea",
    "black_tea",
    "50_c",
    "55_c",
    "60_c",
    "65_c",
    "70_c",
    "75_c",
    "80_c",
    "85_c",
    "90_c",
    "95_c",
    "97_c",
    "122_f",
    "131_f",
    "140_f",
    "149_f",
    "158_f",
    "167_f",
    "176_f",
    "185_f",
    "194_f",
    "203_f",
    "max",
  ]),
};

export interface CatalogProgram {
  key: string;
  options: readonly OptionField[];
}

const COFFEE: readonly OptionField[] = [
  "bean_amount",
  "fill_quantity",
  "coffee_temperature",
  "bean_container_selection",
  "flow_rate",
  "multiple_beverages",
];
const MILK_COFFEE: readonly OptionField[] = [...COFFEE, "coffee_milk_ratio"];

const COFFEE_PROGRAMS = [
  "beverage_ristretto",
  "beverage_espresso",
  "beverage_espresso_doppio",
  "beverage_coffee",
  "beverage_x_l_coffee",
  "beverage_caffe_grande",
  "beverage_coffee_pot",
  "coffee_world_verlaengerter",
  "coffee_world_doppio",
  "coffee_world_americano",
  "coffee_world_red_eye",
  "coffee_world_black_eye",
  "coffee_world_dead_eye",
  "coffee_world_cold_brew",
  "coffee_world_slow_brew",
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `my_coffee_my_coffee_${n}`),
];
const MILK_COFFEE_PROGRAMS = [
  "beverage_espresso_macchiato",
  "beverage_cappuccino",
  "beverage_latte_macchiato",
  "beverage_caffe_latte",
  "coffee_world_kleiner_brauner",
  "coffee_world_grosser_brauner",
  "coffee_world_verlaengerter_braun",
  "coffee_world_wiener_melange",
  "coffee_world_flat_white",
  "coffee_world_cortado",
  "coffee_world_cafe_cortado",
  "coffee_world_cafe_con_leche",
  "coffee_world_cafe_au_lait",
  "coffee_world_kaapi",
  "coffee_world_koffie_verkeerd",
  "coffee_world_galao",
  "coffee_world_garoto",
  "coffee_world_cold_brew_macchiato",
];

export const CATALOG: readonly CatalogProgram[] = [
  ...COFFEE_PROGRAMS.map((k) => ({ key: PROGRAM_PREFIX + k, options: COFFEE })),
  ...MILK_COFFEE_PROGRAMS.map((k) => ({ key: PROGRAM_PREFIX + k, options: MILK_COFFEE })),
  { key: PROGRAM_PREFIX + "beverage_milk_froth", options: ["fill_quantity"] },
  { key: PROGRAM_PREFIX + "beverage_warm_milk", options: ["fill_quantity"] },
  {
    key: PROGRAM_PREFIX + "beverage_hot_water",
    options: ["fill_quantity", "hot_water_temperature"],
  },
];

export function catalogEntry(key: string): CatalogProgram | undefined {
  return CATALOG.find((p) => p.key === key);
}
