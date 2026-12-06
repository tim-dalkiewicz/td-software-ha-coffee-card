import { css } from "lit";

export const editorStyles = css`
  .editor {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  h3 {
    margin: 16px 0 4px;
    font-weight: 500;
  }
  .favorite {
    border: 1px solid var(--divider-color);
    border-radius: 8px;
    padding: 8px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .row .name {
    flex: 1;
    cursor: pointer;
  }
  button {
    font: inherit;
    cursor: pointer;
    background: none;
    border: none;
    color: var(--primary-text-color);
    padding: 4px 6px;
  }
  button[disabled] {
    opacity: 0.3;
    cursor: default;
  }
  .favorite-add {
    align-self: flex-start;
    color: var(--primary-color);
  }
  ha-form {
    display: block;
    margin-top: 8px;
  }
`;
