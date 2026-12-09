import { menuCategories, mockMenuItems } from "./mock-data.js";
import { addToOrder, setupOrder } from "./order.js";

const categoryNav = document.querySelector("[data-category-nav]");
const searchInput = document.querySelector("[data-menu-search]");
const priceFilter = document.querySelector("[data-price-filter]");
const sortSelect = document.querySelector("[data-menu-sort]");
const resultCount = document.querySelector("[data-menu-result-count]");
const menuGrid = document.querySelector("[data-menu-grid]");
const emptyState = document.querySelector("[data-menu-empty]");
const featuredCarousel = document.querySelector("[data-featured-carousel]");
const featuredArt = document.querySelector("[data-featured-art]");
const featuredCount = document.querySelector("[data-featured-count]");
const featuredDialog = document.querySelector("[data-menu-dialog]");

const categoryLabels = new Map(menuCategories.map(({ id, label }) => [id, label]));
const state = {
  category: "all",
  search: "",
  price: "all",
  sort: "featured"
};
const featuredItems = mockMenuItems.filter((item) => item.featured && item.available !== false);
let featuredIndex = 0;

function priceText(price) {
  return typeof price === "number" ? `$${price.toFixed(2)}` : "Price not listed";
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderCategories() {
  categoryNav.replaceChildren();

  menuCategories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "category-tab";
    button.dataset.category = category.id;
    button.setAttribute("aria-pressed", String(state.category === category.id));

    const icon = makeElement("span", "category-icon", category.icon);
    icon.setAttribute("aria-hidden", "true");
    const label = makeElement("span", "category-label", category.label);
    const note = makeElement("small", "category-note", category.note);
    button.append(icon, label, note);
    categoryNav.append(button);
  });
}

function makeMenuCard(item) {
  // The whole card opens the details; a separate button adds the item to the order.
  const card = document.createElement("article");
  card.className = "menu-item-card";
  const openButton = document.createElement("button");
  openButton.type = "button";
  openButton.className = "menu-item-open-btn";
  openButton.dataset.itemId = item.id;
  openButton.setAttribute("aria-label", `View details for ${item.name}`);

  const art = makeElement("span", `menu-item-art art-theme-${item.artTheme}`);
  art.setAttribute("aria-hidden", "true");
  if (item.imageUrl) {
    const image = document.createElement("img");
    image.src = item.imageUrl;
    image.alt = "";
    image.loading = "lazy";
    art.append(image);
  } else {
    art.append(makeElement("span", "menu-item-illustration", item.illustration));
    art.append(makeElement("span", "illustration-spark illustration-spark-one", "✦"));
    art.append(makeElement("span", "illustration-spark illustration-spark-two", "✧"));
  }

  if (item.badge) {
    const badge = makeElement("span", "menu-item-badge", item.badge);
    badge.setAttribute("aria-hidden", "true");
    art.append(badge);
  }

  const details = makeElement("span", "menu-item-copy");
  const category = makeElement("span", "menu-item-category", categoryLabels.get(item.category) || item.category);
  const name = makeElement("span", "menu-item-name", item.name);
  const description = makeElement("span", "menu-item-description", item.description);
  const footer = makeElement("span", "menu-item-footer");
  const addButton = makeElement("button", "menu-item-add", "+ Add");
  addButton.type = "button";
  addButton.dataset.addId = item.id;
  addButton.setAttribute("aria-label", `Add ${item.name} to your order`);
  footer.append(makeElement("span", "menu-item-price", priceText(item.price)), addButton);
  details.append(category, name, description, footer);

  card.append(openButton, art, details);
  return card;
}

function matchesPrice(item) {
  if (state.price === "all") return true;
  if (typeof item.price !== "number") return false;
  if (state.price === "under-4") return item.price < 4;
  if (state.price === "4-to-6") return item.price >= 4 && item.price <= 6;
  return item.price > 6;
}

function getVisibleItems() {
  const search = state.search.trim().toLocaleLowerCase();
  const filtered = mockMenuItems.filter((item) => {
    if (item.available === false) return false;
    const matchesCategory = state.category === "all" || item.category === state.category;
    const matchesSearch = !search || item.name.toLocaleLowerCase().includes(search);
    return matchesCategory && matchesSearch && matchesPrice(item);
  });

  if (state.sort === "name-asc") {
    filtered.sort((left, right) => left.name.localeCompare(right.name));
  } else if (state.sort === "price-asc") {
    filtered.sort((left, right) => {
      if (typeof left.price !== "number") return typeof right.price !== "number" ? left.name.localeCompare(right.name) : 1;
      if (typeof right.price !== "number") return -1;
      return left.price - right.price;
    });
  } else if (state.sort === "price-desc") {
    filtered.sort((left, right) => {
      if (typeof left.price !== "number") return typeof right.price !== "number" ? left.name.localeCompare(right.name) : 1;
      if (typeof right.price !== "number") return -1;
      return right.price - left.price;
    });
  }

  return filtered;
}

function describeFilters(count) {
  const category = menuCategories.find((item) => item.id === state.category)?.label || "All items";
  const price = priceFilter.options[priceFilter.selectedIndex].textContent;
  const search = state.search.trim() ? ` · Search: “${state.search.trim()}”` : "";
  resultCount.textContent = `${count} sample ${count === 1 ? "item" : "items"} · ${category} · ${price}${search}`;
}

function renderMenu() {
  const items = getVisibleItems();
  menuGrid.replaceChildren(...items.map(makeMenuCard));
  menuGrid.setAttribute("aria-busy", "false");
  emptyState.hidden = items.length > 0;
  describeFilters(items.length);
  renderCategories();
}

function showFeatured(index) {
  if (!featuredItems.length) {
    featuredCarousel.hidden = true;
    return;
  }

  featuredIndex = (index + featuredItems.length) % featuredItems.length;
  const item = featuredItems[featuredIndex];
  featuredCarousel.classList.add("is-changing");
  featuredArt.classList.remove("art-theme-pink", "art-theme-coffee", "art-theme-berry", "art-theme-mint", "art-theme-yellow");
  featuredArt.classList.add(`art-theme-${item.artTheme}`);
  const featuredImage = featuredArt.querySelector("[data-featured-image]");
  const featuredIllustration = featuredArt.querySelector("[data-featured-illustration]");
  if (item.imageUrl) {
    featuredImage.src = item.imageUrl;
    featuredImage.hidden = false;
    featuredIllustration.hidden = true;
  } else {
    featuredImage.hidden = true;
    featuredImage.removeAttribute("src");
    featuredIllustration.hidden = false;
    featuredIllustration.textContent = item.illustration;
  }
  featuredArt.querySelector("[data-featured-badge]").textContent = item.badge || "SAMPLE PICK";
  featuredCarousel.querySelector("[data-featured-category]").textContent = categoryLabels.get(item.category) || item.category;
  featuredCarousel.querySelector("[data-featured-name]").textContent = item.name;
  featuredCarousel.querySelector("[data-featured-description]").textContent = item.description;
  featuredCarousel.querySelector("[data-featured-price]").textContent = priceText(item.price);
  featuredCarousel.querySelector("[data-featured-details]").dataset.itemId = item.id;
  featuredCarousel.querySelector("[data-featured-add]").dataset.itemId = item.id;
  featuredCount.textContent = `${featuredIndex + 1} of ${featuredItems.length} · sample items`;

  featuredCarousel.querySelector("[data-featured-dots]").replaceChildren(
    ...featuredItems.map((featuredItem, itemIndex) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "featured-dot";
      dot.dataset.featuredIndex = String(itemIndex);
      dot.setAttribute("aria-label", `Show ${featuredItem.name}, item ${itemIndex + 1} of ${featuredItems.length}`);
      dot.setAttribute("aria-pressed", String(itemIndex === featuredIndex));
      return dot;
    })
  );

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => featuredCarousel.classList.remove("is-changing"));
  });
}

function addDetailList(container, heading, entries, fallback) {
  const section = makeElement("div", "detail-data-group");
  section.append(makeElement("h3", "", heading));

  if (entries.length) {
    const list = document.createElement("ul");
    entries.forEach((entry) => list.append(makeElement("li", "", entry)));
    section.append(list);
  } else {
    section.append(makeElement("p", "", fallback));
  }
  container.append(section);
}

function openDetails(item) {
  if (!item) return;

  const art = featuredDialog.querySelector("[data-detail-art]");
  art.classList.remove("art-theme-pink", "art-theme-coffee", "art-theme-berry", "art-theme-mint", "art-theme-yellow");
  art.classList.add(`art-theme-${item.artTheme}`);
  const detailImage = art.querySelector("[data-detail-image]");
  const detailIllustration = art.querySelector("[data-detail-illustration]");
  if (item.imageUrl) {
    detailImage.src = item.imageUrl;
    detailImage.hidden = false;
    detailIllustration.hidden = true;
  } else {
    detailImage.hidden = true;
    detailImage.removeAttribute("src");
    detailIllustration.hidden = false;
    detailIllustration.textContent = item.illustration;
  }
  featuredDialog.querySelector("[data-detail-category]").textContent = categoryLabels.get(item.category) || item.category;
  featuredDialog.querySelector("[data-detail-name]").textContent = item.name;
  featuredDialog.querySelector("[data-detail-description]").textContent = item.description;
  featuredDialog.querySelector("[data-detail-price]").textContent = priceText(item.price);
  featuredDialog.querySelector("[data-detail-add]").dataset.itemId = item.id;

  const notes = featuredDialog.querySelector("[data-detail-notes]");
  notes.replaceChildren();
  addDetailList(notes, "Dietary information", item.dietaryTags || [], "No dietary labels are supplied for this sample.");
  addDetailList(notes, "Options", item.options || [], "No customization options are listed for this sample.");

  if (typeof featuredDialog.showModal === "function") {
    featuredDialog.showModal();
  } else {
    featuredDialog.setAttribute("open", "");
  }
}

function closeDetails() {
  if (typeof featuredDialog.close === "function" && featuredDialog.open) {
    featuredDialog.close();
  } else {
    featuredDialog.removeAttribute("open");
  }
}

function clearFilters() {
  state.category = "all";
  state.search = "";
  state.price = "all";
  state.sort = "featured";
  searchInput.value = "";
  priceFilter.value = "all";
  sortSelect.value = "featured";
  renderMenu();
}

categoryNav.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  state.category = button.dataset.category;
  renderMenu();
});

searchInput.addEventListener("input", () => {
  state.search = searchInput.value;
  renderMenu();
});

priceFilter.addEventListener("change", () => {
  state.price = priceFilter.value;
  renderMenu();
});

sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  renderMenu();
});

document.querySelector("[data-clear-filters]").addEventListener("click", clearFilters);
document.querySelector("[data-empty-clear]").addEventListener("click", clearFilters);

menuGrid.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add-id]");
  if (addButton) {
    addToOrder(addButton.dataset.addId);
    return;
  }
  const card = event.target.closest("[data-item-id]");
  if (card) openDetails(mockMenuItems.find((item) => item.id === card.dataset.itemId));
});

featuredCarousel.querySelector("[data-featured-prev]").addEventListener("click", () => {
  showFeatured(featuredIndex - 1);
});
featuredCarousel.querySelector("[data-featured-next]").addEventListener("click", () => {
  showFeatured(featuredIndex + 1);
});
featuredCarousel.querySelector("[data-featured-dots]").addEventListener("click", (event) => {
  const dot = event.target.closest("[data-featured-index]");
  if (dot) showFeatured(Number(dot.dataset.featuredIndex));
});
featuredCarousel.querySelector("[data-featured-details]").addEventListener("click", (event) => {
  openDetails(mockMenuItems.find((item) => item.id === event.currentTarget.dataset.itemId));
});

featuredCarousel.querySelector("[data-featured-add]").addEventListener("click", (event) => {
  addToOrder(event.currentTarget.dataset.itemId);
});
featuredDialog.querySelector("[data-detail-add]").addEventListener("click", (event) => {
  addToOrder(event.currentTarget.dataset.itemId);
  closeDetails();
});
featuredDialog.querySelector("[data-detail-close]").addEventListener("click", closeDetails);
featuredDialog.addEventListener("click", (event) => {
  if (event.target === featuredDialog) closeDetails();
});
setupOrder(mockMenuItems.filter((item) => item.available !== false));
renderMenu();
showFeatured(0);
