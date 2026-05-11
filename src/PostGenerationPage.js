import { createBirthdayGeneratorForm } from "./BirthdayGeneratorForm.js";
import { createClientFeedbackGeneratorForm } from "./ClientFeedbackGeneratorForm.js";
import { createEmailBannerGeneratorForm } from "./EmailBannerGeneratorForm.js";
import { createEmailSignatureGeneratorForm } from "./EmailSignatureGeneratorForm.js";
import { createEmployeePromotionGeneratorForm } from "./EmployeePromotionGeneratorForm.js";
import { createOnboardingGeneratorForm } from "./OnboardingGeneratorForm.js";
import { creationEmployees } from "./PrimeMockData.js";
import { createProfilePhotoGeneratorForm } from "./ProfilePhotoGeneratorForm.js";
import { createPulseDayGeneratorForm } from "./PulseDayGeneratorForm.js";
import { attachInlinePostEditor } from "./inlinePostEditor.js";

const assetTypes = [
  { id: "birthday", label: "Birthday", meta: "For employee birthdays", icon: "cake", employeeRequired: true, create: createBirthdayGeneratorForm },
  { id: "client-feedback", label: "Recognition", meta: "Client praise or value wins", icon: "sparkles", employeeRequired: true, create: createClientFeedbackGeneratorForm },
  { id: "promotion", label: "Promotion", meta: "New role announcement", icon: "arrow-up", employeeRequired: true, create: createEmployeePromotionGeneratorForm },
  { id: "onboarding", label: "New Joiner", meta: "Welcome announcement", icon: "user-plus", employeeRequired: true, create: createOnboardingGeneratorForm },
  { id: "pulse-day", label: "Pulse Day", meta: "Office activity day", icon: "calendar-event", employeeRequired: false, create: createPulseDayGeneratorForm },
  { id: "email-banner", label: "Email Banner", meta: "Internal email headers", icon: "mail", employeeRequired: false, create: createEmailBannerGeneratorForm },
  { id: "profile-photo", label: "Profile Photo", meta: "Branded employee photo", icon: "photo", employeeRequired: true, create: createProfilePhotoGeneratorForm },
  { id: "email-signature", label: "Email Signature", meta: "Outlook-ready block", icon: "signature", employeeRequired: true, create: createEmailSignatureGeneratorForm },
];

export function createPostGenerationPage() {
  const page = document.createElement("main");
  page.className = "content-shell creation-engine-page";
  let selectedType = assetTypes[0];
  let selectedEmployee = creationEmployees[0];

  page.innerHTML = `
    <header class="page-header creation-engine-header">
      <div>
        <p class="eyebrow">Prime System Solutions</p>
        <h1>Creation Engine</h1>
        <p class="page-subtitle">Pick what HR needs, choose an employee if needed, and review the generated asset.</p>
      </div>
      <span class="status-pill">Fast creation workspace</span>
    </header>

    <section class="creation-picker-card" aria-labelledby="creation-type-title">
      <div class="creation-section-heading">
        <div>
          <p class="eyebrow">Step 1</p>
          <h2 id="creation-type-title">Choose asset type</h2>
        </div>
      </div>
      <div class="creation-type-grid" role="list">
        ${assetTypes.map((type, index) => assetTypeCardHtml(type, index === 0)).join("")}
      </div>
    </section>

    <section class="creation-workspace-card">
      <div class="creation-workspace-header simple-workspace-header">
        <div>
          <p class="eyebrow">Review</p>
          <h2 id="creation-active-title">${selectedType.label}</h2>
          <p id="creation-detected-note">Ready with ${selectedEmployee.name}'s details.</p>
        </div>
        <label class="field creation-employee-select" id="creation-employee-control">
          <span>Employee</span>
          <select id="creation-employee-input">
            ${creationEmployees.map((employee) => `<option value="${employee.id}">${employee.name} - ${employee.designation}</option>`).join("")}
          </select>
        </label>
      </div>
      <div id="generator-panels"></div>
    </section>
  `;

  const panelsRoot = page.querySelector("#generator-panels");
  const employeeSelect = page.querySelector("#creation-employee-input");
  const employeeControl = page.querySelector("#creation-employee-control");

  const mountGenerator = () => {
    const employeeNeeded = selectedType.employeeRequired;
    employeeControl.hidden = !employeeNeeded;
    page.querySelector("#creation-active-title").textContent = selectedType.label;
    page.querySelector("#creation-detected-note").textContent = employeeNeeded
      ? `Ready with ${selectedEmployee.name}'s details.`
      : "Ready for a quick company-wide draft.";
    panelsRoot.replaceChildren(selectedType.create(initialStateFor(selectedType.id, selectedEmployee)));
    attachInlinePostEditor(panelsRoot);
  };

  page.querySelectorAll("[data-creation-type]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedType = assetTypes.find((type) => type.id === button.dataset.creationType) || assetTypes[0];
      page.querySelectorAll("[data-creation-type]").forEach((card) => {
        card.classList.toggle("active", card.dataset.creationType === selectedType.id);
      });
      mountGenerator();
    });
  });

  employeeSelect.addEventListener("change", () => {
    selectedEmployee = creationEmployees.find((employee) => employee.id === employeeSelect.value) || creationEmployees[0];
    mountGenerator();
  });

  mountGenerator();
  return page;
}

function assetTypeCardHtml(type, active) {
  return `
    <button class="creation-type-card ${active ? "active" : ""}" type="button" data-creation-type="${type.id}" role="listitem">
      <span class="creation-type-icon">${iconSvg(type.icon)}</span>
      <span class="creation-type-copy"><strong>${type.label}</strong><small>${type.meta}</small></span>
    </button>
  `;
}

function initialStateFor(typeId, employee) {
  if (typeId === "birthday") return { employeeName: employee.name, employeeImage: employee.image };
  if (typeId === "client-feedback") return { feedback: employee.feedback, clientName: employee.clientName };
  if (typeId === "promotion") {
    return {
      employeeName: employee.name,
      employeeImage: employee.image,
      oldDesignation: employee.oldDesignation,
      newDesignation: employee.newDesignation,
    };
  }
  if (typeId === "onboarding") {
    return {
      employeeImage: employee.image,
      fullName: employee.name,
      shortName: employee.firstName,
      designation: employee.designation,
      clientLogo: clientLogoForEmployee(employee),
    };
  }
  if (typeId === "profile-photo") return { employeeImage: employee.image };
  if (typeId === "email-signature") {
    return {
      fullName: employee.name,
      designation: employee.designation,
      email: employee.email,
      phone: employee.phone,
      employeeImage: employee.image,
    };
  }
  if (typeId === "email-banner") return { heading: "People Experience Department" };
  return {};
}

function clientLogoForEmployee(employee) {
  const logos = {
    endsight: "endsight",
    "it-solutions": "itsolutions",
    "prime-internal": "prime",
  };
  return logos[employee.clientId] || "prime";
}

function iconSvg(name) {
  const icons = {
    cake: '<path d="M3 20h18" /><path d="M4 16h16v4h-16z" /><path d="M7 12h10a3 3 0 0 1 3 3v1h-16v-1a3 3 0 0 1 3 -3z" /><path d="M8 8v4" /><path d="M12 8v4" /><path d="M16 8v4" />',
    sparkles: '<path d="M12 3l1.5 4.5l4.5 1.5l-4.5 1.5l-1.5 4.5l-1.5 -4.5l-4.5 -1.5l4.5 -1.5z" /><path d="M19 15l.8 2.2l2.2 .8l-2.2 .8l-.8 2.2l-.8 -2.2l-2.2 -.8l2.2 -.8z" /><path d="M5 14l.7 1.8l1.8 .7l-1.8 .7l-.7 1.8l-.7 -1.8l-1.8 -.7l1.8 -.7z" />',
    "arrow-up": '<path d="M12 5l0 14" /><path d="M18 11l-6 -6" /><path d="M6 11l6 -6" />',
    "user-plus": '<path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0" /><path d="M16 19h6" /><path d="M19 16v6" /><path d="M6 21v-2a4 4 0 0 1 4 -4h4" />',
    "calendar-event": '<path d="M4 5h16a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2z" /><path d="M16 3v4" /><path d="M8 3v4" /><path d="M4 11h16" /><path d="M8 15h2v2h-2z" />',
    mail: '<path d="M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z" /><path d="M3 7l9 6l9 -6" />',
    photo: '<path d="M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z" /><path d="M8 11a2 2 0 1 0 0 -4a2 2 0 0 0 0 4z" /><path d="M20 15l-4 -4l-8 8" />',
    signature: '<path d="M3 17c3 0 3 -7 6 -7c4 0 1 9 5 9c2 0 2 -3 4 -3c1.5 0 2 1 3 2" /><path d="M4 21h16" />',
  };
  return `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
}
