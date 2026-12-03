// Loaded as a blocking script in <head>: when the previous page closed with the
// cartoon iris, keep the screen covered until toon-fx.js opens it again.
(function () {
  try {
    if (!sessionStorage.getItem("toon-iris")) return;
    var root = document.documentElement;
    root.classList.add("iris-entering");
    window.setTimeout(function () { root.classList.remove("iris-entering"); }, 1500);
  } catch (error) {
    // Storage can be unavailable (private modes); the page simply loads without the iris.
  }
})();
