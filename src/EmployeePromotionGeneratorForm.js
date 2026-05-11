import { employeeNameFromFileName, readFileAsDataUrl } from "./domUtils.js";
import { downloadPostAsPng } from "./exportPost.js";
import { createEmployeePromotionPostTemplate, PROMOTION_POST_HEIGHT, PROMOTION_POST_WIDTH } from "./EmployeePromotionPostTemplate.js";
import { promotionTemplateConfig } from "./templateConfig.js";

export function createEmployeePromotionGeneratorForm(initialState = {}) {
  const state = {
    ...promotionTemplateConfig.defaults,
    employeeImage: "",
    imageAdjust: { ...promotionTemplateConfig.imageAdjust },
    ...initialState,
    imageAdjust: { ...promotionTemplateConfig.imageAdjust, ...(initialState.imageAdjust || {}) },
  };

  const container = document.createElement("div");
  container.className = "post-generation-grid";
  container.innerHTML = `
    <section class="card form-card" aria-labelledby="promotion-generator-title">
      <div class="card-heading"><div><p class="eyebrow">Generator</p><h2 id="promotion-generator-title">Employee Promotion</h2></div></div>
      <label class="field"><span>Employee image</span><input id="promotion-employee-image" type="file" accept="image/*" /></label>
      <label class="field"><span>Employee name</span><input id="promotion-employee-name" type="text" maxlength="70" value="${state.employeeName}" /></label>
      <label class="field"><span>New designation</span><input id="promotion-new-designation" type="text" maxlength="90" value="${state.newDesignation}" /></label>
      <label class="field"><span>Old designation</span><input id="promotion-old-designation" type="text" maxlength="90" value="${state.oldDesignation}" /></label>
      <button class="secondary-button full-width-button" id="promotion-download-button" type="button">Download PNG</button>
    </section>
    <section class="card preview-card" aria-labelledby="promotion-preview-title">
      <div class="card-heading"><div><p class="eyebrow">Live preview</p><h2 id="promotion-preview-title">Preview</h2></div></div>
      <div class="preview-stage"><div id="promotion-post-preview" class="preview-scale"></div></div>
    </section>
  `;

  const previewRoot = container.querySelector("#promotion-post-preview");
  const renderPreview = () => {
    previewRoot.replaceChildren(createEmployeePromotionPostTemplate(state));
  };

  const nameInput = container.querySelector("#promotion-employee-name");
  nameInput.addEventListener("input", (event) => {
    state.employeeName = event.target.value;
    renderPreview();
  });
  container.querySelector("#promotion-new-designation").addEventListener("input", (event) => {
    state.newDesignation = event.target.value;
    renderPreview();
  });
  container.querySelector("#promotion-old-designation").addEventListener("input", (event) => {
    state.oldDesignation = event.target.value;
    renderPreview();
  });
  container.querySelector("#promotion-employee-image").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    state.employeeImage = file ? await readFileAsDataUrl(file) : "";
    const derivedName = file ? employeeNameFromFileName(file.name) : "";
    if (derivedName && (!state.employeeName.trim() || state.employeeName === promotionTemplateConfig.defaults.employeeName)) {
      state.employeeName = derivedName;
      nameInput.value = derivedName;
    }
    renderPreview();
  });

  container.querySelector("#promotion-download-button").addEventListener("click", () =>
    downloadPostAsPng({
      node: previewRoot.firstElementChild,
      width: PROMOTION_POST_WIDTH,
      height: PROMOTION_POST_HEIGHT,
      fileName: `${state.employeeName || "employee"}-promotion-post`,
    })
  );

  renderPreview();
  return container;
}
