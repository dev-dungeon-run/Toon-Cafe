import { api } from "../../shared/api.js";
import { AVATAR_OPTIONS } from "../../shared/avatar-options.js";
import { siteUrl } from "../../shared/paths.js";

const intro = document.querySelector("[data-profile-intro]");
const content = document.querySelector("[data-profile-content]");
const profileForm = document.querySelector("[data-profile-form]");
const avatarOptions = document.querySelector("[data-avatar-options]");
const profileAvatar = document.querySelector("[data-profile-avatar]");
const bioCount = document.querySelector("[data-bio-count]");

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

function renderAvatarPicker(selectedKey) {
  avatarOptions.replaceChildren();

  for (const option of AVATAR_OPTIONS) {
    const label = document.createElement("label");
    label.className = "profile-avatar-option";

    const input = document.createElement("input");
    input.type = "radio";
    input.name = "avatarKey";
    input.value = option.key;
    input.checked = option.key === selectedKey;
    input.setAttribute("aria-label", option.label);
    input.addEventListener("change", () => updatePreviewAvatar(option));

    const illustration = document.createElement("span");
    illustration.className = "profile-avatar-option-art";
    illustration.setAttribute("aria-hidden", "true");
    illustration.textContent = option.emoji;

    const name = document.createElement("span");
    name.className = "profile-avatar-option-name";
    name.textContent = option.label;

    label.append(input, illustration, name);
    avatarOptions.append(label);
  }
}

function updatePreviewAvatar(option) {
  profileAvatar.textContent = option.emoji;
}

function updatePreview(user) {
  const memberSince = new Date(user.createdAt);
  document.querySelector("[data-profile-display-name]").textContent = user.displayName;
  document.querySelector("[data-profile-username]").textContent = `@${user.username}`;
  document.querySelector("[data-profile-bio]").textContent = user.bio || "Add a little line about your toon life.";
  updatePreviewAvatar(AVATAR_OPTIONS.find((option) => option.key === user.avatarKey) || AVATAR_OPTIONS[0]);
  document.querySelector("[data-member-since]").textContent = user.createdAt && !Number.isNaN(memberSince.getTime())
    ? new Intl.DateTimeFormat(undefined, { year: "numeric", month: "long" }).format(memberSince)
    : "Date unavailable";
}

async function loadProfile() {
  try {
    const { user } = await api("auth/me");
    if (!user) {
      showLoginLink("Sign in to make your Toon Café profile your own.");
      return;
    }

    profileForm.elements.displayName.value = user.displayName;
    profileForm.elements.username.value = user.username;
    profileForm.elements.bio.value = user.bio || "";
    bioCount.textContent = String(profileForm.elements.bio.value.length);
    renderAvatarPicker(user.avatarKey);
    updatePreview(user);
    intro.textContent = "A little space for your cartoon-loving self.";
    content.hidden = false;
  } catch (error) {
    intro.textContent = error.message;
  }
}

profileForm.addEventListener("input", (event) => {
  if (event.target.name === "displayName") {
    document.querySelector("[data-profile-display-name]").textContent = event.target.value || "Cartoon Fan";
  }
  if (event.target.name === "username") {
    document.querySelector("[data-profile-username]").textContent = `@${event.target.value || "toonfan"}`;
  }
  if (event.target.name === "bio") {
    document.querySelector("[data-profile-bio]").textContent = event.target.value || "Add a little line about your toon life.";
    bioCount.textContent = String(event.target.value.length);
  }
});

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
        username: profileForm.elements.username.value,
        bio: profileForm.elements.bio.value,
        avatarKey: profileForm.elements.avatarKey.value
      }
    });
    updatePreview(user);
    document.querySelector("toon-navigation")?.renderAccountMenu(user, "profile");
    showFeedback(feedback, "Your profile is saved.", "success");
  } catch (error) {
    showFeedback(feedback, error.message);
  } finally {
    submitButton.disabled = false;
  }
});

loadProfile();
