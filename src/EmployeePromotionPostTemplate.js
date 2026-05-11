import { promotionAssets } from "./assets.js";
import { escapeHtml } from "./domUtils.js";
import { promotionTemplateConfig } from "./templateConfig.js";

export const PROMOTION_POST_WIDTH = promotionTemplateConfig.width;
export const PROMOTION_POST_HEIGHT = promotionTemplateConfig.height;

export function createEmployeePromotionPostTemplate({
  employeeImage = "",
  employeeName = promotionTemplateConfig.defaults.employeeName,
  newDesignation = promotionTemplateConfig.defaults.newDesignation,
  oldDesignation = promotionTemplateConfig.defaults.oldDesignation,
  imageAdjust = promotionTemplateConfig.imageAdjust,
} = {}) {
  const template = document.createElement("section");
  template.className = "post-canvas promotion-post";
  template.dataset.exportWidth = PROMOTION_POST_WIDTH;
  template.dataset.exportHeight = PROMOTION_POST_HEIGHT;
  template.setAttribute("aria-label", "Employee promotion post preview");

  template.innerHTML = `
    <img class="post-layer promotion-background" src="${promotionAssets.background}" alt="" />
    <img class="post-layer promotion-blue-box" src="${promotionAssets.blueBox}" alt="" />
    <img class="post-layer promotion-prime-logo" src="${promotionAssets.primeLogo}" alt="Prime System Solutions" />
    <img class="post-layer promotion-placeholder-frame" src="${promotionAssets.placeholderFrame}" alt="" />
    <div class="post-layer promotion-photo-frame" data-image-drag-surface>
      ${
        employeeImage
          ? `<img class="employee-photo" src="${employeeImage}" alt="${escapeHtml(employeeName)}" style="transform: translate(${imageAdjust.x}px, ${imageAdjust.y}px) scale(${imageAdjust.scale});" />`
          : `<div class="employee-photo-placeholder">Upload Employee Image</div>`
      }
    </div>
    <img class="post-layer promotion-congrats" src="${promotionAssets.congratsText}" alt="Congratulations" />
    <div class="post-layer promotion-name">${escapeHtml(employeeName || promotionTemplateConfig.defaults.employeeName)}</div>
    <img class="post-layer promotion-dark-box" src="${promotionAssets.darkBox}" alt="" />
    <img class="post-layer promotion-dotted-line" src="${promotionAssets.dottedLine}" alt="" />
    <img class="post-layer promotion-active-dot" src="${promotionAssets.dotActive}" alt="" />
    <img class="post-layer promotion-white-dot" src="${promotionAssets.whiteDot}" alt="" />
    <div class="post-layer promotion-box-title">Employee Promotion</div>
    <div class="post-layer promotion-new-designation">${escapeHtml(newDesignation)}</div>
    <div class="post-layer promotion-old-designation">${escapeHtml(oldDesignation)}</div>
    <img class="post-layer promotion-sticker" src="${promotionAssets.sticker}" alt="" />
  `;

  return template;
}
