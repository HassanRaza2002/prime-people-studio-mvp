import { buildEmailSignatureHtml, createEmailSignaturePreview } from "./EmailSignatureTemplate.js";
import { createOnboardingPostTemplate, ONBOARDING_POST_HEIGHT, ONBOARDING_POST_WIDTH } from "./OnboardingPostTemplate.js";
import { createProfilePhotoTemplate, PROFILE_PHOTO_HEIGHT, PROFILE_PHOTO_WIDTH } from "./ProfilePhotoTemplate.js";
import { defaultWelcomeCaption, welcomeKitAssets, welcomeKitEmployees } from "./PrimeMockData.js";
import { escapeHtml, readFileAsDataUrl } from "./domUtils.js";
import { downloadPostAsPng } from "./exportPost.js";

export function createWelcomeKitsPage({ initialView = "hr" } = {}) {
  const isEmployeeView = initialView === "employee";
  const page = document.createElement("main");
  page.className = "content-shell welcome-kits-page";
  page.innerHTML = `
    <header class="moments-header welcome-kits-header">
      <div>
        <p class="eyebrow">People Operations Studio</p>
        <h1>Welcome Kits</h1>
        <p class="page-subtitle">Prepare and share starter assets for new joiners without opening a design tool.</p>
      </div>
    </header>

    <div class="welcome-kit-tabs" role="tablist" aria-label="Welcome kit views">
      <button class="welcome-kit-tab ${isEmployeeView ? "" : "active"}" type="button" data-kit-view="hr" role="tab" aria-selected="${String(!isEmployeeView)}">HR Kits</button>
      <button class="welcome-kit-tab ${isEmployeeView ? "active" : ""}" type="button" data-kit-view="employee" role="tab" aria-selected="${String(isEmployeeView)}">My Welcome Kit</button>
    </div>

    <section class="welcome-kit-view" data-kit-panel="hr" ${isEmployeeView ? "hidden" : ""}>
      ${hrWelcomeKitsHtml()}
    </section>
    <section class="welcome-kit-view" data-kit-panel="employee" ${isEmployeeView ? "" : "hidden"}>
      ${employeeWelcomeKitHtml(welcomeKitEmployees[0])}
    </section>
  `;

  page.querySelectorAll("[data-kit-view]").forEach((button) => {
    button.addEventListener("click", () => {
      const view = button.dataset.kitView;
      page.querySelectorAll("[data-kit-view]").forEach((tab) => {
        const active = tab.dataset.kitView === view;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
      });
      page.querySelectorAll("[data-kit-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.kitPanel !== view;
      });
    });
  });

  page.querySelectorAll("[data-preview-kit]").forEach((button) => {
    button.addEventListener("click", () => {
      const employee = welcomeKitEmployees.find((item) => item.id === button.dataset.previewKit);
      if (employee) openWelcomeKitModal(employee);
    });
  });

  bindWelcomeKitActions(page, welcomeKitEmployees[0]);
  return page;
}

function hrWelcomeKitsHtml() {
  const readyCount = welcomeKitEmployees.filter((employee) => kitReadiness(employee).missing.length === 0).length;
  const needsAttentionCount = welcomeKitEmployees.filter((employee) => kitReadiness(employee).missing.length > 0).length;
  const sentCount = welcomeKitEmployees.filter((employee) => employee.status === "Sent").length;
  return `
    <section class="welcome-kit-summary-grid" aria-label="Welcome kit summary">
      <article class="welcome-kit-summary-card"><span>Ready kits</span><strong>${readyCount}</strong><small>Prepared for sharing</small></article>
      <article class="welcome-kit-summary-card"><span>Needs attention</span><strong>${needsAttentionCount}</strong><small>Missing assets visible</small></article>
      <article class="welcome-kit-summary-card"><span>Sent this week</span><strong>${sentCount}</strong><small>Employee link shared</small></article>
    </section>

    <section class="moments-list-card welcome-kit-list-card" aria-labelledby="welcome-kit-list-title">
      <div class="moments-list-header">
        <div>
          <p class="eyebrow">Starter kits</p>
          <h2 id="welcome-kit-list-title">New Joiner Kits</h2>
        </div>
      </div>
      <div class="welcome-kit-list" role="list">
        ${welcomeKitEmployees.map((employee) => welcomeKitRowHtml(employee)).join("")}
      </div>
    </section>
  `;
}

function welcomeKitRowHtml(employee) {
  const readiness = kitReadiness(employee);
  return `
    <article class="welcome-kit-row" role="listitem">
      <div class="welcome-kit-person">
        <div class="welcome-kit-avatar">${initials(employee.name)}</div>
        <div>
          <strong>${escapeHtml(employee.name)}</strong>
          <span>${escapeHtml(employee.designation)}</span>
        </div>
      </div>
      <span class="welcome-kit-muted">${escapeHtml(employee.clientTeam)}</span>
      <span class="welcome-kit-status ${statusClass(readiness.status)}">${escapeHtml(readiness.status)}</span>
      <span class="welcome-kit-muted">${readiness.ready.length} of ${readiness.total} assets ready${readiness.missing.length ? ` · Missing ${escapeHtml(readiness.missing.join(", "))}` : ""}</span>
      <button class="primary-button moment-action-button" type="button" data-preview-kit="${employee.id}">${employee.action}</button>
    </article>
  `;
}

function employeeWelcomeKitHtml(employee) {
  const readiness = kitReadiness(employee, { includeOnboardingPost: false });
  const progress = Math.round((readiness.ready.length / readiness.total) * 100);
  return `
    <section class="employee-kit-hero">
      <div>
        <p class="eyebrow">My Welcome Kit</p>
        <h2>Welcome to Prime, ${escapeHtml(employee.firstName)}.</h2>
        <p>Your starter kit is ready. Download or copy the assets you need for your first week.</p>
      </div>
      <div class="employee-kit-progress" aria-label="${readiness.ready.length} of ${readiness.total} assets ready">
        <strong>${readiness.ready.length}/${readiness.total}</strong>
        <span>assets ready</span>
        <div><i style="width:${progress}%"></i></div>
      </div>
    </section>
    ${readiness.missing.length ? `<p class="kit-missing-note">Missing: ${escapeHtml(readiness.missing.join(", "))}. Use Edit on the related card to complete it.</p>` : ""}

    <section class="employee-kit-grid">
      ${assetCardHtml("Email Signature", "Copy your Outlook-ready HTML signature.", "signature", "Copy Signature", "Copy HTML")}
      ${assetCardHtml("Profile Picture", "Download your framed Prime profile photo.", "profile-photo", "Download PNG", "Edit")}
      ${assetCardHtml("LinkedIn Banner", "Choose the light or dark LinkedIn banner.", "linkedin-banner", "Download Light", "Download Dark")}
      ${assetCardHtml("Hiring GIF", "Use this hiring animation in welcome posts.", "hiring-gif", "Download")}
      ${assetCardHtml("Onboarding Video", "Watch or share the onboarding intro video.", "onboarding-video", "Watch / Open")}
      ${assetCardHtml("LinkedIn Caption", "A ready-to-copy starter caption.", "caption", "Copy Caption")}
    </section>
  `;
}

function assetCardHtml(title, description, kind, primaryAction, secondaryAction = "") {
  const editButton =
    kind === "signature"
      ? `<button class="tertiary-button" type="button" data-kit-action="${kind}:Edit">Edit</button>`
      : "";
  return `
    <article class="welcome-asset-card" data-kit-asset="${kind}">
      <div class="welcome-asset-preview" data-kit-preview="${kind}"></div>
      <div class="welcome-asset-body">
        <h3>${title}</h3>
        <p>${description}</p>
        <div class="welcome-asset-actions">
          <button class="secondary-button" type="button" data-kit-action="${kind}:${primaryAction}">${primaryAction}</button>
          ${
            secondaryAction
              ? `<button class="tertiary-button" type="button" data-kit-action="${kind}:${secondaryAction}">${secondaryAction}</button>`
              : ""
          }
          ${editButton}
        </div>
      </div>
    </article>
  `;
}

function openWelcomeKitModal(employee) {
  closeWelcomeKitModal();
  const overlay = document.createElement("div");
  overlay.className = "moment-modal-overlay";
  overlay.innerHTML = `
    <section class="welcome-kit-modal" role="dialog" aria-modal="true" aria-labelledby="welcome-kit-modal-title">
      <button class="moment-modal-close" type="button" aria-label="Close kit preview">x</button>
      <div class="welcome-kit-modal-header">
        <div>
          <p class="eyebrow">${escapeHtml(kitReadiness(employee).status)}</p>
          <h2 id="welcome-kit-modal-title">${escapeHtml(employee.name)}'s Welcome Kit</h2>
          <p>${escapeHtml(employee.designation)} · ${escapeHtml(employee.clientTeam)}</p>
        </div>
        <button class="primary-button" type="button">Send Kit Link</button>
      </div>
      <div class="welcome-kit-modal-grid">
        ${kitPreviewAssetHtml("Onboarding Post", "Generated welcome post", "onboarding-post")}
        ${kitPreviewAssetHtml("Email Signature", "Outlook-ready HTML", "signature")}
        ${kitPreviewAssetHtml("Profile Photo", "Prime framed profile image", "profile-photo")}
        ${kitPreviewAssetHtml("LinkedIn Banner Light", "Employee social banner", "li-banner-light")}
        ${kitPreviewAssetHtml("LinkedIn Banner Dark", "Employee social banner", "li-banner-dark")}
        ${kitPreviewAssetHtml("Hiring GIF", "Hiring animation", "hiring-gif")}
        ${kitPreviewAssetHtml("Onboarding Video", "New joiner video", "onboarding-video")}
        ${kitPreviewAssetHtml("LinkedIn Caption", "Ready-to-copy caption", "caption")}
      </div>
    </section>
  `;

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeWelcomeKitModal();
  });
  overlay.querySelector(".moment-modal-close").addEventListener("click", closeWelcomeKitModal);
  document.body.append(overlay);
  hydrateKitPreviews(overlay, employee);
  bindWelcomeKitActions(overlay, employee);
}

function kitPreviewAssetHtml(title, description, kind) {
  return `
    <article class="welcome-asset-card compact-kit-card" data-kit-asset="${kind}">
      <div class="welcome-asset-preview" data-kit-preview="${kind}"></div>
      <div class="welcome-asset-body">
        <h3>${title}</h3>
        <p>${description}</p>
        <div class="welcome-asset-actions">
          ${kitActionsHtml(kind)}
        </div>
      </div>
    </article>
  `;
}

function kitActionsHtml(kind) {
  if (kind === "signature") {
    return `<button class="secondary-button" type="button" data-kit-action="${kind}:Copy Signature">Copy Signature</button>
      <button class="tertiary-button" type="button" data-kit-action="${kind}:Copy HTML">Copy HTML</button>`;
  }
  if (kind === "caption") return `<button class="secondary-button" type="button" data-kit-action="${kind}:Copy Caption">Copy</button>`;
  if (kind === "onboarding-video") return `<button class="secondary-button" type="button" data-kit-action="${kind}:Watch / Open">Watch</button>`;
  if (kind === "li-banner-light") return `<button class="secondary-button" type="button" data-kit-action="linkedin-banner:Download Light">Download</button>`;
  if (kind === "li-banner-dark") return `<button class="secondary-button" type="button" data-kit-action="linkedin-banner:Download Dark">Download</button>`;
  return `<button class="secondary-button" type="button" data-kit-action="${kind}:Download PNG">Download</button>`;
}

const kitAssetLabels = {
  onboarding_post: "Onboarding Post",
  email_signature: "Email Signature",
  profile_photo: "Profile Picture",
  linkedin_banner_light: "LinkedIn Banner Light",
  linkedin_banner_dark: "LinkedIn Banner Dark",
  hiring_gif: "Hiring GIF",
  onboarding_video: "Onboarding Video",
};

const requiredKitAssets = Object.keys(kitAssetLabels);

function kitReadiness(employee, { includeOnboardingPost = true } = {}) {
  const assetSet = new Set(employee.assets || []);
  const requiredAssets = includeOnboardingPost
    ? requiredKitAssets
    : requiredKitAssets.filter((asset) => asset !== "onboarding_post");
  const ready = requiredAssets.filter((asset) => assetSet.has(asset));
  const missing = requiredAssets.filter((asset) => !assetSet.has(asset)).map((asset) => kitAssetLabels[asset]);
  return {
    ready,
    missing,
    total: requiredAssets.length,
    status: missing.length ? "Needs attention" : employee.status === "Missing Photo" ? "Ready" : employee.status,
  };
}

function hydrateKitPreviews(root, employee) {
  root.querySelectorAll("[data-kit-preview]").forEach((preview) => {
    preview.replaceChildren(createAssetPreview(preview.dataset.kitPreview, employee));
  });
}

function createAssetPreview(kind, employee) {
  if (kind === "onboarding-post") return scaledTemplate(createOnboardingTemplate(employee), ONBOARDING_POST_WIDTH, ONBOARDING_POST_HEIGHT, 0.13);
  if (kind === "signature") return createEmailSignaturePreview(signatureState(employee));
  if (kind === "profile-photo") return scaledTemplate(createProfilePhotoTemplate({ employeeImage: employee.employeeImage }), PROFILE_PHOTO_WIDTH, PROFILE_PHOTO_HEIGHT, 0.68);
  if (kind === "li-banner-light") return imagePreview(welcomeKitAssets.linkedInBannerLight.path, "LinkedIn Banner Light");
  if (kind === "li-banner-dark") return imagePreview(welcomeKitAssets.linkedInBannerDark.path, "LinkedIn Banner Dark");
  if (kind === "hiring-gif") return videoPreview(welcomeKitAssets.hiringGif.path, "Hiring GIF");
  if (kind === "onboarding-video") return videoPreview(welcomeKitAssets.onboardingVideo.path, "Onboarding Video");
  if (kind === "linkedin-banner") return dualBannerPreview();
  if (kind === "caption") return captionPreview();
  return document.createElement("div");
}

function createOnboardingTemplate(employee) {
  return createOnboardingPostTemplate({
    employeeImage: employee.employeeImage,
    fullName: employee.name,
    shortName: employee.firstName,
    designation: employee.designation,
    clientLogo: clientLogoForEmployee(employee),
  });
}

function scaledTemplate(node, width, height, scale) {
  const frame = document.createElement("div");
  frame.className = "welcome-template-frame";
  frame.style.width = `${Math.round(width * scale)}px`;
  frame.style.height = `${Math.round(height * scale)}px`;
  node.style.transform = `scale(${scale})`;
  node.style.transformOrigin = "top left";
  frame.append(node);
  return frame;
}

function imagePreview(src, alt) {
  const image = document.createElement("img");
  image.src = src;
  image.alt = alt;
  image.className = "welcome-kit-image-preview";
  return image;
}

function videoPreview(src, label) {
  const video = document.createElement("video");
  video.src = src;
  video.className = "welcome-kit-video-preview";
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.controls = false;
  video.setAttribute("aria-label", label);
  return video;
}

function dualBannerPreview() {
  const wrapper = document.createElement("div");
  wrapper.className = "dual-banner-preview";
  wrapper.append(imagePreview(welcomeKitAssets.linkedInBannerLight.path, "LinkedIn Banner Light"));
  wrapper.append(imagePreview(welcomeKitAssets.linkedInBannerDark.path, "LinkedIn Banner Dark"));
  return wrapper;
}

function captionPreview() {
  const paragraph = document.createElement("p");
  paragraph.className = "welcome-caption-preview";
  paragraph.textContent = defaultWelcomeCaption;
  return paragraph;
}

function bindWelcomeKitActions(root, employee) {
  hydrateKitPreviews(root, employee);
  root.querySelectorAll("[data-kit-action]").forEach((button) => {
    button.addEventListener("click", () => handleKitAction(button.dataset.kitAction, employee));
  });
}

async function handleKitAction(action, employee) {
  const [kind, label] = action.split(":");
  if (kind === "signature" && label === "Copy Signature") return copySignature(employee);
  if (kind === "signature" && label === "Copy HTML") return copyText(buildEmailSignatureHtml(signatureState(employee)), "Signature HTML copied");
  if (kind === "signature" && label === "Edit") return openSignatureEditor(employee);
  if (kind === "caption") return copyText(defaultWelcomeCaption, "Caption copied");
  if (kind === "profile-photo" && label === "Edit") return openProfilePhotoEditor(employee);
  if (kind === "profile-photo") {
    const node = createProfilePhotoTemplate({ employeeImage: employee.employeeImage });
    return downloadDetachedPostAsPng({ node, width: PROFILE_PHOTO_WIDTH, height: PROFILE_PHOTO_HEIGHT, fileName: `${employee.name}-profile-photo` });
  }
  if (kind === "onboarding-post") {
    const node = createOnboardingTemplate(employee);
    return downloadDetachedPostAsPng({ node, width: ONBOARDING_POST_WIDTH, height: ONBOARDING_POST_HEIGHT, fileName: `${employee.name}-onboarding-post` });
  }
  if (kind === "linkedin-banner" && label === "Download Light") return downloadFile(welcomeKitAssets.linkedInBannerLight.path, "prime-linkedin-banner-light.png");
  if (kind === "linkedin-banner" && label === "Download Dark") return downloadFile(welcomeKitAssets.linkedInBannerDark.path, "prime-linkedin-banner-dark.png");
  if (kind === "li-banner-light") return downloadFile(welcomeKitAssets.linkedInBannerLight.path, "prime-linkedin-banner-light.png");
  if (kind === "li-banner-dark") return downloadFile(welcomeKitAssets.linkedInBannerDark.path, "prime-linkedin-banner-dark.png");
  if (kind === "hiring-gif") return downloadFile(welcomeKitAssets.hiringGif.path, "prime-hiring-gif.mp4");
  if (kind === "onboarding-video") return window.open(welcomeKitAssets.onboardingVideo.path, "_blank", "noopener,noreferrer");
}

function openSignatureEditor(employee) {
  closeWelcomeKitModal();
  const state = { ...signatureState(employee) };
  const overlay = document.createElement("div");
  overlay.className = "moment-modal-overlay";
  overlay.innerHTML = `
    <section class="welcome-editor-modal" role="dialog" aria-modal="true" aria-labelledby="signature-editor-title">
      <button class="moment-modal-close" type="button" aria-label="Close signature editor">x</button>
      <div class="welcome-editor-header">
        <div>
          <p class="eyebrow">My Welcome Kit</p>
          <h2 id="signature-editor-title">Edit Email Signature</h2>
          <p>Update only the details you need, then copy the final signature.</p>
        </div>
      </div>
      <div class="welcome-editor-grid">
        <section class="card form-card welcome-editor-form">
          <label class="field"><span>Photo</span><input id="signature-editor-image" type="file" accept="image/*" /></label>
          ${editorInput("signature-editor-name", "Full name", state.fullName)}
          ${editorInput("signature-editor-designation", "Designation", state.designation)}
          ${editorInput("signature-editor-email", "Email", state.email)}
          ${editorInput("signature-editor-phone", "Phone number", state.phone)}
          <div class="button-row">
            <button class="secondary-button" id="signature-editor-copy" type="button">Copy Signature</button>
            <button class="tertiary-button" id="signature-editor-copy-html" type="button">Copy HTML</button>
          </div>
        </section>
        <section class="welcome-editor-preview">
          <div class="signature-live-toolbar" aria-label="Signature live text tools">
            <button class="tertiary-button" id="signature-live-toggle" type="button">Edit Live</button>
            <label>Size <input id="signature-live-size" type="number" min="10" max="48" step="1" /></label>
            <label>Weight
              <select id="signature-live-weight">
                <option value="400">Regular</option>
                <option value="500">Medium</option>
                <option value="600">Semi bold</option>
                <option value="700">Bold</option>
              </select>
            </label>
          </div>
          <div id="signature-editor-preview"></div>
        </section>
      </div>
    </section>
  `;

  const previewRoot = overlay.querySelector("#signature-editor-preview");
  const render = () => {
    previewRoot.replaceChildren(createEmailSignaturePreview(state));
    setupSignatureLiveEdit(overlay);
  };
  const bindings = {
    fullName: "#signature-editor-name",
    designation: "#signature-editor-designation",
    email: "#signature-editor-email",
    phone: "#signature-editor-phone",
  };
  Object.entries(bindings).forEach(([key, selector]) => {
    overlay.querySelector(selector).addEventListener("input", (event) => {
      state[key] = event.target.value;
      render();
    });
  });
  overlay.querySelector("#signature-editor-image").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    state.employeeImage = file ? await readFileAsDataUrl(file) : state.employeeImage;
    render();
  });
  overlay.querySelector("#signature-editor-copy").addEventListener("click", () => copySignatureState(state));
  overlay.querySelector("#signature-editor-copy-html").addEventListener("click", () => copyText(buildEmailSignatureHtml(state), "Signature HTML copied"));
  overlay.querySelector(".moment-modal-close").addEventListener("click", closeWelcomeKitModal);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeWelcomeKitModal();
  });
  document.body.append(overlay);
  render();
}

function setupSignatureLiveEdit(root) {
  const previewRoot = root.querySelector("#signature-editor-preview");
  const toggle = root.querySelector("#signature-live-toggle");
  const sizeInput = root.querySelector("#signature-live-size");
  const weightSelect = root.querySelector("#signature-live-weight");
  let activeNode = null;

  const textNodes = () =>
    Array.from(previewRoot.querySelectorAll("div, a")).filter((node) => node.textContent.trim().length > 0);

  toggle.onclick = () => {
    const editing = root.classList.toggle("signature-live-editing");
    toggle.textContent = editing ? "Done Editing" : "Edit Live";
    textNodes().forEach((node) => {
      node.contentEditable = editing ? "true" : "false";
      node.spellcheck = false;
      node.dataset.signatureEditable = editing ? "true" : "false";
    });
  };

  previewRoot.onclick = (event) => {
    if (!root.classList.contains("signature-live-editing")) return;
    const node = event.target.closest("[data-signature-editable='true']");
    if (!node) return;
    activeNode = node;
    sizeInput.value = parseInt(getComputedStyle(node).fontSize, 10) || "";
    weightSelect.value = normalizeEditorWeight(getComputedStyle(node).fontWeight);
  };

  sizeInput.oninput = () => {
    if (activeNode && sizeInput.value) activeNode.style.fontSize = `${sizeInput.value}px`;
  };

  weightSelect.onchange = () => {
    if (activeNode) activeNode.style.fontWeight = weightSelect.value;
  };
}

function openProfilePhotoEditor(employee) {
  closeWelcomeKitModal();
  const state = {
    employeeImage: employee.employeeImage,
    imageAdjust: { scale: 1, x: 0, y: 0 },
  };
  const overlay = document.createElement("div");
  overlay.className = "moment-modal-overlay";
  overlay.innerHTML = `
    <section class="welcome-editor-modal compact-profile-editor" role="dialog" aria-modal="true" aria-labelledby="profile-editor-title">
      <button class="moment-modal-close" type="button" aria-label="Close profile photo editor">x</button>
      <div class="welcome-editor-header">
        <div>
          <p class="eyebrow">My Welcome Kit</p>
          <h2 id="profile-editor-title">Edit Profile Picture</h2>
          <p>Upload a photo, position it inside the circle, then download the PNG.</p>
        </div>
      </div>
      <div class="welcome-profile-editor-layout">
        <section class="card form-card welcome-editor-form">
          <label class="field"><span>Photo</span><input id="profile-editor-image" type="file" accept="image/*" /></label>
          <div class="button-row">
            <button class="secondary-button" id="profile-editor-download" type="button">Download PNG</button>
          </div>
        </section>
        <section class="welcome-profile-editor-preview">
          <div id="profile-editor-preview"></div>
        </section>
      </div>
    </section>
  `;

  const previewRoot = overlay.querySelector("#profile-editor-preview");
  const render = () => previewRoot.replaceChildren(createProfilePhotoTemplate(state));
  overlay.querySelector("#profile-editor-image").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    state.employeeImage = file ? await readFileAsDataUrl(file) : state.employeeImage;
    render();
  });
  overlay.querySelector("#profile-editor-download").addEventListener("click", () =>
    downloadPostAsPng({
      node: previewRoot.firstElementChild,
      width: PROFILE_PHOTO_WIDTH,
      height: PROFILE_PHOTO_HEIGHT,
      fileName: `${employee.name}-profile-photo`,
    })
  );
  overlay.querySelector(".moment-modal-close").addEventListener("click", closeWelcomeKitModal);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeWelcomeKitModal();
  });
  document.body.append(overlay);
  render();
}

async function copySignature(employee) {
  const state = signatureState(employee);
  return copySignatureState(state);
}

async function copySignatureState(state) {
  const html = buildEmailSignatureHtml(state);
  if (navigator.clipboard?.write && window.ClipboardItem) {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([plainSignature(state)], { type: "text/plain" }),
      }),
    ]);
    showWelcomeToast("Signature copied");
    return;
  }
  await copyText(html, "Signature HTML copied");
}

async function copyText(text, message) {
  await navigator.clipboard.writeText(text);
  showWelcomeToast(message);
}

function downloadFile(path, fileName) {
  const link = document.createElement("a");
  link.href = path;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  showWelcomeToast("Download started");
}

async function downloadDetachedPostAsPng({ node, width, height, fileName }) {
  const host = document.createElement("div");
  host.className = "export-hidden-host";
  host.append(node);
  document.body.append(host);
  try {
    await downloadPostAsPng({ node, width, height, fileName });
  } finally {
    host.remove();
  }
}

function signatureState(employee) {
  return {
    fullName: employee.name,
    designation: employee.designation,
    email: employee.email,
    phone: employee.phone,
    employeeImage: employee.employeeImage,
  };
}

function clientLogoForEmployee(employee) {
  const logos = {
    endsight: "endsight",
    "it-solutions": "itsolutions",
    "prime-internal": "prime",
  };
  return logos[employee.clientId] || "prime";
}

function editorInput(id, label, value) {
  return `<label class="field"><span>${label}</span><input id="${id}" type="text" value="${escapeHtml(value)}" /></label>`;
}

function normalizeEditorWeight(weight) {
  const numeric = parseInt(weight, 10);
  if (!Number.isFinite(numeric)) return "400";
  if (numeric >= 700) return "700";
  if (numeric >= 600) return "600";
  if (numeric >= 500) return "500";
  return "400";
}

function plainSignature(state) {
  return `${state.fullName}\n${state.designation}\nPrime System Solutions\n${state.phone}\n${state.email}\nwww.primesystemsolutions.com`;
}

function showWelcomeToast(message) {
  document.querySelector(".download-toast")?.remove();
  const toast = document.createElement("div");
  toast.className = "download-toast";
  toast.innerHTML = `<span>${message}</span><button type="button" aria-label="Dismiss message">x</button>`;
  toast.querySelector("button").addEventListener("click", () => toast.remove());
  document.body.append(toast);
}

function closeWelcomeKitModal() {
  document.querySelector(".moment-modal-overlay")?.remove();
}

function statusClass(status) {
  return `welcome-status-${status.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function initials(name) {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
