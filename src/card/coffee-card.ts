import { LitElement, html, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { CARD_TAG, EDITOR_TAG } from "../constants";
import {
  coffeeMachineDevices,
  discoverEntities,
  type DiscoveredEntities,
} from "../home-connect/discovery";
import { NOTICES_NEEDING_CONFIRMATION, type Notice } from "../home-connect/keys";
import { loadProgramLabels, programLabel } from "../home-connect/labels";
import { deriveMachineState, type MachineState } from "../home-connect/machine-state";
import {
  availablePrograms,
  isProgramAvailable,
  type AvailablePrograms,
} from "../home-connect/programs";
import { startFavorite } from "../home-connect/start-favorite";
import { t, type StringKey } from "../i18n/localize";
import type { CardConfig, FavoriteConfig } from "../types/config";
import type { HomeAssistant } from "../types/home-assistant";
import { cardStyles } from "./coffee-card.styles";

/**
 * The machine refuses to switch on while it waits for a confirmation that Home Connect does not
 * report (e.g. "keep the milk tank cool" after switching off), so this error is the only hint.
 */
const POWER_STATE_NOT_WRITABLE = /InvalidSettingState|PowerState currently not available/;

/** Home Assistant rejects service calls with plain objects as well as Errors. */
function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error && "message" in error) return String(error.message);
  return String(error);
}

/** Text key for a failed service call, fixed or chosen by Home Assistant's error message. */
type FailureText = StringKey | ((message: string) => StringKey);

@customElement(CARD_TAG)
export class CoffeeCard extends LitElement {
  static override styles = cardStyles;

  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private _config?: CardConfig;
  /** Index of the favorite whose start request is in flight. */
  @state() private _pendingIndex?: number;
  /** Index of the favorite waiting for the user's confirmation. */
  @state() private _confirmIndex?: number;
  @state() private _error?: string;
  // Derived from `hass` and the config once per update.
  private _entities?: DiscoveredEntities;
  private _machine?: MachineState;
  private _programs?: AvailablePrograms;

  setConfig(config: CardConfig): void {
    if (!config?.device_id) throw new Error(t(undefined, "error.no_device"));
    this._config = { ...config, favorites: config.favorites ?? [] };
    this._confirmIndex = undefined;
  }

  getCardSize(): number {
    return 2 + Math.ceil(this._favorites.length / 2);
  }

  static getConfigElement(): HTMLElement {
    return document.createElement(EDITOR_TAG);
  }

  static getStubConfig(hass: HomeAssistant): Partial<CardConfig> {
    return { device_id: coffeeMachineDevices(hass)[0] ?? "", favorites: [] };
  }

  private get _favorites(): FavoriteConfig[] {
    return this._config?.favorites ?? [];
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has("hass") && changed.get("hass") === undefined && this.hass) {
      void loadProgramLabels(this.hass).then(() => this.requestUpdate());
    }
    if (!this.hass || !this._config) return;
    this._entities = discoverEntities(this.hass, this._config.device_id, this._config.entities);
    this._programs = availablePrograms(this.hass, this._entities);
    const previousKind = this._machine?.kind;
    this._machine = deriveMachineState(this.hass, this._entities);
    if (previousKind !== undefined && previousKind !== this._machine.kind) {
      this._error = undefined;
      this._confirmIndex = undefined;
    }
  }

  private _t(key: StringKey, vars?: Record<string, string>): string {
    return t(this.hass, key, vars);
  }

  private _isSupported(favorite: FavoriteConfig): boolean {
    return !this._programs || isProgramAvailable(this._programs, favorite.program);
  }

  private _canStart(favorite: FavoriteConfig): boolean {
    return (
      this._machine?.kind === "ready" &&
      this._pendingIndex === undefined &&
      this._isSupported(favorite)
    );
  }

  protected override render() {
    if (!this.hass || !this._config || !this._entities || !this._machine) return nothing;
    const device = this.hass.devices[this._config.device_id];
    const title = this._config.name ?? device?.name_by_user ?? device?.name ?? "Home Connect";

    if (Object.keys(this._entities.roles).length === 0) {
      return html`<ha-card>
        <div class="header">
          <ha-icon icon="mdi:coffee-maker"></ha-icon>
          <span class="title">${title}</span>
        </div>
        <div class="config-warning">${this._t("error.no_entities")}</div>
      </ha-card>`;
    }

    const machine = this._machine;
    return html`<ha-card>
      ${this._renderHeader(title, machine)}
      ${
        machine.kind === "blocked" && machine.reason !== "notice"
          ? html`<div class="reason">${this._t(`reason.${machine.reason}`)}</div>`
          : nothing
      }
      ${machine.notices.map((notice) => this._renderNotice(notice))} ${this._renderBody(machine)}
      ${this._error ? html`<div class="error">${this._error}</div>` : nothing}
    </ha-card>`;
  }

  private _renderHeader(title: string, machine: MachineState) {
    const canPowerOff =
      !!this._entities!.roles.power && ["warming", "ready", "blocked"].includes(machine.kind);
    return html`<div class="header">
      <ha-icon icon="mdi:coffee-maker"></ha-icon>
      <span class="title">${title}</span>
      <span class="state ${machine.kind}">${this._t(`state.${machine.kind}`)}</span>
      ${
        canPowerOff
          ? html`<button
              class="power-off"
              title=${this._t("action.power_off")}
              aria-label=${this._t("action.power_off")}
              @click=${this._powerOff}
            >
              <ha-icon icon="mdi:power"></ha-icon>
            </button>`
          : nothing
      }
    </div>`;
  }

  private _renderNotice(notice: Notice) {
    return html`<div class="notice">
      <ha-icon icon="mdi:alert-outline"></ha-icon>
      <span>
        ${this._t(`notice.${notice}`)}
        ${
          NOTICES_NEEDING_CONFIRMATION.includes(notice)
            ? html`<span class="notice-hint">${this._t("notice.confirm_hint")}</span>`
            : nothing
        }
      </span>
    </div>`;
  }

  private _renderBody(machine: MachineState) {
    if (machine.kind === "unavailable") return nothing;
    if (machine.kind === "off") {
      return this._entities!.roles.power
        ? html`<div class="actions">
            <button class="power-on" @click=${this._powerOn}>
              <ha-icon icon="mdi:power"></ha-icon>${this._t("action.power_on")}
            </button>
          </div>`
        : nothing;
    }
    // Wrapper element: a template must not start with a binding (happy-dom renders nothing).
    return html`<div>
      ${
        machine.kind === "brewing"
          ? this._renderActivity(machine.activeProgram, machine.progress, true)
          : nothing
      }
      ${
        machine.kind === "warming" && machine.progress !== undefined
          ? this._renderActivity(undefined, machine.progress, false)
          : nothing
      }
      ${machine.kind === "ready" ? this._renderConfirm() : nothing} ${this._renderFavorites()}
    </div>`;
  }

  /** Running program: name, progress bar and (while brewing) the stop button. */
  private _renderActivity(
    program: string | undefined,
    progress: number | undefined,
    canStop: boolean,
  ) {
    const width = progress === undefined ? undefined : Math.max(0, Math.min(100, progress));
    return html`<div class="activity">
      ${program ? html`<span class="program">${programLabel(this.hass!, program)}</span>` : nothing}
      ${
        width === undefined
          ? nothing
          : html`<div class="progress"><div class="bar" style="width:${width}%"></div></div>`
      }
      ${
        canStop && this._entities!.roles.stop_program
          ? html`<button class="stop" @click=${this._stopProgram}>
              ${this._t("action.stop")}
            </button>`
          : nothing
      }
    </div>`;
  }

  private _renderConfirm() {
    const favorite =
      this._confirmIndex === undefined ? undefined : this._favorites[this._confirmIndex];
    if (!favorite) return nothing;
    return html`<div class="confirm">
      <span>${this._t("confirm.question", { name: favorite.name })}</span>
      <button class="confirm-yes" @click=${this._confirmYes}>${this._t("confirm.yes")}</button>
      <button class="confirm-no" @click=${this._confirmNo}>${this._t("confirm.no")}</button>
    </div>`;
  }

  private _renderFavorites() {
    if (this._favorites.length === 0) {
      return html`<div class="hint">${this._t("favorite.none")}</div>`;
    }
    return html`<div class="favorites">
      ${this._favorites.map(
        (favorite, index) =>
          html`<button
            class="favorite ${this._pendingIndex === index ? "pending" : ""}"
            ?disabled=${!this._canStart(favorite)}
            @click=${() => this._onFavoriteClick(index)}
          >
            <ha-icon icon=${favorite.icon ?? "mdi:coffee"}></ha-icon>
            <span class="name">${favorite.name}</span>
            ${
              this._isSupported(favorite)
                ? nothing
                : html`<span class="unsupported">${this._t("favorite.unsupported")}</span>`
            }
          </button>`,
      )}
    </div>`;
  }

  private _onFavoriteClick(index: number): void {
    const favorite = this._favorites[index];
    if (!favorite || this._pendingIndex !== undefined) return;
    if (favorite.confirm ?? this._config!.confirm ?? false) this._confirmIndex = index;
    else void this._startFavorite(index);
  }

  private _confirmYes(): void {
    const index = this._confirmIndex;
    this._confirmIndex = undefined;
    if (index === undefined) return;
    const favorite = this._favorites[index];
    if (favorite && this._canStart(favorite)) void this._startFavorite(index);
  }

  private _confirmNo(): void {
    this._confirmIndex = undefined;
  }

  private async _startFavorite(index: number): Promise<void> {
    this._pendingIndex = index;
    await this._callService(
      () => startFavorite(this.hass!, this._config!.device_id, this._favorites[index]),
      "error.start_failed",
    );
    this._pendingIndex = undefined;
  }

  private _powerOn(): Promise<void> {
    return this._callEntityService("power", "switch", "turn_on", (message) =>
      POWER_STATE_NOT_WRITABLE.test(message) ? "error.power_on_blocked" : "error.power_failed",
    );
  }

  private _powerOff(): Promise<void> {
    return this._callEntityService("power", "switch", "turn_off", "error.power_failed");
  }

  private _stopProgram(): Promise<void> {
    return this._callEntityService("stop_program", "button", "press", "error.stop_failed");
  }

  private async _callEntityService(
    role: "power" | "stop_program",
    domain: string,
    service: string,
    failure: FailureText,
  ): Promise<void> {
    const entityId = this._entities?.roles[role];
    if (!entityId) return;
    await this._callService(
      () => this.hass!.callService(domain, service, { entity_id: entityId }),
      failure,
    );
  }

  /** Runs a service call; a failure is shown in the card and as a Home Assistant toast. */
  private async _callService(call: () => Promise<unknown>, failure: FailureText): Promise<void> {
    this._error = undefined;
    try {
      await call();
    } catch (error) {
      const reason = errorMessage(error);
      const key = typeof failure === "function" ? failure(reason) : failure;
      const message = this._t(key, { message: reason });
      this._error = message;
      this.dispatchEvent(
        new CustomEvent("hass-notification", {
          detail: { message },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [CARD_TAG]: CoffeeCard;
  }
}
