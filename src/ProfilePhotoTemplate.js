import { profilePhotoAssets } from "./assets.js";
import { profilePhotoTemplateConfig } from "./templateConfig.js";

export const PROFILE_PHOTO_WIDTH = profilePhotoTemplateConfig.width;
export const PROFILE_PHOTO_HEIGHT = profilePhotoTemplateConfig.height;

export function createProfilePhotoTemplate({
  employeeImage = "",
  imageAdjust = profilePhotoTemplateConfig.imageAdjust,
} = {}) {
  const template = document.createElement("section");
  template.className = "post-canvas profile-photo-post";
  template.dataset.exportWidth = PROFILE_PHOTO_WIDTH;
  template.dataset.exportHeight = PROFILE_PHOTO_HEIGHT;
  template.setAttribute("aria-label", "Profile photo preview");

  template.innerHTML = `
    <div class="post-layer profile-photo-asset-frame"></div>
    <div class="post-layer profile-photo-frame" data-image-drag-surface>
      ${
        employeeImage
          ? `<img class="employee-photo" src="${employeeImage}" alt="Employee profile photo" style="transform: translate(${imageAdjust.x}px, ${imageAdjust.y}px) scale(${imageAdjust.scale});" />`
          : `<div class="employee-photo-placeholder profile-photo-placeholder">Upload Image</div>`
      }
    </div>
  `;

  return template;
}
