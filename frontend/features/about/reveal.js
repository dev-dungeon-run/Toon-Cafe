const items = document.querySelectorAll(".about-reveal");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (items.length && !reduceMotion && "IntersectionObserver" in window) {
  document.documentElement.classList.add("about-motion-ready");

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });

  items.forEach((item) => revealObserver.observe(item));
}
