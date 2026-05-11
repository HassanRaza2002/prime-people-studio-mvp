import { readFileAsDataUrl } from "./domUtils.js";
import { downloadPostAsPng } from "./exportPost.js";
import { createProfilePhotoTemplate, PROFILE_PHOTO_HEIGHT, PROFILE_PHOTO_WIDTH } from "./ProfilePhotoTemplate.js";
import { profilePhotoTemplateConfig } from "./templateConfig.js";

export function createProfilePhotoGeneratorForm(initialState = {}) {
  const state = {
    employeeImage: "",
    imageAdjust: { ...profilePhotoTemplateConfig.imageAdjust },
    ...initialState,
    imageAdjust: { ...profilePhotoTemplateConfig.imageAdjust, ...(initialState.imageAdjust || {}) },
  };
  const container = document.createElement("div");
  container.className = "post-generation-grid";
  container.innerHTML = `
    <section class="card form-card" aria-labelledby="profile-photo-generator-title">
      <div class="card-heading"><div><p class="eyebrow">Generator</p><h2 id="profile-photo-generator-title">Profile Photo</h2></div></div>
      <label class="field"><span>Employee image</span><input id="profile-photo-image" type="file" accept="image/*" /></label>
      <button class="secondary-button full-width-button" id="profile-photo-download-button" type="button">Download PNG</button>
    </section>
    <section class="card preview-card" aria-labelledby="profile-photo-preview-title">
      <div class="card-heading"><div><p class="eyebrow">Live preview</p><h2 id="profile-photo-preview-title">Preview</h2></div></div>
      <div class="preview-stage"><div id="profile-photo-preview" class="preview-scale profile-photo-preview-scale"></div></div>
    </section>
  `;

  const previewRoot = container.querySelector("#profile-photo-preview");
  const renderPreview = () => {
    previewRoot.replaceChildren(createProfilePhotoTemplate(state));
  };

  container.querySelector("#profile-photo-image").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    state.employeeImage = file ? await readFileAsDataUrl(file) : "";
    renderPreview();
  });
  container.querySelector("#profile-photo-download-button").addEventListener("click", () =>
    downloadPostAsPng({
      node: previewRoot.firstElementChild,
      width: PROFILE_PHOTO_WIDTH,
      height: PROFILE_PHOTO_HEIGHT,
      fileName: "profile-photo",
    })
  );

  renderPreview();
  return container;
}
