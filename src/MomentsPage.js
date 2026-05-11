import { createBirthdayPostTemplate, BIRTHDAY_POST_HEIGHT, BIRTHDAY_POST_WIDTH } from "./BirthdayPostTemplate.js";
import {
  createClientFeedbackPostTemplate,
  CLIENT_FEEDBACK_POST_HEIGHT,
  CLIENT_FEEDBACK_POST_WIDTH,
} from "./ClientFeedbackPostTemplate.js";
import {
  createEmployeePromotionPostTemplate,
  PROMOTION_POST_HEIGHT,
  PROMOTION_POST_WIDTH,
} from "./EmployeePromotionPostTemplate.js";
import { defaultCopy, mockMoments } from "./PrimeMockData.js";
import { createOnboardingPostTemplate, ONBOARDING_POST_HEIGHT, ONBOARDING_POST_WIDTH } from "./OnboardingPostTemplate.js";
import { createPulseDayPostTemplate, PULSE_DAY_POST_HEIGHT, PULSE_DAY_POST_WIDTH } from "./PulseDayPostTemplate.js";
import { readFileAsDataUrl } from "./domUtils.js";
import { downloadPostAsPng } from "./exportPost.js";

const fallbackEmployeeImage = "./Assets/Dummy Employee Image.JPG";

const editableSelectorsByTemplate = {
  birthday: [".employee-name-pill", ".birthday-message"],
  onboarding: [".onboarding-meet", ".onboarding-intro", ".onboarding-welcome", ".onboarding-designation"],
  "pulse-day": [".pulse-section-title", ".pulse-description", ".pulse-block-description", ".pulse-time-box span"],
  promotion: [".promotion-name", ".promotion-new-designation", ".promotion-old-designation"],
  "client-feedback": [".client-feedback-text", ".client-feedback-name"],
};

const editableImageFrameSelectors = [
  ".birthday-photo-frame",
  ".onboarding-photo-frame",
  ".promotion-photo-frame",
  ".profile-photo-frame",
];

const templateRenderers = {
  birthday: {
    width: BIRTHDAY_POST_WIDTH,
    height: BIRTHDAY_POST_HEIGHT,
    create: (moment) =>
      createBirthdayPostTemplate({
        employeeImage: moment.imagePath || fallbackEmployeeImage,
        employeeName: moment.employeeName || moment.title,
        message: defaultCopy.birthdayMessage,
      }),
  },
  onboarding: {
    width: ONBOARDING_POST_WIDTH,
    height: ONBOARDING_POST_HEIGHT,
    create: (moment) =>
      createOnboardingPostTemplate({
        employeeImage: moment.imagePath || fallbackEmployeeImage,
        fullName: moment.employeeName || moment.title,
        shortName: firstNameFrom(moment.employeeName || moment.title),
        designation: moment.designation,
        clientLogo: clientLogoForMoment(moment),
      }),
  },
  "pulse-day": {
    width: PULSE_DAY_POST_WIDTH,
    height: PULSE_DAY_POST_HEIGHT,
    create: (moment) =>
      createPulseDayPostTemplate({
        editionTag: moment.eventDetails?.edition ? `${moment.eventDetails.edition}!` : undefined,
        activityDescription: moment.eventDetails?.activity,
        foodDescription: moment.eventDetails?.food,
        timeText: moment.eventDetails?.time,
      }),
  },
  promotion: {
    width: PROMOTION_POST_WIDTH,
    height: PROMOTION_POST_HEIGHT,
    create: (moment) =>
      createEmployeePromotionPostTemplate({
        employeeImage: moment.imagePath || fallbackEmployeeImage,
        employeeName: moment.employeeName || moment.title,
        oldDesignation: moment.oldDesignation,
        newDesignation: moment.newDesignation,
      }),
  },
  "client-feedback": {
    width: CLIENT_FEEDBACK_POST_WIDTH,
    height: CLIENT_FEEDBACK_POST_HEIGHT,
    create: (moment) =>
      createClientFeedbackPostTemplate({
        feedback: moment.feedback,
        clientName: moment.clientName,
        feedbackFontSize: 42,
      }),
  },
  "welcome-kit": {
    width: ONBOARDING_POST_WIDTH,
    height: ONBOARDING_POST_HEIGHT,
    create: (moment) =>
      createOnboardingPostTemplate({
        employeeImage: moment.imagePath || fallbackEmployeeImage,
        fullName: moment.employeeName || moment.title,
        shortName: firstNameFrom(moment.employeeName || moment.title),
        designation: moment.designation,
        clientLogo: clientLogoForMoment(moment),
      }),
  },
};

export function createMomentsPage() {
  const page = document.createElement("main");
  page.className = "content-shell moments-page";
  let activePeriod = "week";
  let activeAnchorDate = new Date("2026-05-11T12:00:00");
  let activeType = "all";
  let activeSort = "date";
  const completedIds = readCompletedMomentIds();

  const renderRows = () => {
    const list = page.querySelector("#moments-list");
    if (!list) return;
    const visibleMoments = filteredMoments({ period: activePeriod, anchorDate: activeAnchorDate, type: activeType, sort: activeSort, completedIds });
    page.querySelector("#moment-period-label").textContent = periodLabel(activePeriod, activeAnchorDate);
    page.querySelector("#moments-summary-grid").innerHTML = buildVisibleSummaryCards(visibleMoments, completedIds)
      .map((card) => summaryCardHtml(card))
      .join("");
    list.innerHTML = visibleMoments.length
      ? visibleMoments.map((moment) => momentRowHtml(moment, completedIds.has(moment.id))).join("")
      : `<div class="empty-state">No moments match this view.</div>`;
    bindMomentActions(page, completedIds, renderRows);
  };

  page.innerHTML = `
    <header class="moments-header">
      <div>
        <p class="eyebrow">Prime System Solutions</p>
        <h1>Moments</h1>
        <p class="page-subtitle">Review, generate, and send employee moments from one place.</p>
      </div>
    </header>

    <section class="moments-summary-grid" id="moments-summary-grid" aria-label="Moments summary"></section>

    <section class="moments-list-card" aria-labelledby="upcoming-moments-title">
      <div class="moments-list-header">
        <div>
          <p class="eyebrow">Queue</p>
          <h2 id="upcoming-moments-title">Upcoming Moments</h2>
        </div>
        <div class="moments-filter-bar" aria-label="Moment filters">
          <div class="moment-period-picker" aria-label="Date range">
            <button class="tertiary-button period-step-button" type="button" data-period-step="-1" aria-label="Previous period">${iconSvg("chevron-left")}</button>
            <strong id="moment-period-label">This week</strong>
            <button class="tertiary-button period-step-button" type="button" data-period-step="1" aria-label="Next period">${iconSvg("chevron-right")}</button>
          </div>
          <div class="segmented-control compact-period-toggle" role="group" aria-label="Time range">
            <button class="active" type="button" data-period-filter="week">Week</button>
            <button type="button" data-period-filter="month">Month</button>
            <button type="button" data-period-filter="year">Year</button>
          </div>
          <select id="moment-type-filter" aria-label="Moment type">
            <option value="all">All types</option>
            <option value="Birthday">Birthday</option>
            <option value="New Joiner">New Joiner</option>
            <option value="Promotion">Promotion</option>
            <option value="Company Event">Event</option>
            <option value="Client Feedback Recognition">Recognition</option>
          </select>
          <select id="moment-sort-filter" aria-label="Sort moments">
            <option value="date">Sort by date</option>
            <option value="type">Sort by type</option>
            <option value="status">Sort by status</option>
          </select>
        </div>
      </div>
      <div class="moments-list" id="moments-list" role="list"></div>
    </section>
  `;

  page.querySelectorAll("[data-period-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      activePeriod = button.dataset.periodFilter;
      page.querySelectorAll("[data-period-filter]").forEach((item) => item.classList.toggle("active", item === button));
      renderRows();
    });
  });
  page.querySelectorAll("[data-period-step]").forEach((button) => {
    button.addEventListener("click", () => {
      activeAnchorDate = shiftPeriod(activeAnchorDate, activePeriod, Number(button.dataset.periodStep));
      renderRows();
    });
  });
  page.querySelector("#moment-type-filter").addEventListener("change", (event) => {
    activeType = event.target.value;
    renderRows();
  });
  page.querySelector("#moment-sort-filter").addEventListener("change", (event) => {
    activeSort = event.target.value;
    renderRows();
  });

  renderRows();
  return page;
}

function summaryCardHtml(card) {
  return `
    <article class="moments-summary-card moments-summary-${card.tone}">
      <span class="moments-summary-accent" aria-hidden="true">${iconSvg(card.icon)}</span>
      <span class="moments-summary-label">${card.label}</span>
      <strong>${card.value}</strong>
      <small>${card.note}</small>
    </article>
  `;
}

function momentRowHtml(moment, completed = false) {
  return `
    <article class="moment-row ${completed ? "is-done" : ""}" role="listitem">
      <div class="moment-icon" aria-hidden="true">${iconSvg(moment.icon)}</div>
      <div class="moment-main">
        <strong>${moment.title}</strong>
        <span>${moment.type}</span>
      </div>
      <span class="moment-due">${moment.dueDate}</span>
      <span class="moment-badge ${completed ? "moment-status-done" : statusClass(moment.status)}">${completed ? "Done" : moment.status}</span>
      <button class="${completed ? "secondary-button" : "primary-button"} moment-action-button" type="button" data-moment-action="${moment.id}">${completed ? "View" : moment.action}</button>
    </article>
  `;
}

function bindMomentActions(root, completedIds, renderRows) {
  root.querySelectorAll("[data-moment-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const moment = mockMoments.find((item) => item.id === button.dataset.momentAction);
      if (moment) openMomentModal(moment, completedIds, renderRows);
    });
  });
}

function openMomentModal(moment, completedIds, renderRows) {
  closeMomentModal();
  const overlay = document.createElement("div");
  overlay.className = "moment-modal-overlay";
  overlay.innerHTML = `
    <section class="moment-modal" role="dialog" aria-modal="true" aria-labelledby="moment-modal-title">
      <button class="moment-modal-close" type="button" aria-label="Close moment preview">x</button>
      <div class="moment-modal-grid">
        <div class="moment-modal-preview-column">
          <div class="moment-edit-toolbar" id="moment-edit-toolbar" aria-label="Post text tools">
            <button class="text-tool-button image-upload-button" type="button">${iconSvg("upload")} Image</button>
            <input id="moment-image-input" type="file" accept="image/*" hidden />
            <label class="image-scale-control">Image scale <input id="moment-image-scale" type="range" min="0.7" max="2.2" step="0.01" value="1" /></label>
            <button class="text-tool-button image-reset-button" type="button">${iconSvg("reset")}</button>
            <label>Size <input id="moment-text-size" type="number" min="10" max="140" step="1" /></label>
            <label>Weight
              <select id="moment-text-weight">
                <option value="400">Regular</option>
                <option value="500">Medium</option>
                <option value="600">Semi bold</option>
                <option value="700">Bold</option>
                <option value="800">Extra bold</option>
              </select>
            </label>
            <button class="text-tool-button" type="button" data-align="left">${iconSvg("align-left")}</button>
            <button class="text-tool-button" type="button" data-align="center">${iconSvg("align-center")}</button>
            <button class="text-tool-button" type="button" data-align="right">${iconSvg("align-right")}</button>
          </div>
          <div class="moment-post-preview-shell" id="moment-post-preview"></div>
          <div class="moment-modal-actions">
            <button class="secondary-button" id="moment-download-post" type="button">Download Post</button>
            <button class="tertiary-button" id="moment-edit-post" type="button">Edit Post</button>
          </div>
        </div>
        <div class="moment-modal-content">
          <div>
            <p class="eyebrow">${moment.type}</p>
            <h2 id="moment-modal-title">${moment.title}</h2>
          </div>
          <dl class="moment-details">
            <div><dt>Name</dt><dd>${moment.employeeName || moment.title}</dd></div>
            <div><dt>Date</dt><dd>${moment.date || moment.dueDate}</dd></div>
            <div><dt>Status</dt><dd><span class="moment-badge ${statusClass(moment.status)}">${moment.status}</span></dd></div>
          </dl>
          <section class="moment-copy-section">
            <h3>Internal Message</h3>
            <p id="moment-internal-message">${moment.internalMessage}</p>
            <button class="secondary-button full-width-button" id="copy-internal-message" type="button">Copy Internal Message</button>
          </section>
          <section class="moment-copy-section">
            <h3>Outlook Email</h3>
            <label class="field compact-field">
              <span>Subject</span>
              <input id="moment-email-subject" type="text" value="${escapeAttribute(moment.outlookSubject)}" readonly />
            </label>
            <label class="field compact-field">
              <span>Email body</span>
              <textarea id="moment-email-body" rows="4" readonly>${moment.outlookBody}</textarea>
            </label>
            <div class="button-row">
              <button class="secondary-button" id="copy-outlook-email" type="button">Copy Outlook Email</button>
              <button class="secondary-button" type="button" disabled>Create Outlook Draft</button>
            </div>
          </section>
          <p class="moment-reminder-note">${moment.reminder || "Review details before sending."}</p>
          <button class="primary-button full-width-button" id="mark-moment-done" type="button">${completedIds.has(moment.id) ? "Mark Undone" : "Mark Done"}</button>
        </div>
      </div>
    </section>
  `;

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeMomentModal();
  });
  overlay.querySelector(".moment-modal-close").addEventListener("click", closeMomentModal);

  const template = templateForMoment(moment);
  const postNode = template.node;
  overlay.querySelector("#moment-post-preview").replaceChildren(
    createScaledPreview(postNode, template.width, template.height)
  );
  setupInlineEditing(overlay, postNode, moment.templateType);

  overlay.querySelector("#moment-download-post").addEventListener("click", () => {
    downloadPostAsPng({
      node: postNode,
      width: template.width,
      height: template.height,
      fileName: `${moment.title}-${moment.templateType}-post`,
    });
  });
  overlay.querySelector("#copy-internal-message").addEventListener("click", () =>
    copyText(overlay.querySelector("#moment-internal-message").textContent, "Internal message copied")
  );
  overlay.querySelector("#copy-outlook-email").addEventListener("click", () => {
    const subject = overlay.querySelector("#moment-email-subject").value;
    const body = overlay.querySelector("#moment-email-body").value;
    copyText(`Subject: ${subject}\n\n${body}`, "Outlook email copied");
  });
  overlay.querySelector("#mark-moment-done").addEventListener("click", () => {
    if (completedIds.has(moment.id)) {
      completedIds.delete(moment.id);
      showMomentToast("Moment marked undone");
    } else {
      completedIds.add(moment.id);
      showMomentToast("Moment marked done");
    }
    saveCompletedMomentIds(completedIds);
    closeMomentModal();
    renderRows();
  });

  document.body.append(overlay);
}

function templateForMoment(moment) {
  const renderer = templateRenderers[moment.templateType] || templateRenderers.birthday;
  return {
    width: renderer.width,
    height: renderer.height,
    node: renderer.create(moment),
  };
}

function createScaledPreview(node, width, height) {
  const frame = document.createElement("div");
  frame.className = "moment-template-scale-frame";
  const maxPreviewWidth = window.innerWidth < 700 ? Math.min(320, window.innerWidth - 96) : 360;
  const maxPreviewHeight = window.innerHeight < 760 ? 400 : 470;
  const scale = Math.min(maxPreviewWidth / width, maxPreviewHeight / height, 1);
  frame.style.width = `${Math.round(width * scale)}px`;
  frame.style.height = `${Math.round(height * scale)}px`;
  node.style.transform = `scale(${scale})`;
  node.style.transformOrigin = "top left";
  frame.append(node);
  return frame;
}

function setupInlineEditing(overlay, postNode, templateType) {
  const editButton = overlay.querySelector("#moment-edit-post");
  const toolbar = overlay.querySelector("#moment-edit-toolbar");
  const sizeInput = overlay.querySelector("#moment-text-size");
  const weightSelect = overlay.querySelector("#moment-text-weight");
  const imageInput = overlay.querySelector("#moment-image-input");
  const imageScale = overlay.querySelector("#moment-image-scale");
  const imageUploadButton = overlay.querySelector(".image-upload-button");
  const imageResetButton = overlay.querySelector(".image-reset-button");
  const selectors = editableSelectorsByTemplate[templateType] || [];
  const editableNodes = selectors.flatMap((selector) => Array.from(postNode.querySelectorAll(selector)));
  const imageFrames = editableImageFrameSelectors.flatMap((selector) => Array.from(postNode.querySelectorAll(selector)));
  let activeTextNode = null;
  let activeImageFrame = null;
  let dragState = null;

  editButton.addEventListener("click", () => {
    const isEditing = overlay.classList.toggle("moment-editing");
    editButton.textContent = isEditing ? "Done Editing" : "Edit Post";
    editableNodes.forEach((node) => {
      node.contentEditable = isEditing ? "true" : "false";
      node.spellcheck = false;
      node.dataset.momentEditable = isEditing ? "true" : "false";
    });
    imageFrames.forEach((frame) => {
      frame.dataset.momentImageEditable = isEditing ? "true" : "false";
      initializeImageFrame(frame);
    });
    if (!isEditing) {
      activeTextNode = null;
      activeImageFrame = null;
      dragState = null;
      toolbar.classList.remove("is-visible");
      imageFrames.forEach((frame) => frame.classList.remove("is-active-image-frame"));
    }
  });

  editableNodes.forEach((node) => {
    node.addEventListener("click", (event) => {
      if (!overlay.classList.contains("moment-editing")) return;
      event.stopPropagation();
      activeTextNode = node;
      toolbar.classList.add("is-visible");
      sizeInput.value = parseInt(getComputedStyle(node).fontSize, 10) || "";
      weightSelect.value = normalizeWeight(getComputedStyle(node).fontWeight);
    });
  });

  postNode.addEventListener("pointerdown", (event) => {
    if (!overlay.classList.contains("moment-editing")) return;
    const frame = event.target.closest(editableImageFrameSelectors.join(","));
    if (!frame || !postNode.contains(frame)) return;
    event.preventDefault();
    activeImageFrame = selectImageFrame(frame, overlay);
    const state = readFrameState(frame);
    dragState = {
      frame,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: state.x,
      startY: state.y,
      scaleFactor: getRootScale(frame),
    };
    frame.setPointerCapture?.(event.pointerId);
  });

  postNode.addEventListener("pointermove", (event) => {
    if (!dragState) return;
    const dx = (event.clientX - dragState.startClientX) / dragState.scaleFactor;
    const dy = (event.clientY - dragState.startClientY) / dragState.scaleFactor;
    setFrameState(dragState.frame, {
      ...readFrameState(dragState.frame),
      x: dragState.startX + dx,
      y: dragState.startY + dy,
    });
  });

  postNode.addEventListener("pointerup", () => {
    dragState = null;
  });

  postNode.addEventListener("pointercancel", () => {
    dragState = null;
  });

  sizeInput.addEventListener("input", () => {
    if (activeTextNode && sizeInput.value) activeTextNode.style.fontSize = `${sizeInput.value}px`;
  });

  weightSelect.addEventListener("change", () => {
    if (activeTextNode) activeTextNode.style.fontWeight = weightSelect.value;
  });

  toolbar.querySelectorAll("[data-align]").forEach((button) => {
    button.addEventListener("click", () => {
      if (activeTextNode) activeTextNode.style.textAlign = button.dataset.align;
    });
  });

  imageUploadButton.addEventListener("click", () => {
    activeImageFrame = selectImageFrame(activeImageFrame || imageFrames[0], overlay);
    if (activeImageFrame) imageInput.click();
  });

  imageInput.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file || !activeImageFrame) return;
    const dataUrl = await readFileAsDataUrl(file);
    setFrameImage(activeImageFrame, dataUrl);
    imageInput.value = "";
  });

  imageScale.addEventListener("input", () => {
    if (!activeImageFrame) return;
    setFrameState(activeImageFrame, { ...readFrameState(activeImageFrame), scale: Number(imageScale.value) });
  });

  imageResetButton.addEventListener("click", () => {
    if (!activeImageFrame) return;
    setFrameState(activeImageFrame, { x: 0, y: 0, scale: 1 });
    imageScale.value = "1";
  });
}

function closeMomentModal() {
  document.querySelector(".moment-modal-overlay")?.remove();
}

function filteredMoments({ period, anchorDate, type, sort, completedIds }) {
  return mockMoments
    .filter((moment) => {
      const due = parseMomentDate(moment.rawDueDate);
      return isInPeriod(due, anchorDate, period);
    })
    .filter((moment) => type === "all" || moment.type === type)
    .sort((a, b) => {
      if (sort === "type") return a.type.localeCompare(b.type) || parseMomentDate(a.rawDueDate) - parseMomentDate(b.rawDueDate);
      if (sort === "status") {
        const statusA = completedIds.has(a.id) ? "Done" : a.status;
        const statusB = completedIds.has(b.id) ? "Done" : b.status;
        return statusA.localeCompare(statusB) || parseMomentDate(a.rawDueDate) - parseMomentDate(b.rawDueDate);
      }
      return parseMomentDate(a.rawDueDate) - parseMomentDate(b.rawDueDate);
    });
}

function isInPeriod(due, now, period) {
  if (period === "month") return due.getFullYear() === now.getFullYear() && due.getMonth() === now.getMonth();
  if (period === "year") return due.getFullYear() === now.getFullYear();
  const start = startOfWeek(now);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return due >= start && due < end;
}

function shiftPeriod(date, period, direction) {
  const next = new Date(date);
  if (period === "year") next.setFullYear(next.getFullYear() + direction);
  else if (period === "month") next.setMonth(next.getMonth() + direction);
  else next.setDate(next.getDate() + direction * 7);
  return next;
}

function periodLabel(period, date) {
  if (period === "year") return String(date.getFullYear());
  if (period === "month") return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(date);
  const start = startOfWeek(date);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const startLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(start);
  const endLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(end);
  return `${startLabel} - ${endLabel}`;
}

function startOfWeek(date) {
  const start = new Date(date);
  const day = start.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + diff);
  start.setHours(0, 0, 0, 0);
  return start;
}

function buildVisibleSummaryCards(moments, completedIds) {
  const activeMoments = moments.filter((moment) => !completedIds.has(moment.id));
  const birthdays = activeMoments.filter((moment) => moment.templateType === "birthday").length;
  const joiners = activeMoments.filter((moment) => ["onboarding", "welcome-kit"].includes(moment.templateType)).length;
  const recognition = activeMoments.filter((moment) => moment.templateType === "client-feedback").length;
  const events = activeMoments.filter((moment) => moment.templateType === "pulse-day").length;
  return [
    { label: "Birthdays Coming Up", value: String(birthdays), note: "In current view", tone: "birthday", icon: "cake" },
    { label: "New Joiners", value: String(joiners), note: "In current view", tone: "joiner", icon: "user-plus" },
    { label: "Recognition Pending", value: String(recognition), note: "In current view", tone: "recognition", icon: "message-star" },
    { label: "Events This Week", value: String(events), note: "In current view", tone: "event", icon: "calendar-event" },
  ];
}

function parseMomentDate(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date("2099-01-01T12:00:00");
  return new Date(`${value}T12:00:00`);
}

function readCompletedMomentIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem("prime.completedMoments.v2") || "[]"));
  } catch {
    return new Set();
  }
}

function saveCompletedMomentIds(ids) {
  localStorage.setItem("prime.completedMoments.v2", JSON.stringify([...ids]));
}

async function copyText(text, message) {
  await navigator.clipboard.writeText(text);
  showMomentToast(message);
}

function showMomentToast(message) {
  document.querySelector(".download-toast")?.remove();
  const toast = document.createElement("div");
  toast.className = "download-toast";
  toast.innerHTML = `<span>${message}</span><button type="button" aria-label="Dismiss message">x</button>`;
  toast.querySelector("button").addEventListener("click", () => toast.remove());
  document.body.append(toast);
}

function statusClass(status) {
  return `moment-status-${status.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function firstNameFrom(name) {
  return name.trim().split(/\s+/)[0] || name;
}

function clientLogoForMoment(moment) {
  const logos = {
    endsight: "endsight",
    "it-solutions": "itsolutions",
    "prime-internal": "prime",
  };
  return logos[moment.employee?.clientId] || "prime";
}

function escapeAttribute(value = "") {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function normalizeWeight(weight) {
  const numeric = parseInt(weight, 10);
  if (!Number.isFinite(numeric)) return "400";
  if (numeric >= 800) return "800";
  if (numeric >= 700) return "700";
  if (numeric >= 600) return "600";
  if (numeric >= 500) return "500";
  return "400";
}

function selectImageFrame(frame, root) {
  if (!frame) return null;
  root.querySelectorAll(".is-active-image-frame").forEach((item) => item.classList.remove("is-active-image-frame"));
  frame.classList.add("is-active-image-frame");
  root.querySelector("#moment-edit-toolbar")?.classList.add("is-visible");
  const scaleInput = root.querySelector("#moment-image-scale");
  if (scaleInput) scaleInput.value = readFrameState(frame).scale;
  return frame;
}

function initializeImageFrame(frame) {
  if (frame.dataset.imageEditorReady) return;
  frame.dataset.imageEditorReady = "true";
  const image = frame.querySelector(".employee-photo");
  if (!image) return;
  const state = readTransform(image.style.transform);
  frame.dataset.imageX = String(state.x);
  frame.dataset.imageY = String(state.y);
  frame.dataset.imageScale = String(state.scale);
}

function setFrameImage(frame, src) {
  let image = frame.querySelector(".employee-photo");
  if (!image) {
    frame.replaceChildren();
    image = document.createElement("img");
    image.className = "employee-photo";
    image.alt = "Employee image";
    frame.append(image);
  }
  image.src = src;
  setFrameState(frame, { x: 0, y: 0, scale: 1 });
}

function readFrameState(frame) {
  const image = frame.querySelector(".employee-photo");
  const parsed = image ? readTransform(image.style.transform) : { x: 0, y: 0, scale: 1 };
  return {
    x: Number(frame.dataset.imageX ?? parsed.x) || 0,
    y: Number(frame.dataset.imageY ?? parsed.y) || 0,
    scale: Number(frame.dataset.imageScale ?? parsed.scale) || 1,
  };
}

function setFrameState(frame, state) {
  frame.dataset.imageX = String(state.x);
  frame.dataset.imageY = String(state.y);
  frame.dataset.imageScale = String(state.scale);
  const image = frame.querySelector(".employee-photo");
  if (image) image.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale})`;
}

function readTransform(transform = "") {
  const translate = transform.match(/translate\(([-0-9.]+)px,\s*([-0-9.]+)px\)/);
  const scale = transform.match(/scale\(([-0-9.]+)\)/);
  return {
    x: translate ? Number(translate[1]) : 0,
    y: translate ? Number(translate[2]) : 0,
    scale: scale ? Number(scale[1]) : 1,
  };
}

function getRootScale(element) {
  const root = element.closest(".post-canvas");
  if (!root) return 1;
  const transform = getComputedStyle(root).transform;
  if (!transform || transform === "none") return 1;
  const matrix = new DOMMatrixReadOnly(transform);
  return matrix.a || 1;
}

function iconSvg(name) {
  const icons = {
    cake: '<path d="M3 20h18" /><path d="M4 16h16v4h-16z" /><path d="M7 12h10a3 3 0 0 1 3 3v1h-16v-1a3 3 0 0 1 3 -3z" /><path d="M8 8v4" /><path d="M12 8v4" /><path d="M16 8v4" /><path d="M8 5l0 .01" /><path d="M12 5l0 .01" /><path d="M16 5l0 .01" />',
    "user-plus": '<path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0" /><path d="M16 19h6" /><path d="M19 16v6" /><path d="M6 21v-2a4 4 0 0 1 4 -4h4" />',
    "calendar-event": '<path d="M4 5h16a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2z" /><path d="M16 3v4" /><path d="M8 3v4" /><path d="M4 11h16" /><path d="M8 15h2v2h-2z" />',
    "message-star": '<path d="M8 9h8" /><path d="M8 13h4" /><path d="M10 19l-4 2v-4h-1a3 3 0 0 1 -3 -3v-6a3 3 0 0 1 3 -3h14a3 3 0 0 1 3 3v3" /><path d="M17.8 20.8l-2.15 1.13l.41 -2.4l-1.74 -1.7l2.41 -.35l1.07 -2.18l1.08 2.18l2.4 .35l-1.74 1.7l.42 2.4z" />',
    "arrow-up": '<path d="M12 5l0 14" /><path d="M18 11l-6 -6" /><path d="M6 11l6 -6" />',
    "align-left": '<path d="M4 6h16" /><path d="M4 12h10" /><path d="M4 18h14" />',
    "align-center": '<path d="M4 6h16" /><path d="M8 12h8" /><path d="M6 18h12" />',
    "align-right": '<path d="M4 6h16" /><path d="M10 12h10" /><path d="M6 18h14" />',
    upload: '<path d="M12 3v12" /><path d="M7 8l5 -5l5 5" /><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-4" />',
    reset: '<path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4" /><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4" />',
    "chevron-left": '<path d="M15 6l-6 6l6 6" />',
    "chevron-right": '<path d="M9 6l6 6l-6 6" />',
  };
  return `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons["calendar-event"]}</svg>`;
}
