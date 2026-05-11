import { downloadPostAsPng } from "./exportPost.js";
import { createClientFeedbackPostTemplate, CLIENT_FEEDBACK_POST_HEIGHT, CLIENT_FEEDBACK_POST_WIDTH } from "./ClientFeedbackPostTemplate.js";
import { clientFeedbackTemplateConfig } from "./templateConfig.js";

export function createClientFeedbackGeneratorForm(initialState = {}) {
  const state = { ...clientFeedbackTemplateConfig.defaults, ...initialState };
  const container = document.createElement("div");
  container.className = "post-generation-grid";
  container.innerHTML = `
    <section class="card form-card" aria-labelledby="client-feedback-generator-title">
      <div class="card-heading"><div><p class="eyebrow">Generator</p><h2 id="client-feedback-generator-title">Client Feedback</h2></div></div>
      <label class="field"><span>Feedback text</span><textarea id="client-feedback-text" rows="7">${state.feedback}</textarea></label>
      <label class="field"><span>Client name</span><input id="client-feedback-name" type="text" maxlength="80" value="${state.clientName}" /></label>
      <label class="field compact-field"><span>Feedback font size</span><input id="client-feedback-font-size" type="number" min="32" max="56" step="1" value="${state.feedbackFontSize}" /></label>
      <button class="secondary-button full-width-button" id="client-feedback-download-button" type="button">Download PNG</button>
    </section>
    <section class="card preview-card" aria-labelledby="client-feedback-preview-title">
      <div class="card-heading"><div><p class="eyebrow">Live preview</p><h2 id="client-feedback-preview-title">Preview</h2></div></div>
      <div class="preview-stage"><div id="client-feedback-preview" class="preview-scale"></div></div>
    </section>
  `;

  const previewRoot = container.querySelector("#client-feedback-preview");
  const renderPreview = () => previewRoot.replaceChildren(createClientFeedbackPostTemplate(state));

  container.querySelector("#client-feedback-text").addEventListener("input", (event) => {
    state.feedback = event.target.value;
    renderPreview();
  });
  container.querySelector("#client-feedback-name").addEventListener("input", (event) => {
    state.clientName = event.target.value;
    renderPreview();
  });
  container.querySelector("#client-feedback-font-size").addEventListener("input", (event) => {
    state.feedbackFontSize = Number(event.target.value);
    renderPreview();
  });
  container.querySelector("#client-feedback-download-button").addEventListener("click", () =>
    downloadPostAsPng({
      node: previewRoot.firstElementChild,
      width: CLIENT_FEEDBACK_POST_WIDTH,
      height: CLIENT_FEEDBACK_POST_HEIGHT,
      fileName: `${state.clientName || "client"}-feedback-post`,
    })
  );

  renderPreview();
  return container;
}
