if (!Array.isArray(window.toonCafePrograms)) {
  throw new TypeError("Showtimes program data is missing or invalid.");
}

const programs = window.toonCafePrograms;
const programById = new Map(programs.map((program) => [program.id, program]));
const favoritesKey = "toonCafeShowtimeFavorites";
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
const filterStatus = document.querySelector("[data-filter-status]");
const storageStatus = document.querySelector("[data-storage-status]");
const searchInput = document.querySelector("[data-search]");
const datePicker = document.querySelector("[data-date-picker]");
const favoriteCounts = document.querySelectorAll("[data-favorite-count]");
const featureImage = document.querySelector("[data-feature-image]");
const featureTitle = document.querySelector("[data-feature-title]");
const featureType = document.querySelector("[data-feature-type]");
const featureSaveButton = document.querySelector("[data-feature-save]");
const featureTabs = [...document.querySelectorAll("[data-feature]")];
function showStorageError(message, error) {
  if (storageStatus) {
    storageStatus.hidden = false;
    storageStatus.textContent = message;
  }
  console.error(message, error);
}

function loadFavorites() {
  try {
    const storedValue = window.localStorage.getItem(favoritesKey);
    if (!storedValue) return new Set();
    const parsedValue = JSON.parse(storedValue);
    if (!Array.isArray(parsedValue)) {
      throw new TypeError("Saved favorites must be a list of program IDs.");
    }
    return new Set(parsedValue.filter((id) => typeof id === "string" && programById.has(id)));
  } catch (error) {
    showStorageError("Favorites could not be loaded from this browser. You can still browse the guide.", error);
    return new Set();
  }
}

let favorites = loadFavorites();

function saveFavorites() {
  try {
    window.localStorage.setItem(favoritesKey, JSON.stringify([...favorites]));
    return true;
  } catch (error) {
    showStorageError("Favorites could not be saved in this browser. Check storage permissions and try again.", error);
    return false;
  }
}

function updateFavoriteButtons() {
  document.querySelectorAll("[data-favorite-toggle]").forEach((button) => {
    const program = programById.get(button.dataset.favoriteToggle);
    if (!program) return;

    const isSaved = favorites.has(program.id);
    button.setAttribute("aria-pressed", String(isSaved));
    button.classList.toggle("is-saved", isSaved);
    button.setAttribute("aria-label", `${isSaved ? "Remove" : "Save"} ${program.title} ${isSaved ? "from" : "to"} favorites`);

    const heart = button.querySelector(".favorite-symbol");
    const label = button.querySelector(".favorite-text");
    if (heart) heart.textContent = isSaved ? "♥" : "♡";
    if (label) label.textContent = isSaved ? "Saved" : "Save favorite";
  });

  favoriteCounts.forEach((count) => {
    count.textContent = String(favorites.size);
  });
}

function toggleFavorite(programId) {
  if (!programById.has(programId)) return;
  const wasSaved = favorites.has(programId);
  if (wasSaved) {
    favorites.delete(programId);
  } else {
    favorites.add(programId);
  }

  if (!saveFavorites()) {
    if (wasSaved) {
      favorites.add(programId);
    } else {
      favorites.delete(programId);
    }
  }

  updateFavoriteButtons();
  renderSchedule();
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateForEvent(event) {
  const date = new Date();
  if (event.day === "today") return date;
  if (event.day === "tomorrow") {
    date.setDate(date.getDate() + 1);
    return date;
  }

  const parsedDate = new Date(`${event.day}T12:00:00`);
  if (event.day && !Number.isNaN(parsedDate.getTime())) return parsedDate;
  throw new TypeError(`Unrecognized schedule date: ${event.day}`);
}

function eventMatchesDate(event) {
  if (state.date === "all") return true;
  const eventKey = localDateKey(dateForEvent(event));

  if (state.date === "today") return eventKey === localDateKey(new Date());
  if (state.date === "tomorrow") {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return eventKey === localDateKey(tomorrow);
  }
  return state.date === "custom" && Boolean(state.customDate) && eventKey === state.customDate;
}

function timePeriod(startTime) {
  const [hours] = startTime.split(":").map(Number);
  if (hours >= 5 && hours < 12) return "morning";
  if (hours >= 12 && hours < 17) return "afternoon";
  if (hours >= 17 && hours < 21) return "evening";
  return "night";
}

function eventMatchesTime(event) {
  return state.time === "all" || timePeriod(event.start) === state.time;
}

function matchingEvents(program) {
  return program.schedule.filter((event) => eventMatchesDate(event) && eventMatchesTime(event));
}

function formatTime(value) {
  const [rawHours, rawMinutes] = value.split(":").map(Number);
  const suffix = rawHours >= 12 ? "PM" : "AM";
  const hours = rawHours % 12 || 12;
  return `${hours}:${String(rawMinutes).padStart(2, "0")} ${suffix}`;
}

function formatDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric"
  }).format(date);
}

function createAirings(events) {
  const list = document.createElement("ul");
  list.className = "airing-list";

  events.forEach((event) => {
    const item = document.createElement("li");
    item.className = "airing-slot";

    const period = document.createElement("span");
    period.className = "slot-period";
    period.textContent = timePeriod(event.start).toUpperCase();

    const time = document.createElement("time");
    const dateKey = localDateKey(dateForEvent(event));
    time.dateTime = `${dateKey}T${event.start}`;
    time.textContent = `${formatTime(event.start)} – ${formatTime(event.end)}`;

    item.append(period, time);
    list.append(item);
  });

  return list;
}

function createProgramCard(program, events) {
  const card = document.createElement("article");
  card.className = "program-card";

  const art = document.createElement("div");
  art.className = "program-art";

  const image = document.createElement("img");
  image.src = program.image;
  image.alt = program.alt;
  image.loading = "lazy";
  art.append(image);

  const type = document.createElement("span");
  type.className = "program-type";
  type.textContent = program.type === "movie" ? "Movie" : "Show";
  art.append(type);

  const favoriteButton = document.createElement("button");
  favoriteButton.type = "button";
  favoriteButton.className = "favorite-toggle";
  favoriteButton.dataset.favoriteToggle = program.id;
  favoriteButton.innerHTML = '<span class="favorite-symbol" aria-hidden="true">♡</span>';
  favoriteButton.setAttribute("aria-pressed", "false");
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
    dateLabel.textContent = formatDate(dateForEvent(events[0]));
    body.append(dateLabel, createAirings(events));
  } else {
    const noTimes = document.createElement("p");
    noTimes.className = "no-times";
    noTimes.textContent = "No airing times are listed in the current guide.";
    body.append(noTimes);
  }

  card.append(art, body);
  return card;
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

function describeDateFilter() {
  if (state.date === "today") return "Today";
  if (state.date === "tomorrow") return "Tomorrow";
  if (state.date === "custom") return state.customDate || "Choose a date";
  return "Any date";
}

function renderSchedule() {
  if (!scheduleGrid || !emptyState) return;

  const searchTerm = state.search.trim().toLocaleLowerCase();
  const results = [];

  programs.forEach((program) => {
    if (state.type !== "all" && program.type !== state.type) return;
    if (searchTerm && !program.title.toLocaleLowerCase().includes(searchTerm)) return;
    if (favoritesView && !favorites.has(program.id)) return;
    if (!favoritesView && program.schedule.length === 0) return;

    const events = matchingEvents(program);
    const savedWithoutSchedule = favoritesView && program.schedule.length === 0
      && state.date === "all" && state.time === "all";
    if (events.length || savedWithoutSchedule) {
      results.push({ program, events });
    }
  });

  scheduleGrid.replaceChildren(...results.map(({ program, events }) => createProgramCard(program, events)));
  emptyState.hidden = results.length > 0;
  scheduleGrid.setAttribute("aria-busy", "false");
  updateFavoriteButtons();

  if (filterStatus) {
    const label = favoritesView ? "saved favorite" : "schedule listing";
    filterStatus.textContent = `${results.length} ${label}${results.length === 1 ? "" : "s"} · ${describeDateFilter()} · ${state.time === "all" ? "Any time" : `${state.time[0].toUpperCase()}${state.time.slice(1)}`}`;
  }

  if (results.length === 0) {
    if (favoritesView && favorites.size === 0) {
      emptyTitle.textContent = "Your favorites shelf is empty.";
      emptyMessage.textContent = "Save a show or movie poster above to keep it close on this device.";
    } else if (state.type === "movie") {
      emptyTitle.textContent = "No movie airings are listed yet.";
      emptyMessage.textContent = "Movie posters are featured above, but the existing guide does not include movie airing times.";
    } else {
      emptyTitle.textContent = favoritesView ? "No saved picks match those filters." : "No listings match those filters.";
      emptyMessage.textContent = "Try another date, time of day, or title.";
    }
  }
}

function selectFeatured(index) {
  if (!featureTabs.length || !featureImage || !featureTitle || !featureType || !featureSaveButton) return;

  const normalizedIndex = (index + featureTabs.length) % featureTabs.length;
  const selectedTab = featureTabs[normalizedIndex];
  const program = programById.get(selectedTab.dataset.id);
  if (!program) return;

  featureImage.classList.add("is-changing");
  featureImage.src = program.image;
  featureImage.alt = program.alt;
  featureTitle.textContent = program.title;
  featureType.textContent = program.type === "movie" ? "THEATER PICK · MOVIE" : "FAN FAVORITE · SHOW";

  featureTabs.forEach((tab, tabIndex) => {
    const isSelected = tabIndex === normalizedIndex;
    tab.classList.toggle("is-active", isSelected);
    tab.setAttribute("aria-pressed", String(isSelected));
  });

  featureSaveButton.dataset.favoriteToggle = program.id;
  updateFavoriteButtons();
  window.setTimeout(() => featureImage.classList.remove("is-changing"), 180);
}

function resetFilters() {
  state.type = "all";
  state.date = "all";
  state.customDate = "";
  state.time = "all";
  state.search = "";
  if (searchInput) searchInput.value = "";
  if (datePicker) datePicker.value = "";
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
    if (datePicker) datePicker.value = "";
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

if (datePicker) {
  datePicker.addEventListener("change", () => {
    state.customDate = datePicker.value;
    state.date = state.customDate ? "custom" : "all";
    updateFilterButtons();
    renderSchedule();
  });
}

if (searchInput) {
  searchInput.addEventListener("input", () => {
    state.search = searchInput.value;
    renderSchedule();
  });
}

document.querySelector("[data-clear-filters]")?.addEventListener("click", resetFilters);
document.querySelector("[data-empty-reset]")?.addEventListener("click", resetFilters);

document.querySelector("[data-feature-prev]")?.addEventListener("click", () => {
  const currentIndex = featureTabs.findIndex((tab) => tab.classList.contains("is-active"));
  selectFeatured(currentIndex - 1);
});

document.querySelector("[data-feature-next]")?.addEventListener("click", () => {
  const currentIndex = featureTabs.findIndex((tab) => tab.classList.contains("is-active"));
  selectFeatured(currentIndex + 1);
});

featureTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectFeatured(index));
});

if (featureSaveButton) {
  featureSaveButton.addEventListener("click", () => {
    toggleFavorite(featureSaveButton.dataset.favoriteToggle);
  });
}

if (scheduleGrid) {
  scheduleGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-favorite-toggle]");
    if (button) toggleFavorite(button.dataset.favoriteToggle);
  });
}

const navigation = document.querySelector(".nav-menu");
const navigationToggle = document.querySelector(".nav-toggle");

if (navigation && navigationToggle) {
  const closeNavigation = () => {
    navigation.classList.remove("is-open");
    navigationToggle.setAttribute("aria-expanded", "false");
    navigationToggle.setAttribute("aria-label", "Open navigation");
  };

  navigationToggle.addEventListener("click", () => {
    const isOpen = navigation.classList.toggle("is-open");
    navigationToggle.setAttribute("aria-expanded", String(isOpen));
    navigationToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
  });

  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeNavigation();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navigation.classList.contains("is-open")) {
      closeNavigation();
      navigationToggle.focus();
    }
  });
}

if (favoritesView) {
  const currentNavigationLink = document.querySelector(".nav-links a.is-current");
  currentNavigationLink?.classList.remove("is-current");
  currentNavigationLink?.removeAttribute("aria-current");
  const favoritesNavigationLink = document.querySelector(".favorites-nav");
  favoritesNavigationLink?.classList.add("is-current");
  favoritesNavigationLink?.setAttribute("aria-current", "page");
  document.querySelector("[data-standard-title]")?.setAttribute("hidden", "");
  document.querySelector("[data-favorites-title]")?.removeAttribute("hidden");
}

updateFavoriteButtons();
updateFilterButtons();
renderSchedule();

const revealItems = document.querySelectorAll(".reveal");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if ("IntersectionObserver" in window && !reduceMotion && revealItems.length > 0) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.documentElement.classList.add("reveal-enabled");
  revealItems.forEach((item) => revealObserver.observe(item));
}
