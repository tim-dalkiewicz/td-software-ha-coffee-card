import { css } from "lit";

export const cardStyles = css`
  ha-card {
    padding: 16px;
  }
  .header {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .title {
    font-size: 1.2em;
    font-weight: 500;
    flex: 1;
  }
  .state {
    color: var(--secondary-text-color);
    font-size: 0.9em;
  }
  .state.ready {
    color: var(--success-color, var(--primary-color));
  }
  .state.blocked {
    color: var(--warning-color);
  }
  .reason,
  .notice {
    margin-top: 8px;
    color: var(--warning-color);
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.9em;
  }
  .notice-hint {
    display: block;
    font-size: 0.85em;
    color: var(--secondary-text-color);
  }
  .error {
    margin-top: 8px;
    color: var(--error-color);
    font-size: 0.9em;
  }
  .config-warning {
    margin-top: 8px;
    color: var(--warning-color);
  }
  .hint {
    margin-top: 12px;
    color: var(--secondary-text-color);
    font-size: 0.9em;
  }
  .favorites {
    margin-top: 12px;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 8px;
  }
  button {
    font: inherit;
    cursor: pointer;
    border-radius: 12px;
    border: none;
  }
  .favorite,
  .power-on {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 12px 8px;
    background: var(--secondary-background-color);
    color: var(--primary-text-color);
  }
  .favorite:not([disabled]):hover {
    background: var(--primary-color);
    color: var(--text-primary-color);
  }
  .favorite[disabled] {
    opacity: 0.45;
    cursor: default;
  }
  .favorite.pending {
    opacity: 0.7;
  }
  .favorite .unsupported {
    font-size: 0.75em;
    color: var(--secondary-text-color);
  }
  .actions {
    margin-top: 12px;
    display: flex;
  }
  .power-on {
    flex: 1;
    flex-direction: row;
    justify-content: center;
    background: var(--primary-color);
    color: var(--text-primary-color);
  }
  .activity {
    margin-top: 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .program {
    font-weight: 500;
  }
  .progress {
    height: 6px;
    border-radius: 3px;
    background: var(--divider-color);
    overflow: hidden;
  }
  .bar {
    height: 100%;
    background: var(--primary-color);
  }
  .power-off {
    display: flex;
    padding: 4px;
    background: none;
    color: var(--secondary-text-color);
    border-radius: 50%;
  }
  .power-off:hover {
    color: var(--primary-text-color);
    background: var(--secondary-background-color);
  }
  .stop,
  .confirm-no {
    align-self: flex-start;
    padding: 6px 12px;
    background: var(--secondary-background-color);
    color: var(--primary-text-color);
  }
  .confirm {
    margin-top: 12px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .confirm span {
    flex: 1 1 100%;
  }
  .confirm-yes {
    padding: 6px 12px;
    background: var(--primary-color);
    color: var(--text-primary-color);
  }
`;
