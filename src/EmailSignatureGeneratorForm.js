import { escapeHtml, readFileAsDataUrl } from "./domUtils.js";
import { buildEmailSignatureHtml, createEmailSignaturePreview } from "./EmailSignatureTemplate.js";
import { emailSignatureTemplateConfig } from "./templateConfig.js";

export function createEmailSignatureGeneratorForm(initialState = {}) {
  const state = { ...emailSignatureTemplateConfig.defaults, employeeImage: "", ...initialState };
  const container = document.createElement("div");
  container.className = "post-generation-grid";
  container.innerHTML = `
    <section class="card form-card" aria-labelledby="email-signature-generator-title">
      <div class="card-heading"><div><p class="eyebrow">Generator</p><h2 id="email-signature-generator-title">Email Signature</h2></div></div>
      <label class="field"><span>Employee photo</span><input id="signature-employee-image" type="file" accept="image/*" /></label>
      ${textInput("signature-full-name", "Full name", state.fullName)}
      ${textInput("signature-designation", "Designation", state.designation)}
      ${textInput("signature-email", "Email", state.email)}
      ${textInput("signature-phone", "Phone number", state.phone)}
      <div class="button-row signature-actions">
        <button class="secondary-button" id="signature-copy-button" type="button">Copy Signature</button>
        <button class="secondary-button" id="signature-copy-html-button" type="button">Copy HTML</button>
      </div>
      <button class="secondary-button full-width-button" id="signature-download-html-button" type="button">Download HTML</button>
    </section>
    <section class="card preview-card" aria-labelledby="email-signature-preview-title">
      <div class="card-heading"><div><p class="eyebrow">Live preview</p><h2 id="email-signature-preview-title">HTML signature</h2></div></div>
      <div class="preview-stage email-signature-stage"><div id="email-signature-preview"></div></div>
    </section>
  `;

  const previewRoot = container.querySelector("#email-signature-preview");
  const renderPreview = () => previewRoot.replaceChildren(createEmailSignaturePreview(state));

  const bindings = {
    fullName: "#signature-full-name",
    designation: "#signature-designation",
    email: "#signature-email",
    phone: "#signature-phone",
  };
  Object.entries(bindings).forEach(([key, selector]) => {
    container.querySelector(selector).addEventListener("input", (event) => {
      state[key] = event.target.value;
      renderPreview();
    });
  });

  container.querySelector("#signature-employee-image").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    state.employeeImage = file ? await readFileAsDataUrl(file) : "";
    renderPreview();
  });
  container.querySelector("#signature-copy-button").addEventListener("click", () => copySignature(state));
  container.querySelector("#signature-copy-html-button").addEventListener("click", () => copyText(buildEmailSignatureHtml(state), "HTML copied"));
  container.querySelector("#signature-download-html-button").addEventListener("click", () => downloadHtml(buildEmailSignatureHtml(state)));

  renderPreview();
  return container;
}

function textInput(id, label, value) {
  return `<label class="field"><span>${label}</span><input id="${id}" type="text" value="${escapeHtml(value)}" /></label>`;
}

async function copySignature(state) {
  const html = buildEmailSignatureHtml(state);
  if (navigator.clipboard?.write && window.ClipboardItem) {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([plainSignature(state)], { type: "text/plain" }),
      }),
    ]);
    showCopyToast("Signature copied");
    return;
  }
  await copyText(html, "Signature HTML copied");
}

async function copyText(text, message) {
  await navigator.clipboard.writeText(text);
  showCopyToast(message);
}

function downloadHtml(html) {
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = "prime-email-signature.html";
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  showCopyToast("HTML download ready");
}

function showCopyToast(message) {
  document.querySelector(".download-toast")?.remove();
  const toast = document.createElement("div");
  toast.className = "download-toast";
  toast.innerHTML = `<span>${message}</span><button type="button" aria-label="Dismiss message">x</button>`;
  toast.querySelector("button").addEventListener("click", () => toast.remove());
  document.body.append(toast);
}

function plainSignature(state) {
  return `${state.fullName}\n${state.designation}\n${state.companyName}\n${state.phone}\n${state.email}\n${state.website}\n${state.locations}`;
}
