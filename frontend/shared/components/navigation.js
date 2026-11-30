import { api } from "../api.js";

const NAV_ITEMS = [
  { id: "home", label: "Home", href: "/frontend/home/home.html" },
  { id: "showtimes", label: "Showtimes", href: "/frontend/showTimes/showTimes.html" },
  { id: "about", label: "About Us", href: "/index.html" },
  { id: "menu", label: "Menu", href: "/frontend/menu/menu.html" },
  { id: "sticker-shop", label: "Sticker Shop", status: "Coming soon" },
  { id: "favorites", label: "Favorites", href: "/frontend/showTimes/showTimes.html?view=favorites#schedule" }
];

const ACCOUNT_GROUPS = [
  {
    label: "Account",
    items: [
      { id: "profile", label: "My Profile", href: "/frontend/profile/profile.html" },
      { label: "Settings", status: "Coming soon" },
      { label: "Notifications", status: "Coming soon" }
    ]
  },
  {
    label: "Personal",
    items: [{ id: "favorites", label: "My Favorites", href: NAV_ITEMS.find((item) => item.id === "favorites").href }]
  },
  {
    label: "Other",
    items: [
      { id: "admin", label: "Admin Dashboard", href: "/frontend/admin/dashboard.html", adminOnly: true },
      { id: "logout", label: "Log Out", action: "logout" }
    ]
  }
];

const GUEST_GROUPS = [{
  label: "Welcome",
  items: [
    { label: "Log In", href: "/frontend/auth/login.html" },
    { label: "Register", href: "/frontend/auth/register.html" }
  ]
}];

let navigationInstance = 0;

function getCurrentPage(element) {
  const query = new URLSearchParams(window.location.search);
  if (query.get("view") === "favorites") return "favorites";

  const declaredPage = element.getAttribute("current");
  if (declaredPage) return declaredPage;

  const path = window.location.pathname.toLowerCase();
  if (path.includes("/frontend/home/")) return "home";
  if (path.includes("/frontend/showtimes/")) return "showtimes";
  if (path.includes("/frontend/menu/")) return "menu";
  if (path.includes("/frontend/profile/")) return "profile";
  if (path.includes("/frontend/admin/")) return "admin";
  if (path === "/" || path.endsWith("/index.html")) return "about";
  return "";
}

function createBrandLink() {
  const brand = document.createElement("a");
  brand.className = "shared-brand";
  brand.href = "/frontend/home/home.html";
  brand.setAttribute("aria-label", "Toon Café home");

  const screen = document.createElement("span");
  screen.className = "shared-brand-screen";
  screen.setAttribute("aria-hidden", "true");
  screen.textContent = "▰";

  const name = document.createElement("span");
  name.append("TOON ");
  const cafe = document.createElement("b");
  cafe.textContent = "CAFÉ";
  name.append(cafe);

  brand.append(screen, name);
  return brand;
}

function createAccountGroup(group, currentPage, onLogout) {
  const section = document.createElement("section");
  section.className = "shared-account-group";

  const heading = document.createElement("h3");
  heading.textContent = group.label;
  section.append(heading);

  const list = document.createElement("ul");
  list.className = "shared-account-list";

  for (const item of group.items) {
    const listItem = document.createElement("li");

    if (item.status) {
      const placeholder = document.createElement("span");
      placeholder.className = "shared-account-item is-disabled";
      placeholder.setAttribute("aria-disabled", "true");
      placeholder.append(document.createTextNode(item.label));

      const status = document.createElement("small");
      status.textContent = item.status;
      placeholder.append(status);
      listItem.append(placeholder);
    } else if (item.action === "logout") {
      const button = document.createElement("button");
      button.className = "shared-account-item shared-account-logout";
      button.type = "button";
      button.textContent = item.label;
      button.addEventListener("click", () => onLogout(button));
      listItem.append(button);
    } else {
      const link = document.createElement("a");
      link.className = "shared-account-item";
      link.href = item.href;
      link.textContent = item.label;
      if (item.id) link.dataset.page = item.id;
      if (item.id === currentPage) link.setAttribute("aria-current", "page");
      listItem.append(link);
    }

    list.append(listItem);
  }

  section.append(list);
  return section;
}

function showDefaultAvatar(avatar) {
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "☕";
  avatar.replaceChildren(icon);
}

function setAvatar(avatar, user) {
  showDefaultAvatar(avatar);
  const imagePath = user.avatarUrl || user.profileImageUrl;
  if (typeof imagePath !== "string" || !imagePath.trim()) return;

  try {
    const imageUrl = new URL(imagePath, window.location.origin);
    if (imageUrl.origin !== window.location.origin) return;

    const image = document.createElement("img");
    image.alt = "";
    image.loading = "lazy";
    image.referrerPolicy = "no-referrer";
    image.src = imageUrl.href;
    image.addEventListener("error", () => showDefaultAvatar(avatar), { once: true });
    avatar.replaceChildren(image);
  } catch {
    showDefaultAvatar(avatar);
  }
}

class ToonNavigation extends HTMLElement {
  connectedCallback() {
    this.eventController?.abort();
    this.eventController = new AbortController();
    const { signal } = this.eventController;
    const id = `shared-navigation-${++navigationInstance}`;
    const currentPage = getCurrentPage(this);
    const brandMarkup = createBrandLink().outerHTML;

    this.innerHTML = `
      <header class="shared-header">
        <nav class="shared-nav" aria-label="Main navigation">
          ${brandMarkup}
          <button class="shared-menu-toggle" type="button" aria-expanded="false"
            aria-controls="${id}-panel" aria-label="Open navigation">
            <span></span><span></span><span></span>
          </button>
          <div class="shared-nav-panel" id="${id}-panel">
            <div class="shared-nav-links" data-primary-links></div>
            <div class="shared-search" role="search" aria-label="Search Toon Café">
              <svg class="shared-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.8"></circle>
                <path d="m16 16 5 5"></path>
              </svg>
              <input type="search" readonly placeholder="Search cartoons, movies..."
                aria-label="Search cartoons and movies — coming soon"
                aria-describedby="${id}-search-note">
              <span class="shared-search-badge" aria-hidden="true">Soon</span>
              <span class="visually-hidden" id="${id}-search-note">
                Site-wide search is a preview and is not connected yet.
              </span>
            </div>
          </div>
          <div class="shared-account" data-account>
            <button class="shared-account-trigger" type="button" aria-expanded="false"
              aria-controls="${id}-account-panel" aria-haspopup="true" aria-label="Open account menu">
              <span class="shared-avatar" data-avatar aria-hidden="true"></span>
              <span class="shared-account-name" data-account-name hidden></span>
              <svg class="shared-account-chevron" viewBox="0 0 16 16" aria-hidden="true">
                <path d="m3.5 6 4.5 4 4.5-4"></path>
              </svg>
            </button>
            <section class="shared-account-panel" id="${id}-account-panel" aria-label="Account options" hidden>
              <p class="shared-account-caption" data-account-caption>Checking account…</p>
              <nav class="shared-account-menu" data-account-menu aria-label="Account navigation"></nav>
            </section>
          </div>
          <p class="shared-nav-status" data-nav-status role="status" aria-live="polite" hidden></p>
        </nav>
      </header>`;

    this.renderPrimaryLinks(currentPage);
    showDefaultAvatar(this.querySelector("[data-avatar]"));
    this.querySelector("[data-account-menu]").textContent = "Loading account options…";

    const toggle = this.querySelector(".shared-menu-toggle");
    const panel = this.querySelector(".shared-nav-panel");
    const account = this.querySelector("[data-account]");
    const accountTrigger = this.querySelector(".shared-account-trigger");
    const accountPanel = this.querySelector(".shared-account-panel");

    const setNavigationOpen = (open) => {
      panel.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    };

    const setAccountOpen = (open) => {
      accountPanel.hidden = !open;
      accountTrigger.setAttribute("aria-expanded", String(open));
      accountTrigger.setAttribute(
        "aria-label",
        `${open ? "Close" : "Open"} account menu${this.accountUser?.displayName ? ` for ${this.accountUser.displayName}` : ""}`
      );
    };

    toggle.addEventListener("click", () => {
      setNavigationOpen(toggle.getAttribute("aria-expanded") !== "true");
    }, { signal });

    this.querySelector("[data-primary-links]").addEventListener("click", (event) => {
      if (event.target.closest("a")) setNavigationOpen(false);
    }, { signal });

    accountTrigger.addEventListener("click", () => {
      setAccountOpen(accountPanel.hidden);
    }, { signal });

    this.querySelector("[data-account-menu]").addEventListener("click", (event) => {
      if (event.target.closest("a")) setAccountOpen(false);
    }, { signal });

    document.addEventListener("pointerdown", (event) => {
      if (!account.contains(event.target)) setAccountOpen(false);
      if (!panel.contains(event.target) && !toggle.contains(event.target)) setNavigationOpen(false);
    }, { signal });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const accountWasOpen = !accountPanel.hidden;
      const navigationWasOpen = panel.classList.contains("is-open");
      if (!accountWasOpen && !navigationWasOpen) return;

      event.preventDefault();
      setAccountOpen(false);
      setNavigationOpen(false);
      (accountWasOpen ? accountTrigger : toggle).focus();
    }, { signal });

    this.loadAccountLinks(currentPage);
  }

  disconnectedCallback() {
    this.eventController?.abort();
  }

  renderPrimaryLinks(currentPage) {
    const container = this.querySelector("[data-primary-links]");
    for (const item of NAV_ITEMS) {
      if (item.href) {
        const link = document.createElement("a");
        link.href = item.href;
        link.dataset.page = item.id;
        link.textContent = item.label;
        if (item.id === currentPage) link.setAttribute("aria-current", "page");
        container.append(link);
        continue;
      }

      const placeholder = document.createElement("span");
      placeholder.className = "shared-nav-placeholder";
      placeholder.setAttribute("aria-disabled", "true");
      placeholder.setAttribute("aria-label", `${item.label}, ${item.status}`);
      placeholder.append(document.createTextNode(`${item.label} `));
      const status = document.createElement("small");
      status.textContent = item.status;
      placeholder.append(status);
      container.append(placeholder);
    }
  }

  renderAccountMenu(user, currentPage) {
    const menu = this.querySelector("[data-account-menu]");
    const caption = this.querySelector("[data-account-caption]");
    const groups = user
      ? ACCOUNT_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.adminOnly || user.role === "admin")
      }))
      : GUEST_GROUPS;

    menu.replaceChildren(...groups
      .filter((group) => group.items.length)
      .map((group) => createAccountGroup(group, currentPage, (button) => this.logout(button))));

    if (user) {
      const displayName = typeof user.displayName === "string" ? user.displayName : "Toon Café member";
      caption.textContent = `Signed in as ${displayName}`;
      const name = this.querySelector("[data-account-name]");
      name.textContent = displayName;
      name.hidden = false;
      const trigger = this.querySelector(".shared-account-trigger");
      trigger.setAttribute("aria-label", `Open account menu for ${displayName}`);
      setAvatar(this.querySelector("[data-avatar]"), user);
    } else {
      caption.textContent = "Welcome to Toon Café";
      this.querySelector("[data-account-name]").hidden = true;
      this.querySelector(".shared-account-trigger").setAttribute("aria-label", "Open account menu");
      showDefaultAvatar(this.querySelector("[data-avatar]"));
    }
  }

  async loadAccountLinks(currentPage) {
    const status = this.querySelector("[data-nav-status]");

    try {
      const { user } = await api("auth/me");
      if (!this.isConnected) return;
      this.accountUser = user;
      this.renderAccountMenu(user, currentPage);
    } catch (error) {
      if (!this.isConnected) return;
      status.hidden = false;
      status.textContent = "Account status is unavailable. Please try again later.";
      this.querySelector("[data-account-caption]").textContent = "Account options could not be loaded.";
      this.querySelector("[data-account-menu]").textContent = error.message;
      console.error("Could not load account navigation.", error);
    }
  }

  async logout(button) {
    const status = this.querySelector("[data-nav-status]");
    button.disabled = true;
    try {
      await api("auth/logout", { method: "POST" });
      window.location.assign("/frontend/home/home.html");
    } catch (error) {
      status.hidden = false;
      status.textContent = error.message;
      button.disabled = false;
    }
  }
}

class ToonFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <footer class="shared-footer">
        <div class="shared-footer-brand"></div>
        <p>Cartoon comfort, one channel at a time.</p>
        <nav aria-label="Footer navigation"></nav>
      </footer>`;

    this.querySelector(".shared-footer-brand").append(createBrandLink());
    const footerNavigation = this.querySelector("nav");
    for (const item of NAV_ITEMS.filter((link) => link.href)) {
      const link = document.createElement("a");
      link.href = item.href;
      link.textContent = item.label;
      footerNavigation.append(link);
    }
  }
}

if (!customElements.get("toon-navigation")) {
  customElements.define("toon-navigation", ToonNavigation);
}
if (!customElements.get("toon-footer")) {
  customElements.define("toon-footer", ToonFooter);
}
