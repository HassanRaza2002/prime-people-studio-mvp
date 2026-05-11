import { createBirthdayPostTemplate, BIRTHDAY_POST_HEIGHT, BIRTHDAY_POST_WIDTH } from "./BirthdayPostTemplate.js";
import { bindTypographyControls, typographyControlsHtml } from "./controls.js";
import { employeeNameFromFileName, readFileAsDataUrl } from "./domUtils.js";
import { downloadPostAsPng } from "./exportPost.js";
import { birthdayTemplateConfig } from "./templateConfig.js";

export function createBirthdayGeneratorForm(initialState = {}) {
  const state = {
    employeeName: "",
    employeeImage: "",
    message: birthdayTemplateConfig.defaultMessage,
    imageAdjust: { ...birthdayTemplateConfig.imageAdjust },
    typography: { ...birthdayTemplateConfig.typography },
    ...initialState,
    imageAdjust: { ...birthdayTemplateConfig.imageAdjust, ...(initialState.imageAdjust || {}) },
    typography: { ...birthdayTemplateConfig.typography, ...(initialState.typography || {}) },
  };

  const container = document.createElement("div");
  container.className = "post-generation-grid";
  container.innerHTML = `
    <section class="card form-card" aria-labelledby="birthday-generator-title">
      <div class="card-heading">
        <div>
          <p class="eyebrow">Generator</p>
          <h2 id="birthday-generator-title">Birthday Post</h2>
        </div>
      </div>

      <label class="field">
        <span>Employee image</span>
        <input id="birthday-employee-image" type="file" accept="image/*" />
      </label>

      <label class="field">
        <span>Employee name</span>
        <input id="birthday-employee-name" type="text" maxlength="60" placeholder="Enter employee name" value="${state.employeeName}" />
      </label>

      <label class="field">
        <span>Birthday message</span>
        <textarea id="birthday-message" rows="5">${state.message}</textarea>
      </label>

      ${typographyControlsHtml("birthday", state.typography, "birthday")}

      <button class="secondary-button full-width-button" id="birthday-download-button" type="button">Download PNG</button>
    </section>

    <section class="card preview-card" aria-labelledby="birthday-preview-title">
      <div class="card-heading">
        <div>
          <p class="eyebrow">Live preview</p>
          <h2 id="birthday-preview-title">Preview</h2>
        </div>
      </div>
      <div class="preview-stage">
        <div id="birthday-post-preview" class="preview-scale"></div>
      </div>
    </section>
  `;

  const previewRoot = container.querySelector("#birthday-post-preview");
  const renderPreview = () => {
    previewRoot.replaceChildren(createBirthdayPostTemplate(state));
  };
  const nameInput = container.querySelector("#birthday-employee-name");

  nameInput.addEventListener("input", (event) => {
    state.employeeName = event.target.value;
    renderPreview();
  });

  container.querySelector("#birthday-message").addEventListener("input", (event) => {
    state.message = event.target.value;
    renderPreview();
  });

  container.querySelector("#birthday-employee-image").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    state.employeeImage = file ? await readFileAsDataUrl(file) : "";
    const derivedName = file ? employeeNameFromFileName(file.name) : "";
    if (derivedName && !state.employeeName.trim()) {
      state.employeeName = derivedName;
      nameInput.value = derivedName;
    }
    renderPreview();
  });

  bindTypographyControls(container, "birthday", state, renderPreview);

  container.querySelector("#birthday-download-button").addEventListener("click", async () => {
    await downloadPostAsPng({
      node: previewRoot.firstElementChild,
      width: BIRTHDAY_POST_WIDTH,
      height: BIRTHDAY_POST_HEIGHT,
      fileName: `${state.employeeName || "employee"}-birthday-post`,
    });
  });

  renderPreview();
  return container;
}
