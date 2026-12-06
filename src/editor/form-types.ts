/** Data and schema shapes of Home Assistant's `ha-form`. */
export type FormData = Record<string, unknown>;
export type FormSchema = Record<string, unknown>;
export interface SelectOption {
  value: string;
  label: string;
}
