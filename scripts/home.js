// Home page: the "rewatch club" TV. Picking a tape changes the channel,
// with a burst of TV static in between. Scroll reveals live in toon-fx.js.
const posterTabs = [...document.querySelectorAll("[data-poster]")];
const screen = document.querySelector("[data-spotlight-screen]");
const spotlightImage = document.querySelector("[data-spotlight-image]");
const spotlightTitle = document.querySelector("[data-spotlight-title]");
const channelNumber = document.querySelector("[data-current-slide]");
const channelLabel = document.querySelector("[data-current-slide-label]");

if (posterTabs.length && spotlightImage && spotlightTitle) {
  let selectedIndex = Math.max(0, posterTabs.findIndex((tab) => tab.classList.contains("is-active")));
  let staticTimer;

  const selectPoster = (index, { focus = false } = {}) => {
    selectedIndex = (index + posterTabs.length) % posterTabs.length;
    const selectedPoster = posterTabs[selectedIndex];

    screen?.classList.remove("is-changing");
    void screen?.offsetWidth;
    screen?.classList.add("is-changing");
    window.clearTimeout(staticTimer);
    staticTimer = window.setTimeout(() => screen?.classList.remove("is-changing"), 420);

    // Swap the picture while the static covers the screen.
    window.setTimeout(() => {
      spotlightImage.src = selectedPoster.dataset.image;
      spotlightImage.alt = selectedPoster.dataset.alt;
      spotlightTitle.textContent = selectedPoster.dataset.title;
    }, 140);

    if (channelNumber) channelNumber.textContent = String(selectedIndex + 1).padStart(2, "0");
    if (channelLabel) channelLabel.textContent = String(selectedIndex + 1);

    posterTabs.forEach((tab, tabIndex) => {
      const isSelected = tabIndex === selectedIndex;
      tab.classList.toggle("is-active", isSelected);
      tab.setAttribute("aria-pressed", String(isSelected));
    });
    if (focus) selectedPoster.focus();
  };

  posterTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectPoster(index));
    tab.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        selectPoster(selectedIndex + 1, { focus: true });
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        selectPoster(selectedIndex - 1, { focus: true });
      }
    });
  });

  document.querySelector("[data-carousel-prev]")?.addEventListener("click", () => selectPoster(selectedIndex - 1));
  document.querySelector("[data-carousel-next]")?.addEventListener("click", () => selectPoster(selectedIndex + 1));
}
