import { birthdayAssets } from "./assets.js";
import { birthdayTemplateConfig } from "./templateConfig.js";
import { escapeHtml, textToHtml } from "./domUtils.js";

export const BIRTHDAY_POST_WIDTH = birthdayTemplateConfig.width;
export const BIRTHDAY_POST_HEIGHT = birthdayTemplateConfig.height;

export function createBirthdayPostTemplate({
  employeeName = "",
  employeeImage = "",
  message = birthdayTemplateConfig.defaultMessage,
  imageAdjust = birthdayTemplateConfig.imageAdjust,
  typography = birthdayTemplateConfig.typography,
} = {}) {
  const safeName = employeeName.trim() || "Name Place Holder";
  const nameLength = safeName.length;
  const baseNameFontSize = Number(typography.nameFontSize);
  const fittedNameFontSize =
    nameLength > 34 ? Math.min(baseNameFontSize, 38) : nameLength > 24 ? Math.min(baseNameFontSize, 44) : baseNameFontSize;

  const template = document.createElement("section");
  template.className = "post-canvas birthday-post";
  template.id = "birthday-post-canvas";
  template.dataset.exportWidth = BIRTHDAY_POST_WIDTH;
  template.dataset.exportHeight = BIRTHDAY_POST_HEIGHT;
  template.setAttribute("aria-label", "Birthday post preview");

  template.innerHTML = `
    <img class="post-layer post-background" src="${birthdayAssets.background}" alt="" />
    <img class="post-layer post-white-frame" src="${birthdayAssets.whiteFrame}" alt="" />
    <div class="post-layer birthday-photo-frame" data-image-drag-surface>
      ${
        employeeImage
          ? `<img class="employee-photo" src="${employeeImage}" alt="${escapeHtml(safeName)}" style="transform: translate(${imageAdjust.x}px, ${imageAdjust.y}px) scale(${imageAdjust.scale});" />`
          : `<div class="employee-photo-placeholder">Upload Employee Image</div>`
      }
    </div>
    <img class="post-layer post-prime-logo" src="${birthdayAssets.primeLogo}" alt="Prime System Solutions" />
    <img class="post-layer post-happy-text" src="${birthdayAssets.happyBirthdayText}" alt="Happy Birthday" />
    <div class="post-layer employee-name-pill" style="font-size:${fittedNameFontSize}px; font-weight:${typography.nameFontWeight};">
      ${escapeHtml(safeName)}
    </div>
    <div class="post-layer birthday-message" style="font-size:${typography.messageFontSize}px; line-height:${typography.messageLineHeight};">
      ${textToHtml(message)}
    </div>
    <img class="post-layer post-sticker-one" src="${birthdayAssets.stickerOne}" alt="" />
    <img class="post-layer post-sticker-two" src="${birthdayAssets.stickerTwo}" alt="" />
  `;

  return template;
}
