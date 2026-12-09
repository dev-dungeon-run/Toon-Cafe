import { api } from "../../shared/api.js";
import { safeSiteDestination } from "../../shared/paths.js";

const form = document.querySelector("[data-register-form]");
const feedback = document.querySelector("[data-feedback]");

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  feedback.textContent = "";
  feedback.dataset.kind = "";

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  const formData = new FormData(form);

  try {
    await api("auth/register", {
      method: "POST",
      body: {
        displayName: formData.get("displayName"),
        email: formData.get("email"),
        password: formData.get("password")
      }
    });
    window.location.assign(safeSiteDestination(new URLSearchParams(window.location.search).get("next")));
  } catch (error) {
    feedback.textContent = error.message;
    submitButton.disabled = false;
  }
});
