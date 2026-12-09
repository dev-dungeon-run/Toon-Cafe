// Home page TV guide: header filter + drawer, fan-favorites carousel,
// theater room booths, weekly calendar, daily lineup and details dialog.
import { api } from "../../shared/api.js";
import { assetUrl, siteUrl } from "../../shared/paths.js";
import { NAV_ITEMS } from "../../shared/components/navigation.js";
import { FEATURED_KEYS, PERIODS, PROGRAMS, sampleLineupFor } from "./lineup.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const AUTOPLAY_MS = 6000;
const DAYS_SHOWN = 7;

const programsByKey = new Map(PROGRAMS.map((program) => [program.key, program]));
const programsById = new Map(PROGRAMS.filter((program) => program.id).map((program) => [program.id, program]));

const requestedType = new URLSearchParams(window.location.search).get("type");
const state = {
  filter: requestedType === "shows" || requestedType === "show" ? "show"
    : requestedType === "movies" || requestedType === "movie" ? "movie" : "all",
  dayOffset: 0,
  source: "sample",
  liveAirings: []
};

/* ---------- Helpers ---------- */

function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function startOfDay(date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

const today = startOfDay(new Date());
const days = Array.from({ length: DAYS_SHOWN }, (_, index) => addDays(today, index));

const timeFormat = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const weekdayLong = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const weekdayShort = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const monthDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const fullDate = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });

const timeRange = (airing) => `${timeFormat.format(airing.startsAt)} – ${timeFormat.format(airing.endsAt)}`;
const dayLabel = (date) => (startOfDay(date).getTime() === today.getTime() ? "Today" : weekdayLong.format(date));
const shortDay = (date) => `${weekdayShort.format(date)}, ${monthDay.format(date)}`;
const matchesFilter = (program) => state.filter === "all" || program.type === state.filter;

function isOnNow(airing, now = new Date()) {
  return airing.startsAt <= now && now < airing.endsAt;
}

/* ---------- Lineup data ---------- */

function lineupFor(date) {
  const dayStart = startOfDay(date).getTime();
  if (state.source === "live") {
    return state.liveAirings
      .filter((airing) => startOfDay(airing.startsAt).getTime() === dayStart)
      .sort((left, right) => left.startsAt - right.startsAt);
  }
  return sampleLineupFor(date).map((entry) => ({ ...entry, program: programsByKey.get(entry.key) }));
}

// Real airings from the café server replace the sample lineup when any fall in
// the coming week. Without a server (e.g. GitHub Pages) the sample stays.
async function loadLiveAirings() {
  try {
    const { programs } = await api("programs");
    const weekEnd = addDays(today, DAYS_SHOWN).getTime();
    const airings = [];

    for (const record of programs) {
      const known = programsById.get(record.id);
      const program = {
        key: known?.key || record.id,
        id: record.id,
        title: record.title,
        type: record.type,
        poster: known?.poster || record.imageUrl,
        wide: known?.wide || null,
        blurb: record.description || known?.blurb || ""
      };
      for (const schedule of record.schedules || []) {
        const startsAt = new Date(schedule.startsAt);
        const endsAt = new Date(schedule.endsAt);
        if (startsAt.getTime() >= today.getTime() && startsAt.getTime() < weekEnd) {
          airings.push({ key: program.key, program, startsAt, endsAt });
        }
      }
    }

    if (airings.length) {
      state.source = "live";
      state.liveAirings = airings;
      return true;
    }
  } catch {
    // No server: keep the sample lineup.
  }
  return false;
}

/* ---------- Header: filter, scroll state, drawer ---------- */

const nav = document.querySelector("[data-tg-nav]");
const filterGroup = document.querySelector("[data-filter-group]");
const filterBlob = document.querySelector("[data-filter-blob]");
const filterButtons = [...document.querySelectorAll("[data-filter]")];

function placeFilterBlob() {
  const active = filterButtons.find((button) => button.dataset.filter === state.filter);
  if (!active || !filterBlob) return;
  filterBlob.style.setProperty("--blob-x", `${active.offsetLeft}px`);
  filterBlob.style.setProperty("--blob-w", `${active.offsetWidth}px`);
}

function setFilter(filter) {
  state.filter = filter;
  filterButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.filter === filter)));
  placeFilterBlob();

  const url = new URL(window.location.href);
  if (filter === "all") url.searchParams.delete("type");
  else url.searchParams.set("type", filter === "show" ? "shows" : "movies");
  window.history.replaceState(null, "", url);

  renderTheater();
  renderSchedule({ animate: true });
}

filterGroup.addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (button && button.dataset.filter !== state.filter) setFilter(button.dataset.filter);
});
// Re-measure whenever a tab changes size (late web fonts, resizing, zoom).
if ("ResizeObserver" in window) {
  const blobObserver = new ResizeObserver(placeFilterBlob);
  filterButtons.forEach((button) => blobObserver.observe(button));
} else {
  window.addEventListener("resize", placeFilterBlob);
}
document.fonts?.ready.then(placeFilterBlob);
document.fonts?.addEventListener?.("loadingdone", placeFilterBlob);

let scrollTicking = false;
window.addEventListener("scroll", () => {
  if (scrollTicking) return;
  scrollTicking = true;
  window.requestAnimationFrame(() => {
    nav.classList.toggle("is-scrolled", window.scrollY > 20);
    scrollTicking = false;
  });
}, { passive: true });

const drawer = document.querySelector("[data-drawer]");
const scrim = document.querySelector("[data-drawer-scrim]");
const burger = document.querySelector("[data-drawer-open]");

function buildDrawerLinks() {
  const list = document.querySelector("[data-drawer-links]");
  for (const item of NAV_ITEMS) {
    const listItem = document.createElement("li");
    const channel = el("span", "tg-drawer-ch", item.channel);
    channel.setAttribute("aria-hidden", "true");
    if (item.href) {
      const link = el("a");
      link.href = siteUrl(item.href);
      link.append(channel, document.createTextNode(item.label));
      if (item.id === "home") link.setAttribute("aria-current", "page");
      listItem.append(link);
    } else {
      const soon = el("span", "tg-drawer-soon");
      soon.setAttribute("aria-disabled", "true");
      soon.append(channel, document.createTextNode(`${item.label} `), el("small", "", "Soon"));
      listItem.append(soon);
    }
    list.append(listItem);
  }
}

function openDrawer() {
  drawer.classList.remove("is-closing");
  drawer.hidden = false;
  scrim.hidden = false;
  burger.setAttribute("aria-expanded", "true");
  drawer.querySelector("[data-drawer-close]").focus();
}

function closeDrawer() {
  if (drawer.hidden) return;
  burger.setAttribute("aria-expanded", "false");
  scrim.hidden = true;
  const finish = () => {
    if (!reduceMotion && !drawer.classList.contains("is-closing")) return;
    drawer.hidden = true;
    drawer.classList.remove("is-closing");
  };
  if (reduceMotion) finish();
  else {
    drawer.classList.add("is-closing");
    drawer.addEventListener("animationend", finish, { once: true });
    // Fallback in case the animation never runs (e.g. a background tab).
    window.setTimeout(finish, 400);
  }
  burger.focus();
}

burger.addEventListener("click", openDrawer);
scrim.addEventListener("click", closeDrawer);
drawer.querySelector("[data-drawer-close]").addEventListener("click", closeDrawer);
document.addEventListener("keydown", (event) => {
  if (drawer.hidden) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeDrawer();
  } else if (event.key === "Tab") {
    // Keep keyboard focus inside the open drawer.
    const focusable = [...drawer.querySelectorAll("a[href], button")];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

/* ---------- Fan favorites carousel ---------- */

const carousel = document.querySelector("[data-carousel]");
const track = document.querySelector("[data-carousel-track]");
const dotsContainer = document.querySelector("[data-carousel-dots]");
const featured = FEATURED_KEYS.map((key) => programsByKey.get(key)).filter(Boolean);
let slideIndex = 0;
let autoplayTimer;
let paused = false;

function buildSlides() {
  featured.forEach((program, index) => {
    const slide = el("button", `tg-slide${program.wide ? "" : " has-poster"}`);
    slide.type = "button";
    slide.setAttribute("aria-label", `${program.title} (${index + 1} of ${featured.length}) — more info`);
    slide.addEventListener("click", (event) => {
      if (dragMoved) {
        event.preventDefault();
        return;
      }
      openDetails(program);
    });

    if (program.wide) {
      const image = el("img", "tg-slide-wide");
      image.src = assetUrl(program.wide);
      image.alt = "";
      slide.append(image);
    } else {
      const backdrop = el("img", "tg-slide-bg");
      backdrop.src = assetUrl(program.poster);
      backdrop.alt = "";
      const poster = el("img", "tg-slide-poster");
      poster.src = assetUrl(program.poster);
      poster.alt = "";
      slide.append(backdrop, poster);
    }

    const copy = el("span", "tg-slide-copy");
    copy.append(
      el("span", `tg-chip${program.type === "movie" ? " is-movie" : ""}`, program.type === "movie" ? "Movie night" : "Fan favorite show"),
      el("span", "tg-slide-title", program.title),
      el("span", "tg-slide-blurb", program.blurb),
      el("span", "tg-slide-more", "More info ↗")
    );
    slide.append(el("span", "tg-slide-shade"), copy);
    track.append(slide);

    const dot = el("button", "tg-dot");
    dot.type = "button";
    dot.setAttribute("aria-label", `Show ${program.title}`);
    dot.addEventListener("click", () => goTo(index));
    dotsContainer.append(dot);
  });
}

function goTo(index) {
  slideIndex = (index + featured.length) % featured.length;
  track.style.transform = `translateX(${-slideIndex * 100}%)`;
  [...track.children].forEach((slide, position) => {
    const current = position === slideIndex;
    slide.classList.toggle("is-current", current);
    slide.tabIndex = current ? 0 : -1;
    slide.setAttribute("aria-hidden", String(!current));
  });
  [...dotsContainer.children].forEach((dot, position) => dot.setAttribute("aria-pressed", String(position === slideIndex)));
  scheduleAutoplay();
}

function scheduleAutoplay() {
  window.clearTimeout(autoplayTimer);
  if (reduceMotion) return;
  // Restart the progress bar on the current dot.
  carousel.classList.remove("is-playing");
  void carousel.offsetWidth;
  if (paused) return;
  carousel.classList.add("is-playing");
  autoplayTimer = window.setTimeout(() => goTo(slideIndex + 1), AUTOPLAY_MS);
}

function setPaused(value) {
  paused = value;
  carousel.classList.toggle("is-paused", value);
  if (value) window.clearTimeout(autoplayTimer);
  else scheduleAutoplay();
}

document.querySelector("[data-carousel-prev]").addEventListener("click", () => goTo(slideIndex - 1));
document.querySelector("[data-carousel-next]").addEventListener("click", () => goTo(slideIndex + 1));
carousel.addEventListener("pointerenter", () => setPaused(true));
carousel.addEventListener("pointerleave", () => setPaused(false));
carousel.addEventListener("focusin", () => setPaused(true));
carousel.addEventListener("focusout", (event) => {
  if (!carousel.contains(event.relatedTarget)) setPaused(false);
});
carousel.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") goTo(slideIndex - 1);
  if (event.key === "ArrowRight") goTo(slideIndex + 1);
});
document.addEventListener("visibilitychange", () => setPaused(document.hidden));

// Swipe / drag between slides.
let dragStartX = null;
let dragMoved = false;
track.addEventListener("pointerdown", (event) => {
  dragStartX = event.clientX;
  dragMoved = false;
});
track.addEventListener("pointermove", (event) => {
  if (dragStartX === null) return;
  const delta = event.clientX - dragStartX;
  if (Math.abs(delta) > 8) {
    dragMoved = true;
    track.classList.add("is-dragging");
    track.style.transform = `translateX(calc(${-slideIndex * 100}% + ${delta}px))`;
  }
});
const endDrag = (event) => {
  if (dragStartX === null) return;
  const delta = event.clientX - dragStartX;
  dragStartX = null;
  track.classList.remove("is-dragging");
  if (dragMoved && Math.abs(delta) > 60) goTo(slideIndex + (delta < 0 ? 1 : -1));
  else goTo(slideIndex);
  window.setTimeout(() => { dragMoved = false; }, 0);
};
track.addEventListener("pointerup", endDrag);
track.addEventListener("pointercancel", endDrag);
track.addEventListener("pointerleave", (event) => {
  if (dragStartX !== null) endDrag(event);
});

/* ---------- Theater room ---------- */

const boothPositions = { show: 0, movie: 0 };

function theaterGroups(type) {
  const groups = new Map();
  for (const airing of lineupFor(today)) {
    if (airing.program.type !== type) continue;
    if (!groups.has(airing.key)) groups.set(airing.key, { program: airing.program, airings: [] });
    groups.get(airing.key).airings.push(airing);
  }
  return [...groups.values()];
}

function renderBooth(booth, direction = 0) {
  const type = booth.dataset.booth;
  booth.hidden = state.filter !== "all" && state.filter !== type;
  const slot = booth.querySelector("[data-booth-slot]");
  const groups = theaterGroups(type);
  const prev = booth.querySelector("[data-booth-prev]");
  const next = booth.querySelector("[data-booth-next]");
  prev.disabled = next.disabled = groups.length < 2;

  if (!groups.length) {
    slot.replaceChildren(el("p", "tg-booth-empty", `No ${type === "movie" ? "movies" : "shows"} in the theater room today.`));
    return;
  }

  boothPositions[type] = (boothPositions[type] + groups.length) % groups.length;
  const { program, airings } = groups[boothPositions[type]];
  const card = el("button", `tg-booth-card${direction < 0 ? " from-left" : ""}`);
  card.type = "button";
  card.setAttribute("aria-label", `${program.title}: ${airings.map(timeRange).join(", ")}. More info`);
  card.addEventListener("click", () => openDetails(program));

  const info = el("span", "tg-booth-info");
  const times = el("ul", "tg-booth-times");
  airings.forEach((airing) => {
    const item = el("li", isOnNow(airing) ? "is-now" : "", timeRange(airing));
    if (isOnNow(airing)) item.prepend("● ");
    times.append(item);
  });
  info.append(el("span", "tg-booth-title", program.title), times);

  const poster = el("img", "tg-booth-poster");
  poster.src = assetUrl(program.poster);
  poster.alt = "";
  poster.loading = "lazy";
  card.append(info, poster);

  const count = el("p", "tg-booth-count", `${boothPositions[type] + 1} / ${groups.length}`);
  count.setAttribute("aria-hidden", "true");
  slot.replaceChildren(card, count);
}

function renderTheater() {
  document.querySelectorAll("[data-booth]").forEach((booth) => renderBooth(booth));
}

document.querySelectorAll("[data-booth]").forEach((booth) => {
  const type = booth.dataset.booth;
  booth.querySelector("[data-booth-prev]").addEventListener("click", () => {
    boothPositions[type] -= 1;
    renderBooth(booth, -1);
  });
  booth.querySelector("[data-booth-next]").addEventListener("click", () => {
    boothPositions[type] += 1;
    renderBooth(booth, 1);
  });
});

/* ---------- Weekly calendar ---------- */

const daysContainer = document.querySelector("[data-days]");

function renderDays() {
  daysContainer.replaceChildren(...days.map((date, index) => {
    const button = el("button", "tg-day");
    button.type = "button";
    button.setAttribute("aria-pressed", String(index === state.dayOffset));
    button.setAttribute("aria-label", `${index === 0 ? "Today, " : ""}${fullDate.format(date)}`);
    button.addEventListener("click", () => selectDay(index));

    const disc = el("span", "tg-day-disc");
    const headliner = lineupFor(date)[0]?.program;
    if (headliner?.poster) {
      const thumb = el("img");
      thumb.src = assetUrl(headliner.poster);
      thumb.alt = "";
      thumb.loading = "lazy";
      disc.append(thumb);
    }
    disc.append(el("b", "", weekdayShort.format(date)), el("small", "", monthDay.format(date)));
    button.append(el("span", "tg-day-name", dayLabel(date)), disc);
    return button;
  }));
}

daysContainer.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  const buttons = [...daysContainer.children];
  const current = buttons.indexOf(document.activeElement);
  if (current < 0) return;
  event.preventDefault();
  const next = buttons[(current + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length];
  next.focus();
  next.scrollIntoView({ block: "nearest", inline: "nearest" });
});

function selectDay(index) {
  if (index === state.dayOffset) return;
  state.dayOffset = index;
  [...daysContainer.children].forEach((button, position) => button.setAttribute("aria-pressed", String(position === index)));
  renderSchedule({ animate: true });
}

/* ---------- Time-of-day links ---------- */

const periodLinks = document.querySelector("[data-period-links]");
periodLinks.replaceChildren(...PERIODS.map((period) => {
  const link = el("a", "tg-period-link");
  link.href = `#period-${period.id}`;
  link.dataset.period = period.id;
  link.append(el("strong", "", `${period.icon} ${period.label}`), el("small", "", period.range));
  return link;
}));

const periodObserver = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      periodLinks.querySelectorAll("a").forEach((link) => {
        link.classList.toggle("is-active", link.dataset.period === entry.target.dataset.period);
      });
    });
  }, { rootMargin: "-45% 0px -50% 0px" })
  : null;

/* ---------- Daily lineup ---------- */

const scheduleWrap = document.querySelector("[data-schedule]");
const scheduleTitle = document.querySelector("[data-schedule-title]");

function periodFor(date) {
  const hour = date.getHours();
  return PERIODS.find((period) => hour >= period.from && hour < period.to)?.id || "night";
}

function createCard(airing, index, badge) {
  const { program } = airing;
  const date = days[state.dayOffset];
  const card = el("button", `tg-card${program.type === "movie" ? " is-movie" : ""}`);
  card.type = "button";
  card.style.setProperty("--i", String(index));
  card.setAttribute("aria-label", `${program.title}, ${program.type}, ${dayLabel(date)} ${timeRange(airing)}${badge ? `, ${badge}` : ""}. More info`);
  card.addEventListener("click", () => openDetails(program));

  const art = el("span", "tg-card-art");
  const image = el("img");
  image.src = assetUrl(program.poster);
  image.alt = "";
  image.loading = "lazy";
  art.append(image, el("span", "tg-card-badge", program.type === "movie" ? "MOVIE" : "SHOW"));
  if (badge) art.append(el("span", `tg-card-live${badge === "Up next" ? " is-next" : ""}`, badge.toUpperCase()));

  const body = el("span", "tg-card-body");
  body.append(
    el("span", "tg-card-title", program.title),
    el("span", "tg-card-day", dayLabel(date)),
    el("span", "tg-card-time", timeRange(airing))
  );
  card.append(art, body);
  return card;
}

function buildSchedule() {
  const date = days[state.dayOffset];
  const airings = lineupFor(date).filter((airing) => matchesFilter(airing.program));
  const now = new Date();
  const isToday = state.dayOffset === 0;
  const upNext = isToday ? airings.find((airing) => airing.startsAt > now) : null;

  scheduleTitle.textContent = isToday ? "Today's lineup" : `${dayLabel(date)}'s lineup`;
  periodObserver?.disconnect();

  return PERIODS.map((period) => {
    const section = el("section", "tg-period");
    section.id = `period-${period.id}`;
    section.dataset.period = period.id;
    section.setAttribute("aria-labelledby", `period-title-${period.id}`);

    const head = el("div", "tg-period-head");
    const icon = el("span", "tg-period-icon", period.icon);
    icon.setAttribute("aria-hidden", "true");
    const title = el("h3", "", period.label);
    title.id = `period-title-${period.id}`;
    head.append(icon, title, el("span", "tg-period-range", period.range));

    const items = airings.filter((airing) => periodFor(airing.startsAt) === period.id);
    let body;
    if (items.length) {
      body = el("div", "tg-grid");
      items.forEach((airing, index) => {
        const badge = isToday && isOnNow(airing, now) ? "On now" : airing === upNext ? "Up next" : "";
        body.append(createCard(airing, index, badge));
      });
    } else {
      const kind = state.filter === "movie" ? "movies" : state.filter === "show" ? "shows" : "cartoons";
      body = el("p", "tg-period-empty", `No ${kind} this ${period.label.toLowerCase()} — the TV's taking a nap. 💤`);
    }

    section.append(head, body);
    periodObserver?.observe(section);
    return section;
  });
}

let switchTimer;
function renderSchedule({ animate = false } = {}) {
  window.clearTimeout(switchTimer);
  if (!animate || reduceMotion) {
    scheduleWrap.replaceChildren(...buildSchedule());
    return;
  }
  scheduleWrap.classList.add("is-switching");
  switchTimer = window.setTimeout(() => {
    scheduleWrap.replaceChildren(...buildSchedule());
    scheduleWrap.classList.remove("is-switching");
  }, 220);
}

/* ---------- Details dialog ---------- */

const dialog = document.querySelector("[data-details]");

function openDetails(program) {
  dialog.querySelector("[data-details-poster]").src = assetUrl(program.poster);
  dialog.querySelector("[data-details-type]").textContent = program.type === "movie" ? "Movie" : "Show";
  dialog.querySelector("[data-details-title]").textContent = program.title;
  dialog.querySelector("[data-details-blurb]").textContent = program.blurb || "";

  const list = dialog.querySelector("[data-details-airings]");
  const airings = days.flatMap((date) => lineupFor(date).filter((airing) => airing.key === program.key));
  list.replaceChildren(...(airings.length
    ? airings.slice(0, 14).map((airing) => {
      const item = el("li");
      item.append(el("span", "", dayLabel(airing.startsAt) === "Today" ? "Today" : shortDay(airing.startsAt)), el("span", "", timeRange(airing)));
      return item;
    })
    : [el("li", "", "No airings on the guide this week.")]));

  dialog.querySelector("[data-details-link]").href =
    siteUrl(`frontend/showTimes/showTimes.html?type=${program.type === "movie" ? "movies" : "shows"}#favorites`);

  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

function closeDetails() {
  if (typeof dialog.close === "function" && dialog.open) dialog.close();
  else dialog.removeAttribute("open");
}

dialog.querySelector("[data-details-close]").addEventListener("click", closeDetails);
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) closeDetails();
});

/* ---------- Start ---------- */

function renderGuide() {
  renderDays();
  renderTheater();
  renderSchedule();
  const note = document.querySelector("[data-sample-note]");
  note.hidden = state.source !== "sample";
  note.textContent = "✦ Sample lineup — these times are for demo only. Real airings appear here once they're added in the admin dashboard.";
}

buildDrawerLinks();
buildSlides();
filterButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.filter === state.filter)));
placeFilterBlob();
goTo(0);
renderGuide();

loadLiveAirings().then((live) => {
  if (live) renderGuide();
});
