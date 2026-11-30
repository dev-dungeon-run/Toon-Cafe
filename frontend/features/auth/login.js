import { api } from "../../shared/api.js";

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

    const requestedDestination = new URLSearchParams(window.location.search).get("next");
    let safeDestination = "/frontend/home/home.html";
    if (requestedDestination) {
      try {
        const destination = new URL(requestedDestination, window.location.origin);
        if (destination.origin === window.location.origin) {
          safeDestination = `${destination.pathname}${destination.search}${destination.hash}`;
        }
      } catch {
        // Keep the safe same-origin homepage destination for malformed URLs.
      }
    }
    window.location.assign(safeDestination);
  } catch (error) {
    feedback.textContent = error.message;
    submitButton.disabled = false;
  }
});
