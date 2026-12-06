import { LitElement, html, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { EDITOR_TAG } from "../constants";
import { discoverEntities, type DiscoveredEntities } from "../home-connect/discovery";
import { loadProgramLabels, programLabel } from "../home-connect/labels";
import { isStringKey, t, type StringKey } from "../i18n/localize";
import type { CardConfig, FavoriteConfig } from "../types/config";
import type { HomeAssistant } from "../types/home-assistant";
import { applyCardForm, cardSchema, cardToFormData, deviceOptions } from "./card-form";
import { editorStyles } from "./coffee-card-editor.styles";
import {
  favoriteSchema,
  favoriteToFormData,
  formDataToFavorite,
  programOptions,
} from "./favorite-form";
import type { FormData } from "./form-types";

type FormChange = CustomEvent<{ value: FormData }>;

@customElement(EDITOR_TAG)
export class CoffeeCardEditor extends LitElement {
  static override styles = editorStyles;

  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private _config?: CardConfig;
  /** Index of the favorite whose form is open. */
  @state() private _expandedIndex?: number;
  private _entities?: DiscoveredEntities;

  setConfig(config: CardConfig): void {
    this._config = { ...config, favorites: config.favorites ?? [] };
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has("hass") && changed.get("hass") === undefined && this.hass) {
      void loadProgramLabels(this.hass).then(() => this.requestUpdate());
    }
    if (this.hass && this._config) {
      this._entities = discoverEntities(this.hass, this._config.device_id, this._config.entities);
    }
  }

  private _t(key: StringKey): string {
    return t(this.hass, key);
  }

  /** Label of a form field from `editor.<form>.<field>`; unknown fields show their name. */
  private _fieldLabel(form: "card" | "favorite", field: string): string {
    const key = `editor.${form}.${field}`;
    return isStringKey(key) ? this._t(key) : field;
  }

  private get _favorites(): FavoriteConfig[] {
    return this._config?.favorites ?? [];
  }

  private _emit(config: CardConfig): void {
    this._config = config;
    this.dispatchEvent(
      new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }),
    );
  }

  private _setFavorites(favorites: FavoriteConfig[]): void {
    this._emit({ ...this._config!, favorites });
  }

  private _programOptions() {
    return programOptions(this.hass!, this._entities!, this._t("editor.unconfirmed"));
  }

  private _addFavorite(): void {
    const program = this._programOptions()[0]?.value;
    if (!program) return;
    this._setFavorites([...this._favorites, { name: programLabel(this.hass!, program), program }]);
    this._expandedIndex = this._favorites.length - 1;
  }

  private _deleteFavorite(index: number): void {
    this._setFavorites(this._favorites.filter((_, i) => i !== index));
    this._expandedIndex = undefined;
  }

  private _moveFavorite(index: number, direction: -1 | 1): void {
    const target = index + direction;
    const favorites = [...this._favorites];
    if (target < 0 || target >= favorites.length) return;
    [favorites[index], favorites[target]] = [favorites[target], favorites[index]];
    this._setFavorites(favorites);
    if (this._expandedIndex === index) this._expandedIndex = target;
  }

  private _updateFavorite(index: number, data: FormData): void {
    const favorites = [...this._favorites];
    favorites[index] = formDataToFavorite(data, favorites[index]);
    this._setFavorites(favorites);
  }

  private _toggleExpanded(index: number): void {
    this._expandedIndex = this._expandedIndex === index ? undefined : index;
  }

  protected override render() {
    if (!this.hass || !this._config) return nothing;
    return html`<div class="editor">
      <ha-form
        .hass=${this.hass}
        .data=${cardToFormData(this._config)}
        .schema=${cardSchema(deviceOptions(this.hass, this._config.device_id))}
        .computeLabel=${(field: { name: string }) => this._fieldLabel("card", field.name)}
        @value-changed=${(e: FormChange) => {
          e.stopPropagation();
          this._emit(applyCardForm(this._config!, e.detail.value));
        }}
      ></ha-form>
      <h3>${this._t("editor.favorites")}</h3>
      ${this._favorites.map((favorite, index) => this._renderFavorite(favorite, index))}
      <button class="favorite-add" @click=${this._addFavorite}>+ ${this._t("editor.add")}</button>
    </div>`;
  }

  private _renderFavorite(favorite: FavoriteConfig, index: number) {
    return html`<div class="favorite">
      <div class="row">
        <ha-icon icon=${favorite.icon ?? "mdi:coffee"}></ha-icon>
        <span class="name" @click=${() => this._toggleExpanded(index)}>${favorite.name}</span>
        <button
          class="favorite-edit"
          title=${this._t("editor.edit")}
          @click=${() => this._toggleExpanded(index)}
        >
          ✎
        </button>
        <button
          class="favorite-up"
          title=${this._t("editor.up")}
          ?disabled=${index === 0}
          @click=${() => this._moveFavorite(index, -1)}
        >
          ▲
        </button>
        <button
          class="favorite-down"
          title=${this._t("editor.down")}
          ?disabled=${index === this._favorites.length - 1}
          @click=${() => this._moveFavorite(index, 1)}
        >
          ▼
        </button>
        <button
          class="favorite-delete"
          title=${this._t("editor.delete")}
          @click=${() => this._deleteFavorite(index)}
        >
          ✕
        </button>
      </div>
      ${this._expandedIndex === index ? this._renderFavoriteForm(favorite, index) : nothing}
    </div>`;
  }

  private _renderFavoriteForm(favorite: FavoriteConfig, index: number) {
    return html`<ha-form
      class="favorite-form"
      .hass=${this.hass}
      .data=${favoriteToFormData(favorite)}
      .schema=${favoriteSchema(this.hass!, this._entities!, favorite, this._programOptions())}
      .computeLabel=${(field: { name: string }) => this._fieldLabel("favorite", field.name)}
      @value-changed=${(e: FormChange) => {
        e.stopPropagation();
        this._updateFavorite(index, e.detail.value);
      }}
    ></ha-form>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [EDITOR_TAG]: CoffeeCardEditor;
  }
}
