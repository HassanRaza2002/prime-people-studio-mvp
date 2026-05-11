const editableSelectors = [
  ".employee-name-pill",
  ".birthday-message",
  ".onboarding-meet",
  ".onboarding-intro",
  ".onboarding-welcome strong",
  ".onboarding-designation",
  ".pulse-section-title",
  ".pulse-description",
  ".pulse-block-description",
  ".pulse-time-box span",
  ".promotion-name",
  ".promotion-new-designation",
  ".promotion-old-designation",
  ".client-feedback-text",
  ".client-feedback-name",
  ".email-banner-heading",
];

const imageFrameSelectors = [
  ".birthday-photo-frame",
  ".onboarding-photo-frame",
  ".promotion-photo-frame",
  ".profile-photo-frame",
];

export function attachInlinePostEditor(panel) {
  const previewCard = panel.querySelector(".preview-card");
  const previewStage = panel.querySelector(".preview-stage");
  const cardHeading = previewCard?.querySelector(".card-heading");
  if (!previewCard || !previewStage || !cardHeading) return;

  const editor = document.createElement("div");
  editor.className = "inline-edit-shell";
  editor.innerHTML = `
    <button class="tertiary-button inline-edit-toggle" type="button">Edit Live</button>
    <div class="inline-edit-toolbar" aria-label="Live text tools">
      <button class="text-tool-button image-upload-button" type="button">${iconSvg("upload")} Image</button>
      <input class="inline-image-input" type="file" accept="image/*" hidden />
      <label class="image-scale-control">Image scale <input class="inline-image-scale" type="range" min="0.7" max="2.2" step="0.01" value="1" /></label>
      <button class="text-tool-button image-reset-button" type="button">${iconSvg("reset")}</button>
      <label>Size <input class="inline-text-size" type="number" min="10" max="160" step="1" /></label>
      <label>Weight
        <select class="inline-text-weight">
          <option value="400">Regular</option>
          <option value="500">Medium</option>
          <option value="600">Semi bold</option>
          <option value="700">Bold</option>
          <option value="800">Extra bold</option>
        </select>
      </label>
      <button class="text-tool-button" type="button" data-inline-align="left">${iconSvg("align-left")}</button>
      <button class="text-tool-button" type="button" data-inline-align="center">${iconSvg("align-center")}</button>
      <button class="text-tool-button" type="button" data-inline-align="right">${iconSvg("align-right")}</button>
    </div>
  `;
  cardHeading.append(editor);

  const toggleButton = editor.querySelector(".inline-edit-toggle");
  const toolbar = editor.querySelector(".inline-edit-toolbar");
  const sizeInput = editor.querySelector(".inline-text-size");
  const weightSelect = editor.querySelector(".inline-text-weight");
  const imageInput = editor.querySelector(".inline-image-input");
  const imageScale = editor.querySelector(".inline-image-scale");
  const imageUploadButton = editor.querySelector(".image-upload-button");
  const imageResetButton = editor.querySelector(".image-reset-button");
  let activeTextNode = null;
  let activeImageFrame = null;
  let dragState = null;

  const editableNodes = () => editableSelectors.flatMap((selector) => Array.from(previewStage.querySelectorAll(selector)));
  const imageFrames = () => imageFrameSelectors.flatMap((selector) => Array.from(previewStage.querySelectorAll(selector)));
  const setEditing = (enabled) => {
    previewCard.classList.toggle("inline-editing", enabled);
    toggleButton.textContent = enabled ? "Done Editing" : "Edit Live";
    editableNodes().forEach((node) => {
      node.contentEditable = enabled ? "true" : "false";
      node.spellcheck = false;
      node.dataset.inlineEditable = enabled ? "true" : "false";
    });
    imageFrames().forEach((frame) => {
      frame.dataset.inlineImageEditable = enabled ? "true" : "false";
      initializeImageFrame(frame);
    });
    if (!enabled) {
      activeTextNode = null;
      activeImageFrame = null;
      dragState = null;
      toolbar.classList.remove("is-visible");
      imageFrames().forEach((frame) => frame.classList.remove("is-active-image-frame"));
    }
  };

  toggleButton.addEventListener("click", () => setEditing(!previewCard.classList.contains("inline-editing")));

  previewStage.addEventListener("click", (event) => {
    if (!previewCard.classList.contains("inline-editing")) return;
    const target = event.target.closest(editableSelectors.join(","));
    if (!target || !previewStage.contains(target)) return;
    event.stopPropagation();
    activeTextNode = target;
    toolbar.classList.add("is-visible");
    sizeInput.value = parseInt(getComputedStyle(target).fontSize, 10) || "";
    weightSelect.value = normalizeWeight(getComputedStyle(target).fontWeight);
  });

  previewStage.addEventListener("pointerdown", (event) => {
    if (!previewCard.classList.contains("inline-editing")) return;
    const frame = event.target.closest(imageFrameSelectors.join(","));
    if (!frame || !previewStage.contains(frame)) return;
    event.preventDefault();
    activeImageFrame = selectImageFrame(frame);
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

  previewStage.addEventListener("pointermove", (event) => {
    if (!dragState) return;
    const dx = (event.clientX - dragState.startClientX) / dragState.scaleFactor;
    const dy = (event.clientY - dragState.startClientY) / dragState.scaleFactor;
    setFrameState(dragState.frame, {
      ...readFrameState(dragState.frame),
      x: dragState.startX + dx,
      y: dragState.startY + dy,
    });
  });

  previewStage.addEventListener("pointerup", () => {
    dragState = null;
  });

  previewStage.addEventListener("pointercancel", () => {
    dragState = null;
  });

  sizeInput.addEventListener("input", () => {
    if (activeTextNode && sizeInput.value) activeTextNode.style.fontSize = `${sizeInput.value}px`;
  });

  weightSelect.addEventListener("change", () => {
    if (activeTextNode) activeTextNode.style.fontWeight = weightSelect.value;
  });

  toolbar.querySelectorAll("[data-inline-align]").forEach((button) => {
    button.addEventListener("click", () => {
      if (activeTextNode) activeTextNode.style.textAlign = button.dataset.inlineAlign;
    });
  });

  imageUploadButton.addEventListener("click", () => {
    activeImageFrame = selectImageFrame(activeImageFrame || imageFrames()[0]);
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
  });

  const observer = new MutationObserver(() => {
    if (previewCard.classList.contains("inline-editing")) setEditing(true);
  });
  observer.observe(previewStage, { childList: true, subtree: true });
}

function selectImageFrame(frame) {
  if (!frame) return null;
  frame.closest(".preview-stage")?.querySelectorAll(".is-active-image-frame").forEach((item) => {
    item.classList.remove("is-active-image-frame");
  });
  frame.classList.add("is-active-image-frame");
  const toolbar = frame.closest(".preview-card")?.querySelector(".inline-edit-toolbar");
  toolbar?.classList.add("is-visible");
  const scaleInput = frame.closest(".preview-card")?.querySelector(".inline-image-scale");
  const state = readFrameState(frame);
  if (scaleInput) scaleInput.value = state.scale;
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
  if (image) {
    image.style.objectPosition = `calc(50% + ${state.x}px) calc(50% + ${state.y}px)`;
    image.style.transform = `scale(${state.scale})`;
  }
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

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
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

function iconSvg(name) {
  const icons = {
    "align-left": '<path d="M4 6h16" /><path d="M4 12h10" /><path d="M4 18h14" />',
    "align-center": '<path d="M4 6h16" /><path d="M8 12h8" /><path d="M6 18h12" />',
    "align-right": '<path d="M4 6h16" /><path d="M10 12h10" /><path d="M6 18h14" />',
    upload: '<path d="M12 3v12" /><path d="M7 8l5 -5l5 5" /><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-4" />',
    reset: '<path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4" /><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4" />',
  };
  return `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
}
