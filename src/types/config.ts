import type { EntityRole } from "../home-connect/keys";

export type OptionValue = string | number | boolean;

export interface FavoriteConfig {
  name: string;
  program: string;
  /** Full option keys (with prefix) as used by `home_connect.set_program_and_options`. */
  options?: Record<string, OptionValue>;
  confirm?: boolean;
  icon?: string;
}

export interface CardConfig {
  type: string;
  device_id: string;
  name?: string;
  confirm?: boolean;
  favorites?: FavoriteConfig[];
  entities?: Partial<Record<EntityRole, string>>;
}
