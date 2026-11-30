import { api } from "../api.js";

class ToonNavigation extends HTMLElement {
  connectedCallback() {
    const query = new URLSearchParams(window.location.search);
    const currentPage = this.getAttribute("current")
      || (query.get("view") === "favorites" ? "favorites" : "");
    this.innerHTML = `
      <header class="shared-header">
        <nav class="shared-nav" aria-label="Main navigation">
          <a class="shared-brand" href="/frontend/home/home.html" aria-label="Toon Café home">
            <span class="shared-brand-screen" aria-hidden="true">▰</span>
            <span>TOON <b>CAFÉ</b></span>
          </a>
          <button class="shared-menu-toggle" type="button" aria-expanded="false"
            aria-controls="shared-navigation-links" aria-label="Open navigation">
            <span></span><span></span><span></span>
          </button>
          <div class="shared-nav-links" id="shared-navigation-links">
            <a data-page="home" href="/frontend/home/home.html">Home</a>
            <a data-page="menu" href="/frontend/menu/menu.html">Menu</a>
            <a data-page="showtimes" href="/frontend/showTimes/showTimes.html">Showtimes</a>
            <a data-page="about" href="/index.html">About Us</a>
            <a data-page="favorites" href="/frontend/showTimes/showTimes.html?view=favorites#schedule">Favorites</a>
            <span class="shared-auth-links" data-auth-links></span>
          </div>
          <p class="shared-nav-status" data-nav-status role="status" hidden></p>
        </nav>
      </header>`;

    this.querySelector(`[data-page="${currentPage}"]`)?.setAttribute("aria-current", "page");
    const toggle = this.querySelector(".shared-menu-toggle");
    const linkContainer = this.querySelector(".shared-nav-links");

    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
      linkContainer.classList.toggle("is-open", open);
    });

    linkContainer.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open navigation");
        linkContainer.classList.remove("is-open");
      }
    });

    this.loadAccountLinks();
  }

  async loadAccountLinks() {
    const container = this.querySelector("[data-auth-links]");
    const status = this.querySelector("[data-nav-status]");

    try {
      const { user } = await api("auth/me");
      if (!user) {
        container.innerHTML = `
          <a href="/frontend/auth/login.html">Log in</a>
          <a class="shared-register-link" href="/frontend/auth/register.html">Register</a>`;
        return;
      }

      container.replaceChildren();
      const profile = document.createElement("a");
      profile.dataset.page = "profile";
      profile.href = "/frontend/profile/profile.html";
      profile.textContent = user.displayName;
      if (this.getAttribute("current") === "profile") profile.setAttribute("aria-current", "page");
      container.append(profile);

      if (user.role === "admin") {
        const admin = document.createElement("a");
        admin.dataset.page = "admin";
        admin.href = "/frontend/admin/dashboard.html";
        admin.textContent = "Admin";
        if (this.getAttribute("current") === "admin") admin.setAttribute("aria-current", "page");
        container.append(admin);
      }

      const logout = document.createElement("button");
      logout.className = "shared-logout";
      logout.type = "button";
      logout.textContent = "Log out";
      logout.addEventListener("click", async () => {
        logout.disabled = true;
        try {
          await api("auth/logout", { method: "POST" });
          window.location.assign("/frontend/home/home.html");
        } catch (error) {
          status.hidden = false;
          status.textContent = error.message;
          logout.disabled = false;
        }
      });
      container.append(logout);
    } catch (error) {
      status.hidden = false;
      status.textContent = "Account status is unavailable.";
      console.error("Could not load account navigation.", error);
    }
  }
}

class ToonFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <footer class="shared-footer">
        <a class="shared-brand" href="/frontend/home/home.html">
          <span class="shared-brand-screen" aria-hidden="true">▰</span>
          <span>TOON <b>CAFÉ</b></span>
        </a>
        <p>Cartoon comfort, one channel at a time.</p>
        <nav aria-label="Footer navigation">
          <a href="/frontend/home/home.html">Home</a>
          <a href="/frontend/menu/menu.html">Menu</a>
          <a href="/frontend/showTimes/showTimes.html">Showtimes</a>
          <a href="/index.html">About Us</a>
        </nav>
      </footer>`;
  }
}

if (!customElements.get("toon-navigation")) {
  customElements.define("toon-navigation", ToonNavigation);
}
if (!customElements.get("toon-footer")) {
  customElements.define("toon-footer", ToonFooter);
}
