import { api } from "../api.js";
import { AVATAR_OPTIONS } from "../avatar-options.js";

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
      { id: "profile", label: "My Profile", href: "/frontend/profile/profile.html", icon: "profile" },
      { id: "favorites", label: "My Favorites", href: NAV_ITEMS.find((item) => item.id === "favorites").href, icon: "favorites" },
      { label: "Notifications", status: "Coming soon", icon: "notifications" },
      { id: "settings", label: "Settings", href: "/frontend/profile/settings.html", icon: "settings" }
    ]
  },
  {
    label: "Explore",
    items: [{ id: "about", label: "About Us", href: "/index.html", icon: "about" }]
  },
  {
    label: "Administration",
    adminOnly: true,
    items: [{ id: "admin", label: "Admin Dashboard", href: "/frontend/admin/dashboard.html", icon: "admin" }]
  },
  {
    label: "Account action",
    items: [{ id: "logout", label: "Log Out", action: "logout", icon: "logout" }]
  }
];

const GUEST_GROUPS = [
  {
    label: "Account",
    items: [
      { label: "Log In", href: "/frontend/auth/login.html", icon: "login", prominent: true },
      { label: "Create Account", href: "/frontend/auth/register.html", icon: "register", prominent: true }
    ]
  },
  {
    label: "Explore",
    items: [{ id: "about", label: "About Us", href: "/index.html", icon: "about" }]
  }
];

const ACCOUNT_ICONS = {
  about: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z", "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3", "M12 17h.01"],
  admin: ["M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z", "m9 12 2 2 4-4"],
  favorites: ["M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"],
  login: ["M10 17l5-5-5-5", "M15 12H3", "M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"],
  logout: ["M14 17l5-5-5-5", "M19 12H9", "M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7"],
  notifications: ["M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9", "M10 21h4"],
  profile: ["M20 21a8 8 0 0 0-16 0", "M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"],
  register: ["M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2", "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M19 8v6", "M16 11h6"],
  settings: ["M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z", "m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.8-.6a8 8 0 0 1-1.8 1l-.3 1.9h-2.8l-.3-1.9a8 8 0 0 1-1.8-1l-1.8.6-1.4-2.4 1.4-1.1a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.8.6a8 8 0 0 1 1.8-1l.3-1.9h2.8l.3 1.9a8 8 0 0 1 1.8 1l1.8-.6 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2Z"]
};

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
  if (path.includes("/frontend/profile/settings.html")) return "settings";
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
  if (group.label === "Account action") section.classList.add("is-account-action");
  if (group.label === "Administration") section.classList.add("is-administration");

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
      placeholder.append(createAccountLabel(item));

      const status = document.createElement("small");
      status.textContent = item.status;
      placeholder.append(status);
      listItem.append(placeholder);
    } else if (item.action === "logout") {
      const button = document.createElement("button");
      button.className = "shared-account-item shared-account-logout";
      button.type = "button";
      button.append(createAccountLabel(item));
      button.addEventListener("click", () => onLogout(button));
      listItem.append(button);
    } else {
      const link = document.createElement("a");
      link.className = `shared-account-item${item.prominent ? " is-prominent" : ""}`;
      link.href = item.href;
      link.append(createAccountLabel(item));
      if (item.id) link.dataset.page = item.id;
      if (item.id === currentPage) link.setAttribute("aria-current", "page");
      listItem.append(link);
    }

    list.append(listItem);
  }

  section.append(list);
  return section;
}

function createAccountLabel(item) {
  const label = document.createElement("span");
  label.className = "shared-account-label";
  label.append(createAccountIcon(item.icon), document.createTextNode(item.label));
  return label;
}

function createAccountIcon(name) {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.classList.add("shared-account-icon");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("focusable", "false");

  for (const pathData of ACCOUNT_ICONS[name] || ACCOUNT_ICONS.about) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData);
    icon.append(path);
  }

  return icon;
}

function showDefaultAvatar(avatar, avatarKey = "coffee") {
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = AVATAR_OPTIONS.find((option) => option.key === avatarKey)?.emoji || "☕";
  avatar.replaceChildren(icon);
}

function setAvatar(avatar, user) {
  showDefaultAvatar(avatar, user.avatarKey);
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
      })).filter((group) => !group.adminOnly || user.role === "admin")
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
    const accountPanel = this.querySelector(".shared-account-panel");
    accountPanel.hidden = true;
    this.querySelector(".shared-account-trigger").setAttribute("aria-expanded", "false");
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
