import { emailBannerAssets } from "./assets.js";
import { escapeHtml } from "./domUtils.js";
import { emailBannerTemplateConfig } from "./templateConfig.js";

export const EMAIL_BANNER_WIDTH = emailBannerTemplateConfig.width;
export const EMAIL_BANNER_HEIGHT = emailBannerTemplateConfig.height;

export function createEmailBannerTemplate(state = emailBannerTemplateConfig.defaults) {
  const data = { ...emailBannerTemplateConfig.defaults, ...state };
  const template = document.createElement("section");
  template.className = "post-canvas email-banner-post";
  template.dataset.exportWidth = EMAIL_BANNER_WIDTH;
  template.dataset.exportHeight = EMAIL_BANNER_HEIGHT;
  template.setAttribute("aria-label", "Email banner preview");

  template.innerHTML = `
    <img class="post-layer email-banner-background" src="${emailBannerAssets.background}" alt="" />
    <img class="post-layer email-banner-logo" src="${emailBannerAssets.primeLogo}" alt="Prime System Solutions" />
    <div class="post-layer email-banner-heading">${escapeHtml(data.heading)}</div>
  `;

  return template;
}

export function buildEmailBannerHtml(state = emailBannerTemplateConfig.defaults) {
  const data = { ...emailBannerTemplateConfig.defaults, ...state };
  return `
<table cellpadding="0" cellspacing="0" border="0" style="width:720px;max-width:720px;border-collapse:collapse;background:#21ade4;font-family:Arial,Helvetica,sans-serif;">
  <tr>
    <td style="padding:24px 24px 24px 28px;color:#ffffff;font-size:34px;line-height:38px;font-weight:400;">
      ${escapeHtml(data.heading)}
    </td>
    <td style="width:150px;padding:24px 28px 24px 12px;text-align:right;vertical-align:middle;">
      <img src="${assetUrl(emailBannerAssets.primeLogo)}" width="118" alt="Prime System Solutions" style="display:block;width:118px;height:auto;border:0;margin-left:auto;" />
    </td>
  </tr>
</table>`.trim();
}

function assetUrl(path) {
  return new URL(path, window.location.href).href;
}
