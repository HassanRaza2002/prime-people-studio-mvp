import { clientLogos } from "./assets.js";
import { employeeNameFromFileName, firstNameFromFullName, readFileAsDataUrl } from "./domUtils.js";
import { downloadPostAsPng } from "./exportPost.js";
import { createOnboardingPostTemplate, ONBOARDING_POST_HEIGHT, ONBOARDING_POST_WIDTH } from "./OnboardingPostTemplate.js";
import { onboardingTemplateConfig } from "./templateConfig.js";

export function createOnboardingGeneratorForm(initialState = {}) {
  const state = {
    employeeImage: "",
    fullName: "",
    shortName: "",
    intro: onboardingTemplateConfig.defaultIntro,
    designation: onboardingTemplateConfig.defaultDesignation,
    clientLogo: onboardingTemplateConfig.defaultClientLogo,
    imageAdjust: { ...onboardingTemplateConfig.imageAdjust },
    typography: { ...onboardingTemplateConfig.typography },
    ...initialState,
    imageAdjust: { ...onboardingTemplateConfig.imageAdjust, ...(initialState.imageAdjust || {}) },
    typography: { ...onboardingTemplateConfig.typography, ...(initialState.typography || {}) },
  };

  const container = document.createElement("div");
  container.className = "post-generation-grid";
  container.innerHTML = `
    <section class="card form-card" aria-labelledby="onboarding-generator-title">
      <div class="card-heading">
        <div>
          <p class="eyebrow">Generator</p>
          <h2 id="onboarding-generator-title">Onboarding Post</h2>
        </div>
      </div>

      <label class="field">
        <span>Employee image</span>
        <input id="onboarding-employee-image" type="file" accept="image/*" />
      </label>

      <label class="field">
        <span>Full name</span>
        <input id="onboarding-full-name" type="text" maxlength="70" placeholder="Enter full name" value="${state.fullName}" />
      </label>

      <label class="field">
        <span>Short name / first name</span>
        <input id="onboarding-short-name" type="text" maxlength="35" placeholder="Enter short name" value="${state.shortName}" />
      </label>

      <label class="field">
        <span>Intro paragraph</span>
        <textarea id="onboarding-intro" rows="7">${state.intro}</textarea>
      </label>

      <label class="field">
        <span>Designation</span>
        <input id="onboarding-designation" type="text" maxlength="80" value="${state.designation}" />
      </label>

      <label class="field">
        <span>Client logo</span>
        <select id="onboarding-client-logo">
          ${Object.entries(clientLogos)
            .map(([key, logo]) => `<option value="${key}" ${key === state.clientLogo ? "selected" : ""}>${logo.label}</option>`)
            .join("")}
        </select>
      </label>

      <button class="secondary-button full-width-button" id="onboarding-download-button" type="button">Download PNG</button>
    </section>

    <section class="card preview-card" aria-labelledby="onboarding-preview-title">
      <div class="card-heading">
        <div>
          <p class="eyebrow">Live preview</p>
          <h2 id="onboarding-preview-title">Preview</h2>
        </div>
      </div>
      <div class="preview-stage">
        <div id="onboarding-post-preview" class="preview-scale"></div>
      </div>
    </section>
  `;

  const previewRoot = container.querySelector("#onboarding-post-preview");
  const renderPreview = () => {
    previewRoot.replaceChildren(createOnboardingPostTemplate(state));
  };
  const fullNameInput = container.querySelector("#onboarding-full-name");
  const shortNameInput = container.querySelector("#onboarding-short-name");

  container.querySelector("#onboarding-employee-image").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    state.employeeImage = file ? await readFileAsDataUrl(file) : "";
    const derivedName = file ? employeeNameFromFileName(file.name) : "";
    if (derivedName && !state.fullName.trim()) {
      state.fullName = derivedName;
      state.shortName = firstNameFromFullName(derivedName);
      fullNameInput.value = state.fullName;
      shortNameInput.value = state.shortName;
    }
    renderPreview();
  });

  bindTextInput(container, "#onboarding-full-name", state, "fullName", renderPreview);
  bindTextInput(container, "#onboarding-short-name", state, "shortName", renderPreview);
  bindTextInput(container, "#onboarding-intro", state, "intro", renderPreview);
  bindTextInput(container, "#onboarding-designation", state, "designation", renderPreview);
  bindTextInput(container, "#onboarding-client-logo", state, "clientLogo", renderPreview);

  container.querySelector("#onboarding-download-button").addEventListener("click", async () => {
    await downloadPostAsPng({
      node: previewRoot.firstElementChild,
      width: ONBOARDING_POST_WIDTH,
      height: ONBOARDING_POST_HEIGHT,
      fileName: `${state.fullName || "employee"}-onboarding-post`,
    });
  });

  renderPreview();
  return container;
}

function bindTextInput(root, selector, state, key, render) {
  root.querySelector(selector).addEventListener("input", (event) => {
    state[key] = event.target.value;
    render();
  });
}
