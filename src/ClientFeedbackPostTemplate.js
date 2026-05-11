import { clientFeedbackAssets } from "./assets.js";
import { escapeHtml, textToHtml } from "./domUtils.js";
import { clientFeedbackTemplateConfig } from "./templateConfig.js";

export const CLIENT_FEEDBACK_POST_WIDTH = clientFeedbackTemplateConfig.width;
export const CLIENT_FEEDBACK_POST_HEIGHT = clientFeedbackTemplateConfig.height;

export function createClientFeedbackPostTemplate(state = clientFeedbackTemplateConfig.defaults) {
  const data = { ...clientFeedbackTemplateConfig.defaults, ...state };
  const template = document.createElement("section");
  template.className = "post-canvas client-feedback-post";
  template.dataset.exportWidth = CLIENT_FEEDBACK_POST_WIDTH;
  template.dataset.exportHeight = CLIENT_FEEDBACK_POST_HEIGHT;
  template.setAttribute("aria-label", "Client feedback post preview");

  template.innerHTML = `
    <img class="post-layer client-feedback-background" src="${clientFeedbackAssets.background}" alt="" />
    <img class="post-layer client-feedback-card" src="${clientFeedbackAssets.bgBox}" alt="" />
    <img class="post-layer client-feedback-logo" src="${clientFeedbackAssets.primeLogo}" alt="Prime System Solutions" />
    <img class="post-layer client-feedback-quotes" src="${clientFeedbackAssets.quotes}" alt="" />
    <img class="post-layer client-feedback-stars" src="${clientFeedbackAssets.stars}" alt="5 star rating" />
    <div class="post-layer client-feedback-text" style="font-size:${Number(data.feedbackFontSize) || clientFeedbackTemplateConfig.defaults.feedbackFontSize}px;">${textToHtml(data.feedback)}</div>
    <div class="post-layer client-feedback-name">${escapeHtml(data.clientName)}</div>
  `;

  return template;
}
