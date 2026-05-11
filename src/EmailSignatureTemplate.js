import { emailSignatureAssets } from "./assets.js";
import { emailSignatureTemplateConfig } from "./templateConfig.js";
import { escapeHtml } from "./domUtils.js";

export function createEmailSignaturePreview(state = emailSignatureTemplateConfig.defaults) {
  const wrapper = document.createElement("div");
  wrapper.className = "email-signature-preview";
  wrapper.innerHTML = buildEmailSignatureHtml(state);
  return wrapper;
}

export function buildEmailSignatureHtml(state = emailSignatureTemplateConfig.defaults) {
  const data = { ...emailSignatureTemplateConfig.defaults, ...state };
  const photo = data.employeeImage || assetUrl(emailSignatureAssets.employeePhoto);
  const emailHref = `mailto:${data.email}`;
  const phoneHref = `tel:${data.phone.replace(/[^\d+]/g, "")}`;
  const websiteHref = data.website.startsWith("http") ? data.website : `https://${data.website}`;

  return `
<table cellpadding="0" cellspacing="0" border="0" style="width:700px;max-width:700px;border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;color:#111111;background:#ffffff;">
  <tr>
    <td style="width:130px;padding:22px 0 18px 20px;vertical-align:top;">
      <img src="${photo}" width="116" height="116" alt="${escapeHtml(data.fullName)}" style="display:block;width:116px;height:116px;border-radius:50%;object-fit:cover;border:0;" />
    </td>
    <td style="width:245px;padding:38px 0 18px 12px;vertical-align:top;">
      <div style="font-size:30px;line-height:34px;font-weight:700;color:#000000;margin:0 0 4px;">${escapeHtml(data.fullName)}</div>
      <div style="font-size:13px;line-height:19px;color:#00a8e8;font-weight:400;margin:0 0 4px;">${escapeHtml(data.designation)}</div>
      <div style="font-size:13px;line-height:19px;color:#00a8e8;font-weight:400;margin:0;">${escapeHtml(data.companyName)}</div>
    </td>
    <td style="padding:39px 20px 18px 0;vertical-align:top;">
      <table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-size:14px;line-height:19px;color:#111111;">
        ${contactRow(emailSignatureAssets.mailIcon, emailHref, data.email)}
        ${contactRow(emailSignatureAssets.callIcon, phoneHref, data.phone)}
        ${contactRow(emailSignatureAssets.webIcon, websiteHref, data.website)}
      </table>
    </td>
  </tr>
  <tr><td colspan="3" style="padding:0 20px;"><div style="height:1px;background:#2db8ed;line-height:1px;font-size:1px;">&nbsp;</div></td></tr>
  <tr>
    <td style="padding:24px 0 18px 20px;vertical-align:top;">
      <img src="${assetUrl(emailSignatureAssets.primeLogo)}" width="84" height="42" alt="Prime System Solutions" style="display:block;width:84px;height:42px;border:0;" />
    </td>
    <td colspan="2" style="padding:27px 20px 18px 0;vertical-align:top;">
      <table cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="font-size:15px;line-height:20px;color:#6f6f6f;vertical-align:middle;">${escapeHtml(data.locations)}</td>
          <td style="width:112px;min-width:112px;text-align:right;vertical-align:middle;white-space:nowrap;">
            ${socialLink(emailSignatureAssets.facebookIcon, "Facebook", data.facebookUrl)}
            ${socialLink(emailSignatureAssets.linkedInIcon, "LinkedIn", data.linkedInUrl)}
            ${socialLink(emailSignatureAssets.instagramIcon, "Instagram", data.instagramUrl)}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`.trim();
}

function contactRow(iconPath, href, text) {
  return `
        <tr>
          <td style="width:30px;padding:0 0 9px;"><img src="${assetUrl(iconPath)}" width="20" height="20" alt="" style="display:block;width:20px;height:20px;border:0;" /></td>
          <td style="padding:0 0 9px;"><a href="${href}" style="color:#111111;text-decoration:none;">${escapeHtml(text)}</a></td>
        </tr>`;
}

function socialLink(iconPath, label, url) {
  if (!url) return "";
  return `<a href="${escapeHtml(url)}" style="display:inline-block;width:27px;height:26px;margin-left:5px;text-decoration:none;vertical-align:middle;"><img src="${assetUrl(iconPath)}" width="27" height="26" alt="${label}" style="display:block;width:27px;height:26px;border:0;" /></a>`;
}

function assetUrl(path) {
  return new URL(path, window.location.href).href;
}
