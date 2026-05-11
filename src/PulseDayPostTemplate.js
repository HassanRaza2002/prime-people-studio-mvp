import { pulseDayActivityIcons, pulseDayAssets, pulseDayFoodIcons } from "./assets.js";
import { escapeHtml, textToHtml } from "./domUtils.js";
import { pulseDayTemplateConfig } from "./templateConfig.js";

export const PULSE_DAY_POST_WIDTH = pulseDayTemplateConfig.width;
export const PULSE_DAY_POST_HEIGHT = pulseDayTemplateConfig.height;

export function createPulseDayPostTemplate(state = pulseDayTemplateConfig.defaults) {
  const data = { ...pulseDayTemplateConfig.defaults, ...state };
  const activityIcon = data.activityIconSrc
    ? { label: "Custom activity icon", src: data.activityIconSrc }
    : findIcon(pulseDayActivityIcons, data.activityIcon);
  const foodIcon = data.foodIconSrc
    ? { label: "Custom food icon", src: data.foodIconSrc }
    : findIcon(pulseDayFoodIcons, data.foodIcon);

  const template = document.createElement("section");
  template.className = "post-canvas pulse-day-post";
  template.id = "pulse-day-post-canvas";
  template.dataset.exportWidth = PULSE_DAY_POST_WIDTH;
  template.dataset.exportHeight = PULSE_DAY_POST_HEIGHT;
  template.setAttribute("aria-label", "Pulse Day post preview");

  template.innerHTML = `
    <img class="post-layer pulse-background" src="${pulseDayAssets.background}" alt="" />
    <img class="post-layer pulse-white-bg" src="${pulseDayAssets.whiteBg}" alt="" />
    <img class="post-layer pulse-logo" src="${pulseDayAssets.pulseLogo}" alt="People at Prime" />
    <img class="post-layer pulse-title-text" src="${pulseDayAssets.titleText}" alt="Hello Team! Pulse Day is here! Lahore Edition!" />
    <img class="post-layer pulse-stickers" src="${pulseDayAssets.sticker}" alt="" />

    <div class="post-layer pulse-section-title">${escapeHtml(data.sectionTitle)}</div>
    <div class="post-layer pulse-description">${textToHtml(data.description)}</div>

    <div class="post-layer pulse-icon-card pulse-activity-card"></div>
    <img class="post-layer pulse-block-icon pulse-activity-icon" src="${activityIcon.src}" alt="${escapeHtml(activityIcon.label)}" />
    <div class="post-layer pulse-block-heading pulse-activity-heading">${escapeHtml(data.activityHeading)}</div>
    <div class="post-layer pulse-block-description pulse-activity-description">${escapeHtml(data.activityDescription)}</div>

    <div class="post-layer pulse-icon-card pulse-food-card"></div>
    <img class="post-layer pulse-block-icon pulse-food-icon" src="${foodIcon.src}" alt="${escapeHtml(foodIcon.label)}" />
    <div class="post-layer pulse-block-heading pulse-food-heading">${escapeHtml(data.foodHeading)}</div>
    <div class="post-layer pulse-block-description pulse-food-description">${escapeHtml(data.foodDescription)}</div>

    <div class="post-layer pulse-time-box">
      <img class="pulse-time-icon" src="${pulseDayAssets.clockIcon}" alt="" />
      <span>${escapeHtml(data.timeText)}</span>
    </div>
  `;

  return template;
}

function findIcon(options, value) {
  return options.find((option) => option.value === value) || options[0];
}
