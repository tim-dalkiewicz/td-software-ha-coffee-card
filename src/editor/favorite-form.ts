/** The editor's favorite form: converting a favorite to and from form data, and its schema. */
import { catalogEntry } from "../home-connect/catalog";
import type { DiscoveredEntities } from "../home-connect/discovery";
import { OPTION_PREFIX, type EnumField } from "../home-connect/keys";
import { enumValueLabel, programLabel } from "../home-connect/labels";
import { availablePrograms, enumValues, fillQuantityRange } from "../home-connect/programs";
import type { FavoriteConfig, OptionValue } from "../types/config";
import type { HomeAssistant } from "../types/home-assistant";
import type { FormData, FormSchema, SelectOption } from "./form-types";

const asString = (value: unknown): string => (typeof value === "string" ? value : "");

/** Form data of a favorite: options appear as fields without their key prefix. */
export function favoriteToFormData(favorite: FavoriteConfig): FormData {
  const data: FormData = { name: favorite.name, program: favorite.program };
  if (favorite.icon !== undefined) data.icon = favorite.icon;
  if (favorite.confirm !== undefined) data.confirm = favorite.confirm;
  for (const [key, value] of Object.entries(favorite.options ?? {})) {
    if (key.startsWith(OPTION_PREFIX)) data[key.slice(OPTION_PREFIX.length)] = value;
  }
  return data;
}

/**
 * Favorite from form data. For catalog programs only their options are kept and empty ones
 * dropped. The form shows no option fields for other programs, so their options are kept
 * from `previous` as long as the program stays the same.
 */
export function formDataToFavorite(data: FormData, previous?: FavoriteConfig): FavoriteConfig {
  const program = asString(data.program);
  const favorite: FavoriteConfig = { name: asString(data.name), program };
  const entry = catalogEntry(program);
  if (entry) {
    const options: Record<string, OptionValue> = {};
    for (const field of entry.options) {
      const value = data[field];
      if (value !== undefined && value !== null && value !== "") {
        options[OPTION_PREFIX + field] = value as OptionValue;
      }
    }
    if (Object.keys(options).length > 0) favorite.options = options;
  } else if (previous?.program === program && previous.options) {
    favorite.options = previous.options;
  }
  const icon = asString(data.icon);
  if (icon) favorite.icon = icon;
  // Only "true" is stored: an unchecked box inherits the card-level setting.
  if (data.confirm === true) favorite.confirm = true;
  return favorite;
}

/** Drink programs; programs from the static catalog get `unconfirmedSuffix` appended. */
export function programOptions(
  hass: HomeAssistant,
  entities: DiscoveredEntities,
  unconfirmedSuffix: string,
): SelectOption[] {
  const programs = availablePrograms(hass, entities);
  const suffix = programs.live ? "" : ` ${unconfirmedSuffix}`;
  return programs.keys.map((key) => ({ value: key, label: programLabel(hass, key) + suffix }));
}

export function favoriteSchema(
  hass: HomeAssistant,
  entities: DiscoveredEntities,
  favorite: FavoriteConfig,
  programs: SelectOption[],
): FormSchema[] {
  const schema: FormSchema[] = [
    { name: "name", required: true, selector: { text: {} } },
    {
      name: "program",
      required: true,
      selector: { select: { mode: "dropdown", options: programs } },
    },
    { name: "icon", selector: { icon: {} } },
    { name: "confirm", selector: { boolean: {} } },
  ];
  for (const field of catalogEntry(favorite.program)?.options ?? []) {
    if (field === "fill_quantity") {
      const range = fillQuantityRange(hass, entities, favorite.program);
      schema.push({
        name: field,
        selector: { number: { ...range, mode: "box", unit_of_measurement: "ml" } },
      });
    } else if (field === "multiple_beverages") {
      schema.push({ name: field, selector: { boolean: {} } });
    } else {
      schema.push({
        name: field,
        selector: { select: enumSelect(hass, entities, field, favorite) },
      });
    }
  }
  return schema;
}

function enumSelect(
  hass: HomeAssistant,
  entities: DiscoveredEntities,
  field: EnumField,
  favorite: FavoriteConfig,
) {
  const options = enumValues(hass, entities, field, favorite.program).map((value) => ({
    value,
    label: enumValueLabel(hass, field, value),
  }));
  return { mode: "dropdown", options };
}
