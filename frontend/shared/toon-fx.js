// Toon Café motion layer: iris page transitions, scroll reveals, click bursts and tilt.
// Everything here is decoration; pages work the same without it.
import "./components/mascot.js";

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const IRIS_KEY = "toon-iris";

function readIrisOrigin() {
  try {
    const value = sessionStorage.getItem(IRIS_KEY);
    sessionStorage.removeItem(IRIS_KEY);
    return value;
  } catch {
    return null;
  }
}

function setupIris() {
  const origin = readIrisOrigin();
  if (reduceMotion) {
    root.classList.remove("iris-entering");
    return;
  }

  const iris = document.createElement("div");
  iris.className = "toon-iris is-done";
  iris.setAttribute("aria-hidden", "true");
  document.body.append(iris);

  let openTimer;
  const open = () => {
    iris.className = "toon-iris is-opening";
    root.classList.remove("iris-entering");
    // Fallback in case animationend never fires (e.g. a throttled background tab).
    window.clearTimeout(openTimer);
    openTimer = window.setTimeout(() => { iris.className = "toon-iris is-done"; }, 900);
  };

  iris.addEventListener("animationend", () => {
    if (iris.classList.contains("is-opening")) iris.className = "toon-iris is-done";
  });

  if (origin) open();

  // Returning with the back button restores a frozen page that still shows a closed iris.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) open();
  });

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;

    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return;

    event.preventDefault();
    const x = event.clientX || window.innerWidth / 2;
    const y = event.clientY || window.innerHeight / 2;
    iris.style.setProperty("--iris-x", `${x}px`);
    iris.style.setProperty("--iris-y", `${y}px`);
    iris.className = "toon-iris is-closing";
    try {
      sessionStorage.setItem(IRIS_KEY, "1");
    } catch {
      // The transition still plays; the next page just will not re-open with it.
    }
    window.setTimeout(() => window.location.assign(url.href), 430);
  });
}

function setupReveal() {
  const items = [...document.querySelectorAll(".reveal")];
  if (!items.length || reduceMotion || !("IntersectionObserver" in window)) return;

  document.querySelectorAll("[data-stagger]").forEach((group) => {
    const step = Number(group.dataset.stagger) || 90;
    [...group.children]
      .filter((child) => child.classList.contains("reveal"))
      .forEach((child, index) => child.style.setProperty("--reveal-delay", `${index * step}ms`));
  });

  root.classList.add("fx-ready");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" });

  items.forEach((item) => observer.observe(item));
}

const POW_WORDS = ["POW!", "ZAP!", "BOING!", "WHAM!", "YAY!", "ZOOM!"];
const POW_COLORS = ["var(--yellow)", "var(--pink)", "var(--sky)", "var(--lime)", "var(--orange)"];

function setupPow() {
  if (reduceMotion) return;
  document.addEventListener("click", (event) => {
    const target = event.target.closest(".btn, [data-pow]");
    if (!target || target.disabled || !event.clientX) return;

    const pow = document.createElement("span");
    pow.className = "toon-pow";
    pow.setAttribute("aria-hidden", "true");
    pow.style.left = `${event.clientX}px`;
    pow.style.top = `${event.clientY}px`;

    for (let index = 0; index < 8; index += 1) {
      const star = document.createElement("i");
      const angle = (Math.PI * 2 * index) / 8 + Math.random() * 0.4;
      const distance = 34 + Math.random() * 30;
      star.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
      star.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
      star.style.setProperty("--pow-color", POW_COLORS[index % POW_COLORS.length]);
      pow.append(star);
    }

    if (target.hasAttribute("data-pow")) {
      const word = document.createElement("b");
      word.textContent = target.dataset.pow || POW_WORDS[Math.floor(Math.random() * POW_WORDS.length)];
      pow.append(word);
    }

    document.body.append(pow);
    window.setTimeout(() => pow.remove(), 760);
  });
}

function setupTilt() {
  if (reduceMotion || !finePointer) return;
  document.querySelectorAll("[data-tilt]").forEach((element) => {
    const strength = Number(element.dataset.tilt) || 8;
    element.addEventListener("pointermove", (event) => {
      const box = element.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      element.style.setProperty("--tilt-x", `${(x * strength).toFixed(2)}deg`);
      element.style.setProperty("--tilt-y", `${(-y * strength).toFixed(2)}deg`);
    });
    element.addEventListener("pointerleave", () => {
      element.style.setProperty("--tilt-x", "0deg");
      element.style.setProperty("--tilt-y", "0deg");
    });
  });
}

function setupScrollHeader() {
  let ticking = false;
  const update = () => {
    ticking = false;
    document.querySelector(".shared-header")?.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }, { passive: true });
  update();
}

setupIris();
setupReveal();
setupPow();
setupTilt();
setupScrollHeader();
