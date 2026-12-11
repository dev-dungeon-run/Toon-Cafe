import { api, isApiUnavailable } from "../../shared/api.js";
import { demoAccountFor, startDemo } from "../../shared/demo.js";
import { safeSiteDestination } from "../../shared/paths.js";

const form = document.querySelector("[data-login-form]");
const feedback = document.querySelector("[data-feedback]");

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  feedback.textContent = "";
  feedback.dataset.kind = "";

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  const formData = new FormData(form);

  try {
    await api("auth/login", {
      method: "POST",
      body: {
        email: formData.get("email"),
        password: formData.get("password")
      }
    });

    goToNextPage();
  } catch (error) {
    // No café server (e.g. GitHub Pages): the README's test credentials open the demo accounts.
    if (isApiUnavailable(error)) {
      const account = demoAccountFor(formData.get("email"), formData.get("password"));
      if (account) {
        startDemo(account);
        goToNextPage(account === "admin" ? "frontend/admin/dashboard.html" : undefined);
        return;
      }
      feedback.textContent = "The café server is offline on this preview, so only the test accounts from the README work here. Or use the demo buttons below.";
    } else {
      feedback.textContent = error.message;
    }
    submitButton.disabled = false;
  }
});

// Only same-site destinations are followed; anything else falls back to the given page.
function goToNextPage(fallback) {
  const requestedDestination = new URLSearchParams(window.location.search).get("next");
  window.location.assign(safeSiteDestination(requestedDestination, fallback));
}
