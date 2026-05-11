import { slugify } from "./domUtils.js";

export async function downloadPostAsPng({ node, width, height, fileName }) {
  if (!node) return;

  try {
    await document.fonts?.ready;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");

    await drawPostNode(context, node);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((result) => (result ? resolve(result) : reject(new Error("PNG export returned an empty file."))), "image/png");
    });

    const pngUrl = URL.createObjectURL(blob);
    const downloadLink = document.createElement("a");
    downloadLink.download = `${slugify(fileName)}.png`;
    downloadLink.href = pngUrl;
    document.body.append(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    showDownloadFallback(downloadLink.download, pngUrl);
  } catch (error) {
    console.error(error);
    alert(`PNG download failed: ${error.message || "Please refresh the page and try again."}`);
  }
}

function showDownloadFallback(fileName, url) {
  document.querySelector(".download-toast")?.remove();

  const toast = document.createElement("div");
  toast.className = "download-toast";
  toast.innerHTML = `
    <span>Download ready</span>
    <a href="${url}" download="${fileName}">Save PNG</a>
    <button type="button" aria-label="Dismiss download message">×</button>
  `;

  toast.querySelector("button").addEventListener("click", () => {
    toast.remove();
    URL.revokeObjectURL(url);
  });

  document.body.append(toast);
}

async function drawPostNode(context, root) {
  const layers = [...root.querySelectorAll(".post-layer")].sort((a, b) => zIndexOf(a) - zIndexOf(b));

  for (const layer of layers) {
    if (layer.tagName === "IMG") {
      await drawImageLayer(context, layer);
      continue;
    }

    if (
      layer.classList.contains("birthday-photo-frame") ||
      layer.classList.contains("onboarding-photo-frame") ||
      layer.classList.contains("promotion-photo-frame") ||
      layer.classList.contains("profile-photo-frame")
    ) {
      await drawPhotoFrame(context, layer);
      continue;
    }

    if (layer.classList.contains("pulse-icon-card")) {
      drawRoundedBox(context, layer);
      continue;
    }

    if (layer.classList.contains("profile-photo-asset-frame")) {
      drawProfilePhotoFrame(context, layer);
      continue;
    }

    if (layer.classList.contains("pulse-time-box")) {
      await drawTimeBox(context, layer);
      continue;
    }

    if (layer.classList.contains("pulse-edition-tag")) {
      drawRectBackedText(context, layer);
      continue;
    }

    if (layer.classList.contains("employee-name-pill")) {
      drawPillText(context, layer);
      continue;
    }

    if (layer.classList.contains("onboarding-welcome")) {
      drawWelcomeText(context, layer);
      continue;
    }

    drawTextLayer(context, layer);
  }
}

function drawRectBackedText(context, element) {
  const box = absoluteBox(element);
  const style = getComputedStyle(element);

  context.save();
  context.translate(box.x + box.width / 2, box.y + box.height / 2);
  if (style.transform && style.transform !== "none") {
    const matrix = new DOMMatrixReadOnly(style.transform);
    const angle = Math.atan2(matrix.b, matrix.a);
    context.rotate(angle);
  }

  context.fillStyle = style.backgroundColor;
  context.fillRect(-box.width / 2, -box.height / 2, box.width, box.height);
  context.fillStyle = style.color;
  context.font = fontFromStyle(style);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(element.textContent.trim(), 0, 1, box.width - 36);
  context.restore();
}

async function drawImageLayer(context, imageElement) {
  const box = absoluteBox(imageElement);
  const image = await loadSafeImage(imageElement.currentSrc || imageElement.src);

  if (imageElement.classList.contains("onboarding-client-logo")) {
    drawContainedImage(context, image, box, imageElement);
    return;
  }

  context.drawImage(image, box.x, box.y, box.width, box.height);
}

function drawContainedImage(context, image, box, imageElement) {
  const style = getComputedStyle(imageElement);
  const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  const horizontalAlign = style.objectPosition?.split(" ")[0] || "center";
  const x = horizontalAlign === "left" ? box.x : box.x + (box.width - width) / 2;
  const y = box.y + (box.height - height) / 2;

  context.drawImage(image, x, y, width, height);
}

async function drawPhotoFrame(context, frame) {
  const box = absoluteBox(frame);
  const style = getComputedStyle(frame);
  const radius = radiusFromStyle(style, box);

  context.save();
  roundedRect(context, box.x, box.y, box.width, box.height, radius);
  context.fillStyle = style.backgroundColor || "#d6d6d6";
  context.fill();
  context.clip();

  const imageElement = frame.querySelector(".employee-photo");
  if (imageElement) {
    const image = await loadSafeImage(imageElement.currentSrc || imageElement.src);
    const transform = readImageTransform(imageElement);
    const cover = objectFitCover(image, box.width, box.height);
    context.drawImage(
      image,
      box.x + cover.x + transform.x,
      box.y + cover.y + transform.y,
      cover.width * transform.scale,
      cover.height * transform.scale
    );
  }

  context.restore();
}

function drawPillText(context, element) {
  const box = absoluteBox(element);
  const style = getComputedStyle(element);
  const radius = parseFloat(style.borderRadius) || box.height / 2;

  context.save();
  roundedRect(context, box.x, box.y, box.width, box.height, radius);
  context.fillStyle = style.backgroundColor;
  context.fill();
  context.fillStyle = style.color;
  context.font = fontFromStyle(style);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(element.textContent.trim(), box.x + box.width / 2, box.y + box.height / 2 + 1, box.width - 30);
  context.restore();
}

function drawRoundedBox(context, element) {
  const box = absoluteBox(element);
  const style = getComputedStyle(element);
  const radius = radiusFromStyle(style, box);

  context.save();
  roundedRect(context, box.x, box.y, box.width, box.height, radius);
  context.fillStyle = style.backgroundColor || "#001525";
  context.fill();
  context.restore();
}

function drawProfilePhotoFrame(context, element) {
  const box = absoluteBox(element);
  const radius = Math.min(box.width, box.height) / 2;
  const gradient = context.createLinearGradient(box.x, box.y, box.x + box.width, box.y + box.height);
  gradient.addColorStop(0, "#48c7ef");
  gradient.addColorStop(0.54, "#bceefa");
  gradient.addColorStop(1, "#63ceef");

  context.save();
  roundedRect(context, box.x, box.y, box.width, box.height, radius);
  context.fillStyle = gradient;
  context.fill();
  context.restore();
}

async function drawTimeBox(context, element) {
  const box = absoluteBox(element);
  const style = getComputedStyle(element);
  const radius = parseFloat(style.borderRadius) || box.height / 2;
  const borderWidth = parseFloat(style.borderWidth) || 1;

  context.save();
  roundedRect(context, box.x, box.y, box.width, box.height, radius);
  context.strokeStyle = style.borderColor || "#001525";
  context.lineWidth = borderWidth;
  context.stroke();

  const iconElement = element.querySelector("img");
  if (iconElement) {
    const icon = await loadSafeImage(iconElement.currentSrc || iconElement.src);
    context.drawImage(icon, box.x + 16, box.y + 4, 56, 56);
  }

  const textElement = element.querySelector("span");
  const textStyle = getComputedStyle(textElement);
  context.fillStyle = textStyle.color || "#001525";
  context.font = fontFromStyle(textStyle);
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(textElement.textContent.trim(), box.x + 88, box.y + box.height / 2 + 1, box.width - 104);
  context.restore();
}

function drawTextLayer(context, element) {
  const text = textWithBreaks(element);
  if (!text) return;

  const box = absoluteBox(element);
  const style = getComputedStyle(element);
  const fontSize = parseFloat(style.fontSize) || 24;
  const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.2;

  context.save();
  context.fillStyle = style.color || "#000";
  context.font = fontFromStyle(style);
  context.textAlign = style.textAlign === "right" ? "right" : style.textAlign === "center" ? "center" : "left";
  context.textBaseline = "top";

  const x = context.textAlign === "right" ? box.x + box.width : context.textAlign === "center" ? box.x + box.width / 2 : box.x;
  const maxWidth = box.width;
  const lines = wrapLines(context, text, maxWidth);
  lines.forEach((line, index) => context.fillText(line, x, box.y + index * lineHeight, maxWidth));
  context.restore();
}

function drawWelcomeText(context, element) {
  const box = absoluteBox(element);
  const style = getComputedStyle(element);
  const prefix = element.querySelector("span")?.textContent || "Welcome ";
  const name = element.querySelector("strong")?.textContent || "";

  context.save();
  context.font = fontFromStyle(style);
  context.textBaseline = "top";
  context.textAlign = "left";

  const prefixWidth = context.measureText(prefix).width;
  const nameWidth = context.measureText(name).width;
  const startX = box.x + (box.width - prefixWidth - nameWidth) / 2;

  context.fillStyle = style.color || "#fff";
  context.fillText(prefix, startX, box.y, box.width);
  context.fillStyle = getComputedStyle(element.querySelector("strong")).color || "#2db8ed";
  context.fillText(name, startX + prefixWidth, box.y, box.width);
  context.restore();
}

function absoluteBox(element) {
  const style = getComputedStyle(element);
  const parent = element.offsetParent;
  const parentWidth = parent?.clientWidth || 1080;
  const width = element.offsetWidth || parseFloat(style.width);
  const height = element.offsetHeight || parseFloat(style.height);
  let x = Number.isFinite(parseFloat(style.left)) ? parseFloat(style.left) : parentWidth - parseFloat(style.right) - width;
  const y = parseFloat(style.top);

  if (style.transform && style.transform !== "none") {
    const matrix = new DOMMatrixReadOnly(style.transform);
    x += matrix.m41;
  }

  return { x, y, width, height };
}

function fontFromStyle(style) {
  return `${style.fontStyle || "normal"} ${style.fontWeight || 400} ${style.fontSize} ${style.fontFamily}`;
}

function radiusFromStyle(style, box) {
  const radius = style.borderRadius || "";
  if (radius.includes("%")) return Math.min(box.width, box.height) / 2;
  return parseFloat(radius) || 0;
}

function wrapLines(context, text, maxWidth) {
  return text.split(/\n/).flatMap((paragraph) => {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) return [""];
    const lines = [];
    let line = "";

    words.forEach((word) => {
      const next = line ? `${line} ${word}` : word;
      if (context.measureText(next).width <= maxWidth || !line) {
        line = next;
      } else {
        lines.push(line);
        line = word;
      }
    });

    lines.push(line);
    return lines;
  });
}

function textWithBreaks(element) {
  const clone = element.cloneNode(true);
  clone.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  return clone.textContent.replace(/[ \t]+\n/g, "\n").replace(/\n[ \t]+/g, "\n").trim();
}

function objectFitCover(image, frameWidth, frameHeight) {
  const scale = Math.max(frameWidth / image.naturalWidth, frameHeight / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  return {
    x: (frameWidth - width) / 2,
    y: (frameHeight - height) / 2,
    width,
    height,
  };
}

function readImageTransform(imageElement) {
  const style = imageElement.style.transform || "";
  const translate = style.match(/translate\(([-0-9.]+)px,\s*([-0-9.]+)px\)/);
  const scale = style.match(/scale\(([-0-9.]+)\)/);
  const frame = imageElement.closest("[data-image-x], [data-image-y], [data-image-scale]");
  return {
    x: translate ? Number(translate[1]) : Number(frame?.dataset.imageX || 0),
    y: translate ? Number(translate[2]) : Number(frame?.dataset.imageY || 0),
    scale: scale ? Number(scale[1]) : Number(frame?.dataset.imageScale || 1),
  };
}

function roundedRect(context, x, y, width, height, radius) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.lineTo(x + width - safeRadius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
  context.lineTo(x + width, y + height - safeRadius);
  context.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
  context.lineTo(x + safeRadius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
  context.lineTo(x, y + safeRadius);
  context.quadraticCurveTo(x, y, x + safeRadius, y);
  context.closePath();
}

function zIndexOf(element) {
  const value = Number(getComputedStyle(element).zIndex);
  return Number.isFinite(value) ? value : 0;
}

async function loadSafeImage(src) {
  if (isSvgUrl(src)) {
    const svg = await fetchSvg(src);
    if (/foreignObject/i.test(svg)) {
      throw new Error(`Unsafe SVG asset in PNG export: ${new URL(src, window.location.href).pathname}`);
    }
    const extractedRaster = extractEmbeddedRasterFromSvgText(svg);
    if (extractedRaster) return loadImage(extractedRaster);
    return loadImage(svgTextToDataUrl(svg));
  }

  return loadImage(src);
}

async function fetchSvg(src) {
  const response = await fetch(src);
  return response.text();
}

function extractEmbeddedRasterFromSvgText(svg) {
  const match = svg.match(/(?:xlink:href|href)="(data:image\/(?:png|jpeg|jpg|webp);base64,[^"]+)"/i);
  return match?.[1] || "";
}

function svgTextToDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function isSvgUrl(src) {
  return /\.svg(?:$|\?)/i.test(new URL(src, window.location.href).pathname);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (!src.startsWith("data:")) {
      image.crossOrigin = "anonymous";
    }
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}
