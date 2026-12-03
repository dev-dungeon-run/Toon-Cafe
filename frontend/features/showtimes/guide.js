import { api, isApiUnavailable } from "../../shared/api.js";
import { assetUrl, siteUrl } from "../../shared/paths.js";

// The program catalog from database/seeds/001_programs.sql, used only when the
// API is unreachable (for example on GitHub Pages) so the featured posters still
// work. It deliberately carries no airing times.
const OFFLINE_CATALOG = [
  ["0f7608db-c3e5-4e1f-b2f6-39817600a001", "show", "Adventure Time", "images/showTimesImg/airingShows/AdventureTime2.jpg"],
  ["0f7608db-c3e5-4e1f-b2f6-39817600a002", "show", "Amazing World of Gumball", "images/showTimesImg/theaterRoomShowsCarousel/AmazingWorldOfGumball.jpg"],
  ["0f7608db-c3e5-4e1f-b2f6-39817600a003", "show", "Regular Show", "images/showTimesImg/fanFavoritsCarasoul/regularShow.jpg"],
  ["0f7608db-c3e5-4e1f-b2f6-39817600a004", "movie", "Big Hero 6", "images/showTimesImg/theaterRoomMoviesCarousel/BigHero6.jpg"],
  ["0f7608db-c3e5-4e1f-b2f6-39817600a005", "movie", "Incredibles 2", "images/showTimesImg/theaterRoomMoviesCarousel/Incedibles2.jpg"],
  ["0f7608db-c3e5-4e1f-b2f6-39817600a006", "movie", "The Iron Giant", "images/showTimesImg/theaterRoomMoviesCarousel/TheIronGiant.jpg"]
].map(([id, type, title, imageUrl]) => ({ id, type, title, imageUrl, description: "", genres: [], schedules: [] }));

const query = new URLSearchParams(window.location.search);
const favoritesView = query.get("view") === "favorites";
const requestedType = query.get("type");
const validTypes = new Set(["all", "show", "movie"]);
const state = {
  type: requestedType === "shows" ? "show" : requestedType === "movies" ? "movie" : validTypes.has(requestedType) ? requestedType : "all",
  date: "all",
  customDate: "",
  time: "all",
  search: ""
};

const scheduleGrid = document.querySelector("[data-schedule-grid]");
const emptyState = document.querySelector("[data-empty-state]");
const emptyTitle = document.querySelector("[data-empty-title]");
const emptyMessage = document.querySelector("[data-empty-message]");
const emptyBrowse = document.querySelector("[data-empty-browse]");
const filterStatus = document.querySelector("[data-filter-status]");
const guideMessage = document.querySelector("[data-guide-message]");
const searchInput = document.querySelector("[data-search]");
const datePicker = document.querySelector("[data-date-picker]");
const favoriteCounts = document.querySelectorAll("[data-favorite-count]");
const featureImage = document.querySelector("[data-feature-image]");
const featureTitle = document.querySelector("[data-feature-title]");
const featureType = document.querySelector("[data-feature-type]");
const featureSaveButton = document.querySelector("[data-feature-save]");
const featureTabs = [...document.querySelectorAll("[data-feature]")];

let programs = [];
let favoritePrograms = [];
let currentUser = null;
let favoritesUnavailable = false;
let programById = new Map();
let guideOffline = false;

function showGuideMessage(message) {
  if (!guideMessage) return;
  guideMessage.hidden = false;
  guideMessage.textContent = message;
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function eventDate(event) {
  return new Date(event.startsAt);
}

function eventMatchesDate(event) {
  const key = localDateKey(eventDate(event));
  if (state.date === "all") return true;
  if (state.date === "custom") return Boolean(state.customDate) && key === state.customDate;
  if (state.date === "today") return key === localDateKey(new Date());
  if (state.date === "tomorrow") {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return key === localDateKey(tomorrow);
  }
  return false;
}

function timePeriod(date) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

function matchingEvents(program) {
  return program.schedules
    .filter((event) => {
      const start = eventDate(event);
      return eventMatchesDate(event) && (state.time === "all" || timePeriod(start) === state.time);
    })
    .sort((left, right) => new Date(left.startsAt) - new Date(right.startsAt));
}

function formatTime(value) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric"
  }).format(new Date(value));
}

function createAirings(events) {
  const list = document.createElement("ul");
  list.className = "airing-list";

  events.forEach((event) => {
    const item = document.createElement("li");
    item.className = "airing-slot";

    const period = document.createElement("span");
    period.className = "slot-period";
    period.textContent = timePeriod(eventDate(event)).toUpperCase();

    const time = document.createElement("time");
    time.dateTime = event.startsAt;
    time.textContent = `${formatTime(event.startsAt)} – ${formatTime(event.endsAt)}`;

    item.append(period, time);
    list.append(item);
  });

  return list;
}

function createProgramCard(program, events, index) {
  const card = document.createElement("article");
  card.className = `program-card${program.type === "movie" ? " is-movie" : ""}`;
  card.style.setProperty("--card-index", String(index));

  const art = document.createElement("div");
  art.className = "program-art";

  if (program.imageUrl) {
    const image = document.createElement("img");
    image.src = assetUrl(program.imageUrl);
    image.alt = `${program.title} poster`;
    image.loading = "lazy";
    art.append(image);
  }

  const type = document.createElement("span");
  type.className = "program-type";
  type.textContent = program.type === "movie" ? "Movie" : "Show";
  art.append(type);

  const favoriteButton = document.createElement("button");
  favoriteButton.type = "button";
  favoriteButton.className = "favorite-toggle";
  favoriteButton.dataset.favoriteToggle = program.id;
  favoriteButton.setAttribute("aria-pressed", "false");
  favoriteButton.innerHTML = '<span class="favorite-symbol" aria-hidden="true">♡</span>';
  art.append(favoriteButton);

  const body = document.createElement("div");
  body.className = "program-body";

  const kicker = document.createElement("p");
  kicker.className = "program-kicker";
  kicker.textContent = favoritesView ? "SAVED PICK" : "ON THE GUIDE";

  const title = document.createElement("h3");
  title.textContent = program.title;
  body.append(kicker, title);

  if (events.length) {
    const dateLabel = document.createElement("p");
    dateLabel.className = "program-date";
    dateLabel.textContent = formatDate(events[0].startsAt);
    body.append(dateLabel, createAirings(events));
  } else {
    const noTimes = document.createElement("p");
    noTimes.className = "no-times";
    noTimes.textContent = "No verified airing times are listed.";
    body.append(noTimes);
  }

  if (program.genres.length) {
    const genres = document.createElement("p");
    genres.className = "program-genres";
    genres.textContent = program.genres.join(" · ");
    body.append(genres);
  }

  card.append(art, body);
  return card;
}

function describeDateFilter() {
  if (state.date === "today") return "Today";
  if (state.date === "tomorrow") return "Tomorrow";
  if (state.date === "custom") return state.customDate || "Choose a date";
  return "Any date";
}

function updateFilterButtons() {
  document.querySelectorAll("[data-type-filter]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.typeFilter === state.type));
  });
  document.querySelectorAll("[data-date-filter]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.dateFilter === state.date));
  });
  document.querySelectorAll("[data-time-filter]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.timeFilter === state.time));
  });
}

function updateFavoriteButtons() {
  const favoriteIds = new Set(favoritePrograms.map((program) => program.id));

  document.querySelectorAll("[data-favorite-toggle]").forEach((button) => {
    const program = programById.get(button.dataset.favoriteToggle);
    if (!program) return;

    const isSaved = favoriteIds.has(program.id);
    button.setAttribute("aria-pressed", String(isSaved));
    button.classList.toggle("is-saved", isSaved);
    button.setAttribute("aria-label", `${isSaved ? "Remove" : "Save"} ${program.title} ${isSaved ? "from" : "to"} favorites`);

    const heart = button.querySelector(".favorite-symbol");
    const label = button.querySelector(".favorite-text");
    if (heart) heart.textContent = isSaved ? "♥" : "♡";
    if (label) label.textContent = isSaved ? "Saved" : "Save favorite";
  });

  favoriteCounts.forEach((count) => {
    count.textContent = String(favoritePrograms.length);
  });
}

function renderSchedule() {
  const source = favoritesView ? favoritePrograms : programs;
  const searchTerm = state.search.trim().toLocaleLowerCase();
  const results = [];

  source.forEach((program) => {
    if (state.type !== "all" && program.type !== state.type) return;
    if (searchTerm && !program.title.toLocaleLowerCase().includes(searchTerm)) return;
    if (!favoritesView && program.schedules.length === 0) return;

    const events = matchingEvents(program);
    if (events.length || favoritesView) results.push({ program, events });
  });

  scheduleGrid.replaceChildren(...results.map(({ program, events }, index) => createProgramCard(program, events, index)));
  scheduleGrid.setAttribute("aria-busy", "false");
  emptyState.hidden = results.length > 0;
  updateFavoriteButtons();

  if (filterStatus) {
    const label = favoritesView ? "saved favorite" : "schedule listing";
    const timeLabel = state.time === "all"
      ? "Any time"
      : `${state.time[0].toUpperCase()}${state.time.slice(1)}`;
    filterStatus.textContent = `${results.length} ${label}${results.length === 1 ? "" : "s"} · ${describeDateFilter()} · ${timeLabel}`;
  }

  if (results.length) return;
  if (guideOffline) {
    emptyTitle.textContent = "The guide is off the air right now.";
    emptyMessage.textContent = favoritesView
      ? "Saved favorites live on the Toon Café server, which isn't connected on this preview."
      : "Live listings come from the Toon Café server, which isn't connected on this preview. The featured picks above still work!";
    emptyBrowse.href = "#favorites";
    emptyBrowse.textContent = "Browse featured picks";
  } else if (favoritesView && !currentUser) {
    emptyTitle.textContent = "Sign in to see your favorites.";
    emptyMessage.textContent = "Favorites belong to your account and are available after you log in.";
    emptyBrowse.href = siteUrl("frontend/auth/login.html");
    emptyBrowse.textContent = "Log in";
  } else if (favoritesView && favoritesUnavailable) {
    emptyTitle.textContent = "Your favorites couldn't be loaded.";
    emptyMessage.textContent = "Please try again in a moment.";
    emptyBrowse.href = window.location.pathname + window.location.search;
    emptyBrowse.textContent = "Try again";
  } else if (favoritesView && favoritePrograms.length === 0) {
    emptyTitle.textContent = "Your favorites shelf is empty.";
    emptyMessage.textContent = "Save a show or movie poster above to keep it close in your account.";
    emptyBrowse.href = "#favorites";
    emptyBrowse.textContent = "Browse featured picks";
  } else if (state.type === "movie") {
    emptyTitle.textContent = "No movie airings are listed yet.";
    emptyMessage.textContent = "The catalog has movie posters, but no verified movie airing times have been entered.";
  } else if (programs.length === 0) {
    emptyTitle.textContent = "The guide is waiting for its first listing.";
    emptyMessage.textContent = "An administrator can add programs and verified airing times.";
  } else {
    emptyTitle.textContent = "No listings match those filters.";
    emptyMessage.textContent = "Try another date, time of day, or title.";
  }
}

function selectFeatured(programId) {
  const program = programById.get(programId);
  const selectedTab = featureTabs.find((tab) => tab.dataset.id === programId);
  if (!program || !selectedTab) return;

  featureImage.classList.add("is-changing");
  featureImage.hidden = !program.imageUrl;
  if (program.imageUrl) featureImage.src = assetUrl(program.imageUrl);
  featureImage.alt = `${program.title} poster artwork`;
  featureTitle.textContent = program.title;
  featureType.textContent = program.type === "movie" ? "THEATER PICK · MOVIE" : "FAN FAVORITE · SHOW";
  featureSaveButton.dataset.favoriteToggle = program.id;

  featureTabs.forEach((tab) => {
    const isSelected = tab === selectedTab;
    tab.classList.toggle("is-active", isSelected);
    tab.setAttribute("aria-pressed", String(isSelected));
  });

  updateFavoriteButtons();
  window.setTimeout(() => featureImage.classList.remove("is-changing"), 180);
}

function configureFeaturedTitles() {
  featureTabs.forEach((tab) => {
    const program = programById.get(tab.dataset.id);
    tab.hidden = !program;
    if (!program) return;
    tab.setAttribute("aria-label", `Show ${program.title}`);
    const image = tab.querySelector("img");
    if (image && program.imageUrl) {
      image.src = assetUrl(program.imageUrl);
      image.alt = "";
    }
  });

  const firstAvailable = featureTabs.find((tab) => programById.has(tab.dataset.id));
  if (firstAvailable) selectFeatured(firstAvailable.dataset.id);
}

async function toggleFavorite(programId) {
  if (guideOffline) {
    showGuideMessage("Saving favorites needs the Toon Café server, which isn't connected on this preview.");
    return;
  }
  if (!currentUser) {
    showGuideMessage("Log in to save favorites to your account.");
    return;
  }

  const button = [...document.querySelectorAll("[data-favorite-toggle]")]
    .find((item) => item.dataset.favoriteToggle === programId);
  if (button) button.disabled = true;

  try {
    const saved = favoritePrograms.some((program) => program.id === programId);
    await api(`favorites/${encodeURIComponent(programId)}`, { method: saved ? "DELETE" : "PUT" });
    if (saved) {
      favoritePrograms = favoritePrograms.filter((program) => program.id !== programId);
    } else {
      const program = programById.get(programId);
      if (!program) throw new Error("The selected program is no longer available.");
      favoritePrograms = [...favoritePrograms, program];
    }
    renderSchedule();
  } catch (error) {
    showGuideMessage(error.message);
    if (button) button.disabled = false;
  }
}

function resetFilters() {
  state.type = "all";
  state.date = "all";
  state.customDate = "";
  state.time = "all";
  state.search = "";
  searchInput.value = "";
  datePicker.value = "";
  updateFilterButtons();
  renderSchedule();
}

document.querySelectorAll("[data-type-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    state.type = button.dataset.typeFilter;
    updateFilterButtons();
    renderSchedule();
  });
});

document.querySelectorAll("[data-date-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    state.date = button.dataset.dateFilter;
    state.customDate = "";
    datePicker.value = "";
    updateFilterButtons();
    renderSchedule();
  });
});

document.querySelectorAll("[data-time-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    state.time = button.dataset.timeFilter;
    updateFilterButtons();
    renderSchedule();
  });
});

datePicker.addEventListener("change", () => {
  state.customDate = datePicker.value;
  state.date = state.customDate ? "custom" : "all";
  updateFilterButtons();
  renderSchedule();
});

searchInput.addEventListener("input", () => {
  state.search = searchInput.value;
  renderSchedule();
});

document.querySelector("[data-clear-filters]").addEventListener("click", resetFilters);
document.querySelector("[data-empty-reset]").addEventListener("click", resetFilters);
document.querySelector("[data-feature-prev]").addEventListener("click", () => {
  const visibleTabs = featureTabs.filter((tab) => !tab.hidden);
  const currentIndex = visibleTabs.findIndex((tab) => tab.classList.contains("is-active"));
  if (visibleTabs.length) selectFeatured(visibleTabs[(currentIndex - 1 + visibleTabs.length) % visibleTabs.length].dataset.id);
});
document.querySelector("[data-feature-next]").addEventListener("click", () => {
  const visibleTabs = featureTabs.filter((tab) => !tab.hidden);
  const currentIndex = visibleTabs.findIndex((tab) => tab.classList.contains("is-active"));
  if (visibleTabs.length) selectFeatured(visibleTabs[(currentIndex + 1) % visibleTabs.length].dataset.id);
});
featureTabs.forEach((tab) => {
  tab.addEventListener("click", () => selectFeatured(tab.dataset.id));
});
featureSaveButton.addEventListener("click", () => toggleFavorite(featureSaveButton.dataset.favoriteToggle));
scheduleGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-favorite-toggle]");
  if (button) toggleFavorite(button.dataset.favoriteToggle);
});

async function initializeGuide() {
  scheduleGrid.setAttribute("aria-busy", "true");
  try {
    const result = await api("programs");
    programs = result.programs;
    programById = new Map(programs.map((program) => [program.id, program]));
  } catch (error) {
    if (isApiUnavailable(error)) {
      guideOffline = true;
      programs = OFFLINE_CATALOG;
      showGuideMessage("You're watching the offline preview: posters are here, but live listings and favorites need the Toon Café server.");
    } else {
      programs = [];
      showGuideMessage(`Could not load the program guide: ${error.message}`);
    }
    programById = new Map(programs.map((program) => [program.id, program]));
  }

  if (!guideOffline) {
    try {
      const result = await api("auth/me");
      currentUser = result.user;
    } catch (error) {
      currentUser = null;
      showGuideMessage(`Account information is unavailable: ${error.message}`);
    }
  }

  if (currentUser) {
    try {
      const favoriteResult = await api("favorites");
      favoritePrograms = favoriteResult.favorites;
    } catch (error) {
      favoritesUnavailable = true;
      favoritePrograms = [];
      showGuideMessage(`Favorites are unavailable: ${error.message}`);
    }
  }

  if (favoritesView) {
    const navigation = document.querySelector("toon-navigation");
    navigation?.setAttribute("current", "favorites");
    document.querySelector("[data-standard-title]")?.setAttribute("hidden", "");
    document.querySelector("[data-favorites-title]")?.removeAttribute("hidden");
  }

  configureFeaturedTitles();
  updateFilterButtons();
  renderSchedule();
}

initializeGuide();
