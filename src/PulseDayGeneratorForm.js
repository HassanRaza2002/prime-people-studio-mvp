import { pulseDayActivityIcons, pulseDayFoodIcons } from "./assets.js";
import { assetSelectorHtml } from "./AssetSelector.js";
import { readFileAsDataUrl } from "./domUtils.js";
import { downloadPostAsPng } from "./exportPost.js";
import { createPulseDayPostTemplate, PULSE_DAY_POST_HEIGHT, PULSE_DAY_POST_WIDTH } from "./PulseDayPostTemplate.js";
import { pulseDayTemplateConfig } from "./templateConfig.js";

export function createPulseDayGeneratorForm(initialState = {}) {
  const state = { ...pulseDayTemplateConfig.defaults, ...initialState };

  const container = document.createElement("div");
  container.className = "post-generation-grid";
  container.innerHTML = `
    <section class="card form-card" aria-labelledby="pulse-day-generator-title">
      <div class="card-heading">
        <div>
          <p class="eyebrow">Generator</p>
          <h2 id="pulse-day-generator-title">Pulse Day Post</h2>
        </div>
      </div>

      <div class="form-section">
        <p class="form-section-title">Basic Content</p>
        ${textField("pulse-section-title-input", "Section title", state.sectionTitle)}
        ${textareaField("pulse-description-input", "Description paragraph", state.description, 4)}
        ${textField("pulse-time-input", "Time text", state.timeText)}
      </div>

      <div class="form-section">
        <p class="form-section-title">Activity Block</p>
        ${assetSelectorHtml({
          id: "pulse-activity-icon-input",
          label: "Activity icon",
          options: pulseDayActivityIcons,
          selectedValue: state.activityIcon,
        })}
        <button class="tertiary-button compact-upload-button" id="pulse-activity-icon-upload" type="button">Upload activity icon</button>
        <input id="pulse-activity-icon-file" type="file" accept="image/*" hidden />
        ${textField("pulse-activity-description-input", "Activity description", state.activityDescription)}
      </div>

      <div class="form-section">
        <p class="form-section-title">Food Block</p>
        ${assetSelectorHtml({
          id: "pulse-food-icon-input",
          label: "Food icon",
          options: pulseDayFoodIcons,
          selectedValue: state.foodIcon,
        })}
        <button class="tertiary-button compact-upload-button" id="pulse-food-icon-upload" type="button">Upload food icon</button>
        <input id="pulse-food-icon-file" type="file" accept="image/*" hidden />
        ${textField("pulse-food-description-input", "Food description", state.foodDescription)}
      </div>

      <button class="secondary-button full-width-button" id="pulse-download-button" type="button">Download PNG</button>
    </section>

    <section class="card preview-card" aria-labelledby="pulse-preview-title">
      <div class="card-heading">
        <div>
          <p class="eyebrow">Live preview</p>
          <h2 id="pulse-preview-title">Preview</h2>
        </div>
      </div>
      <div class="preview-stage">
        <div id="pulse-day-post-preview" class="preview-scale"></div>
      </div>
    </section>
  `;

  const previewRoot = container.querySelector("#pulse-day-post-preview");
  const renderPreview = () => {
    previewRoot.replaceChildren(createPulseDayPostTemplate(state));
  };

  bindInput(container, "#pulse-section-title-input", state, "sectionTitle", renderPreview);
  bindInput(container, "#pulse-description-input", state, "description", renderPreview);
  bindInput(container, "#pulse-time-input", state, "timeText", renderPreview);
  bindInput(container, "#pulse-activity-icon-input", state, "activityIcon", () => {
    state.activityIconSrc = "";
    renderPreview();
  });
  bindInput(container, "#pulse-activity-description-input", state, "activityDescription", renderPreview);
  bindInput(container, "#pulse-food-icon-input", state, "foodIcon", () => {
    state.foodIconSrc = "";
    renderPreview();
  });
  bindInput(container, "#pulse-food-description-input", state, "foodDescription", renderPreview);

  bindCustomIconUpload(container, {
    button: "#pulse-activity-icon-upload",
    input: "#pulse-activity-icon-file",
    state,
    key: "activityIconSrc",
    render: renderPreview,
  });
  bindCustomIconUpload(container, {
    button: "#pulse-food-icon-upload",
    input: "#pulse-food-icon-file",
    state,
    key: "foodIconSrc",
    render: renderPreview,
  });

  container.querySelector("#pulse-download-button").addEventListener("click", async () => {
    await downloadPostAsPng({
      node: previewRoot.firstElementChild,
      width: PULSE_DAY_POST_WIDTH,
      height: PULSE_DAY_POST_HEIGHT,
      fileName: "pulse-day-post",
    });
  });

  renderPreview();
  return container;
}

function textField(id, label, value) {
  return `
    <label class="field">
      <span>${label}</span>
      <input id="${id}" type="text" value="${value}" />
    </label>
  `;
}

function textareaField(id, label, value, rows) {
  return `
    <label class="field">
      <span>${label}</span>
      <textarea id="${id}" rows="${rows}">${value}</textarea>
    </label>
  `;
}

function bindInput(root, selector, state, key, render) {
  root.querySelector(selector).addEventListener("input", (event) => {
    state[key] = event.target.value;
    render();
  });
}

function bindCustomIconUpload(root, { button, input, state, key, render }) {
  const buttonNode = root.querySelector(button);
  const inputNode = root.querySelector(input);
  buttonNode.addEventListener("click", () => inputNode.click());
  inputNode.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    state[key] = await readFileAsDataUrl(file);
    inputNode.value = "";
    render();
  });
}
