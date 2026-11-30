import { api } from "../../shared/api.js";

const intro = document.querySelector("[data-profile-intro]");
const content = document.querySelector("[data-profile-content]");
const profileForm = document.querySelector("[data-profile-form]");
const passwordForm = document.querySelector("[data-password-form]");

function showFeedback(element, message, kind = "error") {
  element.textContent = message;
  element.dataset.kind = kind;
}

async function loadProfile() {
  try {
    const { user } = await api("auth/me");
    if (!user) {
      intro.textContent = "Sign in to view and edit your profile.";
      return;
    }

    profileForm.elements.displayName.value = user.displayName;
    profileForm.elements.email.value = user.email;
    intro.textContent = `Signed in as ${user.displayName}.`;
    content.hidden = false;
  } catch (error) {
    intro.textContent = error.message;
  }
}

profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const feedback = document.querySelector("[data-profile-feedback]");
  const submitButton = profileForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    const { user } = await api("auth/profile", {
      method: "PATCH",
      body: {
        displayName: profileForm.elements.displayName.value,
        email: profileForm.elements.email.value
      }
    });
    intro.textContent = `Signed in as ${user.displayName}.`;
    showFeedback(feedback, "Profile saved.", "success");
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
    window.location.assign("/frontend/auth/login.html");
  } catch (error) {
    showFeedback(feedback, error.message);
    submitButton.disabled = false;
  }
});

loadProfile();
