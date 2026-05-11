import { downloadPostAsPng } from "./exportPost.js";
import { buildEmailBannerHtml, createEmailBannerTemplate, EMAIL_BANNER_HEIGHT, EMAIL_BANNER_WIDTH } from "./EmailBannerTemplate.js";
import { emailBannerTemplateConfig } from "./templateConfig.js";

export function createEmailBannerGeneratorForm(initialState = {}) {
  const state = { ...emailBannerTemplateConfig.defaults, ...initialState };
  const container = document.createElement("div");
  container.className = "post-generation-grid";
  container.innerHTML = `
    <section class="card form-card" aria-labelledby="email-banner-generator-title">
      <div class="card-heading"><div><p class="eyebrow">Generator</p><h2 id="email-banner-generator-title">Email Banner</h2></div></div>
      <label class="field"><span>Banner heading</span><input id="email-banner-heading" type="text" maxlength="80" value="${state.heading}" /></label>
      <div class="button-row">
        <button class="secondary-button" id="email-banner-copy-button" type="button">Copy Banner</button>
        <button class="secondary-button" id="email-banner-download-button" type="button">Download PNG</button>
      </div>
    </section>
    <section class="card preview-card" aria-labelledby="email-banner-preview-title">
      <div class="card-heading"><div><p class="eyebrow">Live preview</p><h2 id="email-banner-preview-title">Preview</h2></div></div>
      <div class="preview-stage"><div id="email-banner-preview" class="preview-scale email-banner-preview-scale"></div></div>
    </section>
  `;

  const previewRoot = container.querySelector("#email-banner-preview");
  const renderPreview = () => previewRoot.replaceChildren(createEmailBannerTemplate(state));

  container.querySelector("#email-banner-heading").addEventListener("input", (event) => {
    state.heading = event.target.value;
    renderPreview();
  });
  container.querySelector("#email-banner-download-button").addEventListener("click", () =>
    downloadPostAsPng({
      node: previewRoot.firstElementChild,
      width: EMAIL_BANNER_WIDTH,
      height: EMAIL_BANNER_HEIGHT,
      fileName: `${state.heading || "email"}-banner`,
    })
  );
  container.querySelector("#email-banner-copy-button").addEventListener("click", () => copyEmailBanner(state));

  renderPreview();
  return container;
}

async function copyEmailBanner(state) {
  const html = buildEmailBannerHtml(state);
  if (navigator.clipboard?.write && window.ClipboardItem) {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([state.heading], { type: "text/plain" }),
      }),
    ]);
    showCopyToast("Banner copied");
    return;
  }
  await navigator.clipboard.writeText(html);
  showCopyToast("Banner HTML copied");
}

function showCopyToast(message) {
  document.querySelector(".download-toast")?.remove();
  const toast = document.createElement("div");
  toast.className = "download-toast";
  toast.innerHTML = `<span>${message}</span><button type="button" aria-label="Dismiss message">x</button>`;
  toast.querySelector("button").addEventListener("click", () => toast.remove());
  document.body.append(toast);
}
