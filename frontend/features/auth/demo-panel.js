// Shows the "Try a demo account" panel on the login and register pages when the
// café server can't be reached (e.g. on GitHub Pages).
import { api, isApiUnavailable } from "../../shared/api.js";
import { startDemo } from "../../shared/demo.js";
import { safeSiteDestination } from "../../shared/paths.js";

const panel = document.querySelector("[data-demo-panel]");
const text = panel?.querySelector("[data-demo-text]");

async function showWhenOffline() {
  try {
    const { user } = await api("auth/me");
    if (user?.demo) {
      panel.hidden = false;
      text.textContent = `You're already in demo mode as ${user.displayName}. Switch to the other demo account any time:`;
    }
  } catch (error) {
    if (isApiUnavailable(error)) panel.hidden = false;
  }
}

panel?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-demo-role]");
  if (!button) return;
  const role = button.dataset.demoRole;
  startDemo(role);
  const next = new URLSearchParams(window.location.search).get("next");
  window.location.assign(safeSiteDestination(next, role === "admin" ? "frontend/admin/dashboard.html" : "frontend/home/home.html"));
});

if (panel) showWhenOffline();
