import { clientLogos, onboardingAssets } from "./assets.js";
import { onboardingTemplateConfig } from "./templateConfig.js";
import { escapeHtml, textToHtml } from "./domUtils.js";

export const ONBOARDING_POST_WIDTH = onboardingTemplateConfig.width;
export const ONBOARDING_POST_HEIGHT = onboardingTemplateConfig.height;

export function createOnboardingPostTemplate({
  employeeImage = "",
  fullName = "",
  shortName = "",
  intro = onboardingTemplateConfig.defaultIntro,
  designation = onboardingTemplateConfig.defaultDesignation,
  clientLogo = onboardingTemplateConfig.defaultClientLogo,
  imageAdjust = onboardingTemplateConfig.imageAdjust,
  typography = onboardingTemplateConfig.typography,
} = {}) {
  const safeFullName = fullName.trim() || "Ahsan Shah";
  const safeShortName = shortName.trim() || firstNameFrom(safeFullName);
  const selectedLogo = clientLogos[clientLogo] || clientLogos[onboardingTemplateConfig.defaultClientLogo];

  const template = document.createElement("section");
  template.className = "post-canvas onboarding-post";
  template.id = "onboarding-post-canvas";
  template.dataset.exportWidth = ONBOARDING_POST_WIDTH;
  template.dataset.exportHeight = ONBOARDING_POST_HEIGHT;
  template.setAttribute("aria-label", "Onboarding post preview");

  template.innerHTML = `
    <img class="post-layer onboarding-background" src="${onboardingAssets.background}" alt="" />
    <img class="post-layer onboarding-bg-box" src="${onboardingAssets.bgBox}" alt="" />
    <img class="post-layer onboarding-prime-logo" src="${onboardingAssets.primeLogo}" alt="Prime System Solutions" />
    <div class="post-layer onboarding-photo-frame" data-image-drag-surface>
      ${
        employeeImage
          ? `<img class="employee-photo" src="${employeeImage}" alt="${escapeHtml(safeFullName)}" style="transform: translate(${imageAdjust.x}px, ${imageAdjust.y}px) scale(${imageAdjust.scale});" />`
          : `<div class="employee-photo-placeholder">Upload Employee Image</div>`
      }
    </div>
    <div class="post-layer onboarding-meet" style="font-size:${typography.nameFontSize}px; font-weight:${typography.nameFontWeight};">
      Meet<br />${escapeHtml(safeFullName)}
    </div>
    <div class="post-layer onboarding-intro" style="font-size:${typography.messageFontSize}px; line-height:${typography.messageLineHeight};">
      ${textToHtml(intro)}
    </div>
    <div class="post-layer onboarding-welcome">
      <span>Welcome </span><strong>${escapeHtml(safeShortName)}!</strong>
    </div>
    <img class="post-layer onboarding-bottom-box" src="${onboardingAssets.bottomBox}" alt="" />
    <img class="post-layer onboarding-client-logo" src="${selectedLogo.src}" alt="${escapeHtml(selectedLogo.label)}" />
    <div class="post-layer onboarding-designation">${escapeHtml(designation)}</div>
  `;

  return template;
}

function firstNameFrom(name) {
  return name.trim().split(/\s+/)[0] || "Ahsan";
}
