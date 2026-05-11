export function imageAdjustmentControlsHtml(idPrefix, imageAdjust) {
  return `
    <details class="accordion">
      <summary>Image Adjustment</summary>
      <div class="accordion-body">
        ${rangeField(`${idPrefix}-scale`, "Scale", imageAdjust.scale, 1, 2, 0.01)}
        ${rangeField(`${idPrefix}-x`, "X position", imageAdjust.x, -180, 180, 1)}
        ${rangeField(`${idPrefix}-y`, "Y position", imageAdjust.y, -180, 180, 1)}
        <button class="tertiary-button" id="${idPrefix}-reset-image" type="button">Reset image</button>
      </div>
    </details>
  `;
}

export function photoAssistButtonHtml(idPrefix) {
  return `
    <button class="tertiary-button photo-assist-trigger" id="${idPrefix}-photo-assist" type="button">
      Adjust Photo
    </button>
  `;
}

export function typographyControlsHtml(idPrefix, typography, variant = "birthday") {
  const messageLabel = variant === "birthday" ? "Birthday message" : "Intro paragraph";
  return `
    <details class="accordion">
      <summary>Advanced Styling</summary>
      <div class="accordion-body">
        ${numberField(`${idPrefix}-name-font-size`, "Employee name font size", typography.nameFontSize, 28, 86)}
        ${selectField(`${idPrefix}-name-font-weight`, "Employee name font weight", typography.nameFontWeight, [
          [400, "Regular"],
          [600, "Semi bold"],
          [700, "Bold"],
          [800, "Extra bold"],
        ])}
        ${numberField(`${idPrefix}-message-font-size`, `${messageLabel} font size`, typography.messageFontSize, 16, 42)}
        ${numberField(`${idPrefix}-message-line-height`, `${messageLabel} line height`, typography.messageLineHeight, 1, 1.8, 0.01)}
      </div>
    </details>
  `;
}

function rangeField(id, label, value, min, max, step) {
  return `
    <label class="field compact-field">
      <span>${label}</span>
      <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" />
    </label>
  `;
}

function numberField(id, label, value, min, max, step = 1) {
  return `
    <label class="field compact-field">
      <span>${label}</span>
      <input id="${id}" type="number" min="${min}" max="${max}" step="${step}" value="${value}" />
    </label>
  `;
}

function selectField(id, label, value, options) {
  return `
    <label class="field compact-field">
      <span>${label}</span>
      <select id="${id}">
        ${options.map(([optionValue, text]) => `<option value="${optionValue}" ${Number(value) === Number(optionValue) ? "selected" : ""}>${text}</option>`).join("")}
      </select>
    </label>
  `;
}

export function bindImageAdjustmentControls(root, idPrefix, state, defaults, render) {
  const fields = {
    scale: root.querySelector(`#${idPrefix}-scale`),
    x: root.querySelector(`#${idPrefix}-x`),
    y: root.querySelector(`#${idPrefix}-y`),
  };

  Object.entries(fields).forEach(([key, input]) => {
    input.addEventListener("input", (event) => {
      state.imageAdjust[key] = Number(event.target.value);
      render();
    });
  });

  root.querySelector(`#${idPrefix}-reset-image`).addEventListener("click", () => {
    state.imageAdjust = { ...defaults };
    fields.scale.value = state.imageAdjust.scale;
    fields.x.value = state.imageAdjust.x;
    fields.y.value = state.imageAdjust.y;
    render();
  });
}

export function bindPhotoAssist(root, idPrefix, state, defaults, render, options) {
  const trigger = root.querySelector(`#${idPrefix}-photo-assist`);
  if (!trigger) return;

  trigger.addEventListener("click", () => {
    openPhotoAssist({
      title: options.title || "Adjust Photo",
      state,
      defaults,
      render,
      createTemplate: options.createTemplate,
      width: options.width,
      height: options.height,
    });
  });
}

export function bindTypographyControls(root, idPrefix, state, render) {
  const bindings = {
    nameFontSize: root.querySelector(`#${idPrefix}-name-font-size`),
    nameFontWeight: root.querySelector(`#${idPrefix}-name-font-weight`),
    messageFontSize: root.querySelector(`#${idPrefix}-message-font-size`),
    messageLineHeight: root.querySelector(`#${idPrefix}-message-line-height`),
  };

  Object.entries(bindings).forEach(([key, input]) => {
    input.addEventListener("input", (event) => {
      state.typography[key] = Number(event.target.value);
      render();
    });
  });
}

export function attachImageDrag(previewRoot, state, render) {
  const frame = previewRoot.querySelector("[data-image-drag-surface]");
  if (!frame) return;

  let start = null;
  frame.addEventListener("pointerdown", (event) => {
    if (!state.employeeImage) return;
    frame.setPointerCapture(event.pointerId);
    start = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      x: state.imageAdjust.x,
      y: state.imageAdjust.y,
    };
  });

  frame.addEventListener("pointermove", (event) => {
    if (!start) return;
    const scale = getPreviewScale(frame);
    state.imageAdjust.x = Math.max(-180, Math.min(180, start.x + (event.clientX - start.pointerX) / scale));
    state.imageAdjust.y = Math.max(-180, Math.min(180, start.y + (event.clientY - start.pointerY) / scale));
    updatePreviewImage(frame, state.imageAdjust);
    syncImageSliders(state.imageAdjust);
  });

  frame.addEventListener("pointerup", () => {
    start = null;
    render();
  });
}

function openPhotoAssist({ title, state, defaults, render, createTemplate, width, height }) {
  const draft = { ...defaults, ...(state.imageAdjust || {}) };
  const overlay = document.createElement("div");
  overlay.className = "photo-assist-overlay";
  overlay.innerHTML = `
    <section class="photo-assist-modal" role="dialog" aria-modal="true" aria-labelledby="photo-assist-title">
      <div class="photo-assist-header">
        <div>
          <p class="eyebrow">Photo Assist</p>
          <h2 id="photo-assist-title">${title}</h2>
          <p>Fine-tune the crop only when a photo needs it.</p>
        </div>
        <button class="moment-modal-close" type="button" aria-label="Close photo assist">x</button>
      </div>
      <div class="photo-assist-body">
        <div class="photo-assist-preview-wrap">
          <div class="photo-assist-preview" style="width:${Math.round(width * 0.32)}px;height:${Math.round(height * 0.32)}px;"></div>
        </div>
        <div class="photo-assist-controls">
          ${rangeField("photo-assist-scale", "Zoom", draft.scale, 0.7, 2.4, 0.01)}
          ${rangeField("photo-assist-x", "Move left / right", draft.x, -220, 220, 1)}
          ${rangeField("photo-assist-y", "Move up / down", draft.y, -220, 220, 1)}
          <div class="button-row photo-assist-actions">
            <button class="tertiary-button" id="photo-assist-reset" type="button">Reset</button>
            <button class="secondary-button" id="photo-assist-save" type="button">Save adjustment</button>
          </div>
        </div>
      </div>
    </section>
  `;

  const preview = overlay.querySelector(".photo-assist-preview");
  const fields = {
    scale: overlay.querySelector("#photo-assist-scale"),
    x: overlay.querySelector("#photo-assist-x"),
    y: overlay.querySelector("#photo-assist-y"),
  };

  const renderDraft = () => {
    preview.replaceChildren(createTemplate({ ...state, imageAdjust: draft }));
    const canvas = preview.firstElementChild;
    if (canvas) {
      canvas.style.transform = "scale(0.32)";
      canvas.style.transformOrigin = "top left";
    }
    attachDraftDrag(preview, draft, renderDraft);
  };

  Object.entries(fields).forEach(([key, input]) => {
    input.addEventListener("input", (event) => {
      draft[key] = Number(event.target.value);
      renderDraft();
    });
  });

  overlay.querySelector("#photo-assist-reset").addEventListener("click", () => {
    Object.assign(draft, defaults);
    fields.scale.value = draft.scale;
    fields.x.value = draft.x;
    fields.y.value = draft.y;
    renderDraft();
  });

  overlay.querySelector("#photo-assist-save").addEventListener("click", () => {
    state.imageAdjust = { ...draft };
    render();
    overlay.remove();
  });

  overlay.querySelector(".moment-modal-close").addEventListener("click", () => overlay.remove());
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) overlay.remove();
  });

  document.body.append(overlay);
  renderDraft();
}

function attachDraftDrag(previewRoot, draft, render) {
  const frame = previewRoot.querySelector("[data-image-drag-surface]");
  if (!frame) return;
  let start = null;
  frame.addEventListener("pointerdown", (event) => {
    if (!frame.querySelector(".employee-photo")) return;
    frame.setPointerCapture(event.pointerId);
    start = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      x: draft.x,
      y: draft.y,
    };
  });
  frame.addEventListener("pointermove", (event) => {
    if (!start) return;
    const scale = getPreviewScale(frame);
    draft.x = Math.max(-220, Math.min(220, start.x + (event.clientX - start.pointerX) / scale));
    draft.y = Math.max(-220, Math.min(220, start.y + (event.clientY - start.pointerY) / scale));
    updatePreviewImage(frame, draft);
    const xInput = previewRoot.closest(".photo-assist-modal")?.querySelector("#photo-assist-x");
    const yInput = previewRoot.closest(".photo-assist-modal")?.querySelector("#photo-assist-y");
    if (xInput) xInput.value = draft.x;
    if (yInput) yInput.value = draft.y;
  });
  frame.addEventListener("pointerup", () => {
    start = null;
    render();
  });
}

function getPreviewScale(node) {
  const canvas = node.closest(".post-canvas");
  if (!canvas) return 1;
  const rect = canvas.getBoundingClientRect();
  return rect.width / Number(canvas.dataset.exportWidth || rect.width);
}

function updatePreviewImage(frame, imageAdjust) {
  const image = frame.querySelector(".employee-photo");
  if (!image) return;
  image.style.transform = `translate(${imageAdjust.x}px, ${imageAdjust.y}px) scale(${imageAdjust.scale})`;
}

function syncImageSliders(imageAdjust) {
  const activePrefix = document.querySelector(".generator-panel:not([hidden])")?.dataset.generator;
  if (!activePrefix) return;
  const xInput = document.querySelector(`#${activePrefix}-x`);
  const yInput = document.querySelector(`#${activePrefix}-y`);
  if (xInput) xInput.value = imageAdjust.x;
  if (yInput) yInput.value = imageAdjust.y;
}
