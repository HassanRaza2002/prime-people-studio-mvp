import { createMomentsPage } from "./MomentsPage.js";
import { createPostGenerationPage } from "./PostGenerationPage.js";
import { createWelcomeKitsPage } from "./WelcomeKitsPage.js";

const menuItems = [
  "Moments",
  "Creation Engine",
  "Welcome Kits",
  "My Welcome Kit",
];

const pageFactories = {
  Moments: createMomentsPage,
  "Welcome Kits": createWelcomeKitsPage,
  "My Welcome Kit": () => createWelcomeKitsPage({ initialView: "employee" }),
  "Creation Engine": createPostGenerationPage,
};

const primeLogo = "./Assets/Email Signature/Prime Logo.png";

const navIcons = {
  Moments: '<path d="M12 21s-8 -4.5 -8 -11a5 5 0 0 1 8 -4a5 5 0 0 1 8 4c0 6.5 -8 11 -8 11z" />',
  "Welcome Kits": '<path d="M12 3l8 4.5v9l-8 4.5l-8 -4.5v-9z" /><path d="M12 12l8 -4.5" /><path d="M12 12v9" /><path d="M12 12l-8 -4.5" />',
  "My Welcome Kit": '<path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0" /><path d="M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2" /><path d="M18 8l2 2l3 -3" />',
  "Creation Engine": '<path d="M4 20h4l10.5 -10.5a2.8 2.8 0 1 0 -4 -4l-10.5 10.5v4" /><path d="M13.5 6.5l4 4" />',
};

function renderApp() {
  const app = document.querySelector("#app");
  let activePage = "Moments";

  const renderShell = () => {
  app.innerHTML = `
    <aside class="sidebar">
      <div class="brand-block">
        <img class="brand-logo" src="${primeLogo}" alt="Prime System Solutions" />
      </div>
      <nav class="sidebar-nav" aria-label="Dashboard navigation">
        ${menuItems
          .map(
            (item) => `
              <button class="nav-item ${item === activePage ? "active" : ""}" type="button" data-page="${item}">
                ${navIcon(item)}
                <span>${item}</span>
              </button>
            `
          )
          .join("")}
      </nav>
    </aside>
    <div id="page-root" class="page-root"></div>
  `;

    app.querySelectorAll("[data-page]").forEach((button) => {
      button.addEventListener("click", () => {
        if (!pageFactories[button.dataset.page]) return;
        activePage = button.dataset.page;
        renderShell();
      });
    });

    const pageFactory = pageFactories[activePage] || createMomentsPage;
    app.querySelector("#page-root").replaceChildren(pageFactory());
  };

  renderShell();
}

renderApp();

function navIcon(item) {
  return `<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">${navIcons[item] || navIcons.Moments}</svg>`;
}
