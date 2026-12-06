/**
 * Keys of Home Assistant's `home_connect` integration that the card relies on:
 * entity translation keys, program/option value prefixes and the groups built from them.
 */

export const PLATFORM = "home_connect";

export const PROGRAM_PREFIX = "consumer_products_coffee_maker_program_";
export const CLEANING_PROGRAM_PREFIX = `${PROGRAM_PREFIX}cleaning_modes_`;
export const OPTION_PREFIX = "consumer_products_coffee_maker_option_";
export const ENUM_PREFIX = "consumer_products_coffee_maker_enum_type_";

/** Option fields of a drink program, i.e. option keys without {@link OPTION_PREFIX}. */
export type OptionField =
  | "bean_amount"
  | "fill_quantity"
  | "coffee_temperature"
  | "bean_container_selection"
  | "flow_rate"
  | "multiple_beverages"
  | "coffee_milk_ratio"
  | "hot_water_temperature";

/** Option fields whose values are enum keys (selects). */
export type EnumField = Exclude<OptionField, "fill_quantity" | "multiple_beverages">;

/**
 * Entity role (translation key) of each option's entity.
 * Only `bean_container_selection` → `bean_container` differs from the field name.
 */
export const OPTION_ENTITY_ROLE = {
  bean_amount: "bean_amount",
  fill_quantity: "fill_quantity",
  coffee_temperature: "coffee_temperature",
  bean_container_selection: "bean_container",
  flow_rate: "flow_rate",
  coffee_milk_ratio: "coffee_milk_ratio",
  hot_water_temperature: "hot_water_temperature",
} as const satisfies Partial<Record<OptionField, string>>;

/** Entities the card uses, by translation key. */
export const ENTITY_ROLES = [
  "operation_state",
  "power",
  "active_program",
  "selected_program",
  "program_progress",
  "remote_start",
  "stop_program",
  ...Object.values(OPTION_ENTITY_ROLE),
] as const;
export type EntityRole = (typeof ENTITY_ROLES)[number];

/** Notices that stop the machine from brewing. */
export const BLOCKING_NOTICES = [
  "water_tank_empty",
  "bean_container_empty",
  "drip_tray_full",
] as const;
export type BlockingNotice = (typeof BLOCKING_NOTICES)[number];

/** Notice sensors (entities with the states present / confirmed / off). */
export const NOTICES = [
  ...BLOCKING_NOTICES,
  "keep_milk_tank_cool",
  "descaling_in_20_cups",
  "descaling_in_15_cups",
  "descaling_in_10_cups",
  "descaling_in_5_cups",
  "device_should_be_descaled",
  "device_descaling_overdue",
  "device_descaling_blockage",
  "device_should_be_cleaned",
  "device_cleaning_overdue",
  "calc_n_clean_in20cups",
  "calc_n_clean_in15cups",
  "calc_n_clean_in10cups",
  "calc_n_clean_in5cups",
  "device_should_be_calc_n_cleaned",
  "device_calc_n_clean_overdue",
  "device_calc_n_clean_blockage",
] as const;
export type Notice = (typeof NOTICES)[number];

/** Notices the machine waits on until the user confirms them. Home Assistant cannot confirm them. */
export const NOTICES_NEEDING_CONFIRMATION: readonly Notice[] = ["keep_milk_tank_cool"];

/** Beverage counter sensors. */
export const COUNTERS = [
  "coffee_counter",
  "powder_coffee_counter",
  "hot_water_counter",
  "hot_water_cups_counter",
  "hot_milk_counter",
  "frothy_milk_counter",
  "milk_counter",
  "coffee_and_milk_counter",
  "ristretto_espresso_counter",
] as const;

const includes = (list: readonly string[], key: string | undefined) =>
  key !== undefined && list.includes(key);

export const isEntityRole = (key: string | undefined): key is EntityRole =>
  includes(ENTITY_ROLES, key);

export const isNotice = (key: string | undefined): key is Notice => includes(NOTICES, key);

/** Translation keys that only coffee machines have; tells them apart from ovens etc. */
export const isCoffeeMachineKey = (key: string | undefined): boolean =>
  isNotice(key) || includes(COUNTERS, key) || includes(Object.values(OPTION_ENTITY_ROLE), key);
