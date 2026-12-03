import { api } from "../../shared/api.js";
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

    // Only same-site destinations are followed; anything else falls back to the home page.
    const requestedDestination = new URLSearchParams(window.location.search).get("next");
    window.location.assign(safeSiteDestination(requestedDestination));
  } catch (error) {
    feedback.textContent = error.message;
    submitButton.disabled = false;
  }
});
