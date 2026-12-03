import { api } from "../../shared/api.js";
import { siteUrl } from "../../shared/paths.js";

const intro = document.querySelector("[data-settings-intro]");
const content = document.querySelector("[data-settings-content]");
const emailForm = document.querySelector("[data-email-form]");
const passwordForm = document.querySelector("[data-password-form]");

function showFeedback(element, message, kind = "error") {
  element.textContent = message;
  element.dataset.kind = kind;
}

function showLoginLink(message) {
  intro.replaceChildren(document.createTextNode(`${message} `));
  const link = document.createElement("a");
  link.href = siteUrl("frontend/auth/login.html");
  link.textContent = "Log in";
  intro.append(link);
}

async function loadSettings() {
  try {
    const { user } = await api("auth/me");
    if (!user) {
      showLoginLink("Sign in to manage your account settings.");
      return;
    }

    emailForm.elements.email.value = user.email;
    intro.textContent = `Account settings for ${user.displayName}.`;
    content.hidden = false;
  } catch (error) {
    intro.textContent = error.message;
  }
}

emailForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const feedback = document.querySelector("[data-email-feedback]");
  const submitButton = emailForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    const { user } = await api("auth/profile", {
      method: "PATCH",
      body: { email: emailForm.elements.email.value }
    });
    emailForm.elements.email.value = user.email;
    showFeedback(feedback, "Your account email is updated.", "success");
  } catch (error) {
    showFeedback(feedback, error.message);
  } finally {
    submitButton.disabled = false;
  }
});

passwordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const feedback = document.querySelector("[data-password-feedback]");
  const submitButton = passwordForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    await api("auth/password", {
      method: "PATCH",
      body: {
        currentPassword: passwordForm.elements.currentPassword.value,
        newPassword: passwordForm.elements.newPassword.value
      }
    });
    window.location.assign(siteUrl("frontend/auth/login.html"));
  } catch (error) {
    showFeedback(feedback, error.message);
    submitButton.disabled = false;
  }
});

loadSettings();
