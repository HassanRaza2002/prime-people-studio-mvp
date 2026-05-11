export function assetSelectorHtml({ id, label, options, selectedValue }) {
  return `
    <label class="field">
      <span>${label}</span>
      <select id="${id}">
        ${options
          .map((option) => `<option value="${option.value}" ${option.value === selectedValue ? "selected" : ""}>${option.label}</option>`)
          .join("")}
      </select>
    </label>
  `;
}
