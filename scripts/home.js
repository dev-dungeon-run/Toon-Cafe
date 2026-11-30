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
    if (event.target.closest("a")) {
      closeNavigation();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navigation.classList.contains("is-open")) {
      closeNavigation();
      navigationToggle.focus();
    }
  });
}

const posterTabs = [...document.querySelectorAll("[data-poster]")];
const spotlightImage = document.querySelector("[data-spotlight-image]");
const spotlightTitle = document.querySelector("[data-spotlight-title]");
const currentSlide = document.querySelector("[data-current-slide]");

if (posterTabs.length && spotlightImage && spotlightTitle && currentSlide) {
  let selectedIndex = posterTabs.findIndex((tab) => tab.classList.contains("is-active"));
  selectedIndex = selectedIndex < 0 ? 0 : selectedIndex;

  const selectPoster = (index) => {
    selectedIndex = (index + posterTabs.length) % posterTabs.length;
    const selectedPoster = posterTabs[selectedIndex];

    spotlightImage.classList.add("is-changing");
    spotlightImage.src = selectedPoster.dataset.image;
    spotlightImage.alt = selectedPoster.dataset.alt;
    spotlightTitle.textContent = selectedPoster.dataset.title;
    currentSlide.textContent = String(selectedIndex + 1).padStart(2, "0");

    posterTabs.forEach((tab, tabIndex) => {
      const isSelected = tabIndex === selectedIndex;
      tab.classList.toggle("is-active", isSelected);
      tab.setAttribute("aria-pressed", String(isSelected));
    });

    window.setTimeout(() => spotlightImage.classList.remove("is-changing"), 180);
  };

  posterTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectPoster(index));
  });

  document.querySelector("[data-carousel-prev]")?.addEventListener("click", () => {
    selectPoster(selectedIndex - 1);
  });

  document.querySelector("[data-carousel-next]")?.addEventListener("click", () => {
    selectPoster(selectedIndex + 1);
  });
}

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
  }, { threshold: 0.12 });

  document.documentElement.classList.add("reveal-enabled");
  revealItems.forEach((item) => revealObserver.observe(item));
}
