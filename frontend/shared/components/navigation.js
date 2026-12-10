import { api, isApiUnavailable } from "../api.js";
import { AVATAR_OPTIONS } from "../avatar-options.js";
import { sitePath, siteUrl } from "../paths.js";
import "./mascot.js";

// Links are written relative to the site root and resolved with siteUrl(), so they
// work from the Express server and from a GitHub Pages project folder.
export const NAV_ITEMS = [
  { id: "home", label: "Home", channel: "01", href: "frontend/home/home.html" },
  { id: "showtimes", label: "Showtimes", channel: "02", href: "frontend/showTimes/showTimes.html" },
  { id: "menu", label: "Menu", channel: "03", href: "frontend/menu/menu.html" },
  { id: "about", label: "About Us", channel: "04", href: "frontend/about/about.html" },
  { id: "favorites", label: "Favorites", channel: "05", href: "frontend/showTimes/showTimes.html?view=favorites#schedule" },
  { id: "sticker-shop", label: "Sticker Shop", channel: "06", status: "Soon" }
];

const ACCOUNT_GROUPS = [
  {
    label: "Account",
    items: [
      { id: "profile", label: "My Profile", href: "frontend/profile/profile.html", icon: "profile" },
      { id: "favorites", label: "My Favorites", href: NAV_ITEMS.find((item) => item.id === "favorites").href, icon: "favorites" },
      { label: "Notifications", status: "Coming soon", icon: "notifications" },
      { id: "settings", label: "Settings", href: "frontend/profile/settings.html", icon: "settings" }
    ]
  },
  {
    label: "Explore",
    items: [{ id: "about", label: "About Us", href: "frontend/about/about.html", icon: "about" }]
  },
  {
    label: "Administration",
    adminOnly: true,
    items: [{ id: "admin", label: "Admin Dashboard", href: "frontend/admin/dashboard.html", icon: "admin" }]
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
      { label: "Log In", href: "frontend/auth/login.html", icon: "login", prominent: true },
      { label: "Create Account", href: "frontend/auth/register.html", icon: "register", prominent: true }
    ]
  },
  {
    label: "Explore",
    items: [{ id: "about", label: "About Us", href: "frontend/about/about.html", icon: "about" }]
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

  const path = sitePath();
  if (path.startsWith("frontend/home/")) return "home";
  if (path.startsWith("frontend/showtimes/")) return "showtimes";
  if (path.startsWith("frontend/menu/")) return "menu";
  if (path.startsWith("frontend/profile/settings.html")) return "settings";
  if (path.startsWith("frontend/profile/")) return "profile";
  if (path.startsWith("frontend/admin/")) return "admin";
  if (path.startsWith("frontend/about/")) return "about";
  if (path === "" || path === "index.html") return "home";
  return "";
}

const BRAND_TV = `
  <svg class="shared-brand-tv" viewBox="0 0 60 56" aria-hidden="true" focusable="false">
    <path class="tv-line" d="M23 13 14 3M37 13l9-10"/>
    <circle class="tv-knob tv-line" cx="14" cy="4" r="3"/>
    <circle class="tv-knob tv-line" cx="46" cy="4" r="3"/>
    <rect class="tv-body tv-line" x="3" y="13" width="54" height="37" rx="10"/>
    <rect class="tv-screen tv-line" x="9" y="19" width="33" height="25" rx="6"/>
    <circle class="tv-fill-ink" cx="20" cy="29" r="2.4"/>
    <circle class="tv-fill-ink" cx="31" cy="29" r="2.4"/>
    <path class="tv-line" d="M19 35q6.5 5 13 0"/>
    <circle class="tv-knob tv-line" cx="49.5" cy="25" r="3.4"/>
    <circle class="tv-white tv-line" cx="49.5" cy="37" r="3.4"/>
    <path class="tv-line" d="m14 50-3 5M46 50l3 5"/>
  </svg>`;

function createBrandLink() {
  const brand = document.createElement("a");
  brand.className = "shared-brand";
  brand.href = siteUrl("frontend/home/home.html");
  brand.setAttribute("aria-label", "Toon Café home");
  brand.insertAdjacentHTML("afterbegin", BRAND_TV);

  const name = document.createElement("span");
  name.className = "shared-brand-word";
  name.setAttribute("aria-hidden", "true");
  name.append("TOON");
  const cafe = document.createElement("b");
  cafe.textContent = "CAFÉ";
  name.append(cafe);

  brand.append(name);
  return brand;
}

function createChannel(item) {
  const channel = document.createElement("span");
  channel.className = "shared-channel";
  channel.setAttribute("aria-hidden", "true");
  channel.textContent = item.channel;
  return channel;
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
      link.href = siteUrl(item.href);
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

const GUEST_ICON = `
  <svg class="shared-guest-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <circle cx="12" cy="12" r="10"></circle>
    <circle cx="12" cy="10" r="3.6"></circle>
    <path d="M5.6 18.8c1.4-2.6 3.8-4 6.4-4s5 1.4 6.4 4"></path>
  </svg>`;

function showDefaultAvatar(avatar, avatarKey) {
  avatar.classList.toggle("is-member", Boolean(avatarKey));
  if (!avatarKey) {
    avatar.innerHTML = GUEST_ICON;
    return;
  }
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = AVATAR_OPTIONS.find((option) => option.key === avatarKey)?.emoji || "☕";
  avatar.replaceChildren(icon);
}

function setAvatar(avatar, user) {
  showDefaultAvatar(avatar, user.avatarKey || "coffee");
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
    image.addEventListener("error", () => showDefaultAvatar(avatar, "coffee"), { once: true });
    avatar.replaceChildren(image);
  } catch {
    showDefaultAvatar(avatar, "coffee");
  }
}

class ToonNavigation extends HTMLElement {
  connectedCallback() {
    this.eventController?.abort();
    this.eventController = new AbortController();
    const { signal } = this.eventController;
    const id = `shared-navigation-${++navigationInstance}`;
    const currentPage = getCurrentPage(this);
    // Same look as the TV-guide header: profile button, channel tabs, menu drawer.
    this.innerHTML = `
      <header class="tg-nav shared-header">
        <div class="shared-account" data-account>
          <button class="tg-profile shared-account-trigger" type="button" aria-expanded="false"
            aria-controls="${id}-account-panel" aria-haspopup="true" aria-label="Open account menu">
            <span class="shared-avatar" data-avatar aria-hidden="true"></span>
            <span class="visually-hidden" data-account-name hidden></span>
          </button>
          <section class="shared-account-panel" id="${id}-account-panel" aria-label="Account options" hidden>
            <p class="shared-account-caption" data-account-caption>Checking account…</p>
            <nav class="shared-account-menu" data-account-menu aria-label="Account navigation"></nav>
          </section>
        </div>
        <nav class="tg-tabs shared-tabs" aria-label="Main navigation" data-primary-links></nav>
        <button class="tg-burger" type="button" aria-expanded="false" aria-controls="${id}-drawer"
          aria-label="Open menu" data-drawer-open><i></i><i></i><i></i></button>
        <p class="shared-nav-status" data-nav-status role="status" aria-live="polite" hidden></p>
      </header>
      <div class="tg-scrim" data-drawer-scrim hidden></div>
      <aside class="tg-drawer" id="${id}-drawer" aria-label="Site menu" data-drawer hidden>
        <div class="tg-drawer-top">
          <p class="tg-drawer-title">Change the channel</p>
          <button class="tg-drawer-close" type="button" aria-label="Close menu" data-drawer-close>×</button>
        </div>
        <nav aria-label="Site pages"><ul class="tg-drawer-list" data-drawer-links></ul></nav>
        <toon-cuppy class="tg-drawer-cuppy" wave band="lime"></toon-cuppy>
      </aside>`;

    this.renderPrimaryLinks(currentPage);
    showDefaultAvatar(this.querySelector("[data-avatar]"));
    this.querySelector("[data-account-menu]").textContent = "Loading account options…";

    const burger = this.querySelector("[data-drawer-open]");
    const drawer = this.querySelector("[data-drawer]");
    const scrim = this.querySelector("[data-drawer-scrim]");
    const account = this.querySelector("[data-account]");
    const accountTrigger = this.querySelector(".shared-account-trigger");
    const accountPanel = this.querySelector(".shared-account-panel");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const setDrawerOpen = (open) => {
      if (open === !drawer.hidden && !drawer.classList.contains("is-closing")) return;
      burger.setAttribute("aria-expanded", String(open));
      scrim.hidden = !open;
      if (open) {
        drawer.classList.remove("is-closing");
        drawer.hidden = false;
        drawer.querySelector("[data-drawer-close]").focus();
        return;
      }
      const finish = () => {
        if (!reduceMotion && !drawer.classList.contains("is-closing")) return;
        drawer.hidden = true;
        drawer.classList.remove("is-closing");
      };
      if (reduceMotion) finish();
      else {
        drawer.classList.add("is-closing");
        drawer.addEventListener("animationend", finish, { once: true });
        // Fallback in case the animation never runs (e.g. a background tab).
        window.setTimeout(finish, 400);
      }
    };

    const setAccountOpen = (open) => {
      accountPanel.hidden = !open;
      accountTrigger.setAttribute("aria-expanded", String(open));
      accountTrigger.setAttribute(
        "aria-label",
        `${open ? "Close" : "Open"} account menu${this.accountUser?.displayName ? ` for ${this.accountUser.displayName}` : ""}`
      );
    };

    burger.addEventListener("click", () => setDrawerOpen(true), { signal });
    scrim.addEventListener("click", () => setDrawerOpen(false), { signal });
    drawer.querySelector("[data-drawer-close]").addEventListener("click", () => {
      setDrawerOpen(false);
      burger.focus();
    }, { signal });

    accountTrigger.addEventListener("click", () => {
      setAccountOpen(accountPanel.hidden);
    }, { signal });

    this.querySelector("[data-account-menu]").addEventListener("click", (event) => {
      if (event.target.closest("a")) setAccountOpen(false);
    }, { signal });

    document.addEventListener("pointerdown", (event) => {
      if (!account.contains(event.target)) setAccountOpen(false);
    }, { signal });

    document.addEventListener("keydown", (event) => {
      if (!drawer.hidden && event.key === "Tab") {
        // Keep keyboard focus inside the open drawer.
        const focusable = [...drawer.querySelectorAll("a[href], button")];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
        return;
      }
      if (event.key !== "Escape") return;
      const accountWasOpen = !accountPanel.hidden;
      const drawerWasOpen = !drawer.hidden;
      if (!accountWasOpen && !drawerWasOpen) return;

      event.preventDefault();
      setAccountOpen(false);
      setDrawerOpen(false);
      (accountWasOpen ? accountTrigger : burger).focus();
    }, { signal });

    this.loadAccountLinks(currentPage);
  }

  disconnectedCallback() {
    this.eventController?.abort();
  }

  renderPrimaryLinks(currentPage) {
    const tabs = this.querySelector("[data-primary-links]");
    const drawerList = this.querySelector("[data-drawer-links]");

    for (const item of NAV_ITEMS) {
      const listItem = document.createElement("li");
      if (item.href) {
        const tab = document.createElement("a");
        tab.className = "tg-tab";
        tab.href = siteUrl(item.href);
        tab.dataset.page = item.id;
        tab.textContent = item.label;
        if (item.id === currentPage) tab.setAttribute("aria-current", "page");
        tabs.append(tab);

        const link = document.createElement("a");
        link.href = siteUrl(item.href);
        link.append(createChannel(item), document.createTextNode(item.label));
        if (item.id === currentPage) link.setAttribute("aria-current", "page");
        listItem.append(link);
      } else {
        const placeholder = document.createElement("span");
        placeholder.className = "tg-drawer-soon";
        placeholder.setAttribute("aria-disabled", "true");
        placeholder.append(createChannel(item), document.createTextNode(`${item.label} `));
        const status = document.createElement("small");
        status.textContent = item.status;
        placeholder.append(status);
        listItem.append(placeholder);
      }
      drawerList.append(listItem);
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
      caption.textContent = user.demo
        ? `Demo mode: signed in as ${displayName} (${user.role === "admin" ? "admin" : "member"}). Nothing here is saved to a server.`
        : `Signed in as ${displayName}`;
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
      if (isApiUnavailable(error)) {
        // Static hosting (e.g. GitHub Pages) has no account server: show the guest menu.
        this.accountUser = null;
        this.renderAccountMenu(null, currentPage);
        this.querySelector("[data-account-caption]").textContent = "The café server is offline on this preview. Log in to try a demo account!";
        return;
      }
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
      window.location.assign(siteUrl("frontend/home/home.html"));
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
        <div class="shared-footer-inner">
          <div>
            <div class="shared-footer-brand"></div>
            <p class="shared-footer-tagline">Cartoon comfort, one channel at a time. A make-believe café for coffee sippers and cartoon lovers.</p>
            <p class="shared-footer-sign">Stay tooned!</p>
          </div>
          <nav class="shared-footer-nav" aria-label="Footer navigation">
            <h2>Change the channel</h2>
            <ul></ul>
          </nav>
          <toon-cuppy class="shared-footer-mascot" wave band="sky"></toon-cuppy>
        </div>
        <div class="shared-footer-bars color-bars" aria-hidden="true"></div>
        <p class="shared-footer-legal">Toon Café is a fan-made, make-believe café. Shows and characters belong to their creators.<br><strong>Image advisory:</strong> pictures on this site are temporary placeholders collected from the web and belong to their original artists. They will be replaced before launch.</p>
      </footer>`;

    this.querySelector(".shared-footer-brand").append(createBrandLink());
    const footerNavigation = this.querySelector(".shared-footer-nav ul");
    for (const item of NAV_ITEMS.filter((link) => link.href)) {
      const listItem = document.createElement("li");
      const link = document.createElement("a");
      link.href = siteUrl(item.href);
      link.textContent = item.label;
      listItem.append(link);
      footerNavigation.append(listItem);
    }
  }
}

if (!customElements.get("toon-navigation")) {
  customElements.define("toon-navigation", ToonNavigation);
}
if (!customElements.get("toon-footer")) {
  customElements.define("toon-footer", ToonFooter);
}
