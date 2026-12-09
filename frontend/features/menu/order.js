// Pretend ordering for the sample menu. Anyone can build an order (it's kept in
// this browser); placing it needs an account — a real one through the café
// server, or a demo account on the static site. Nothing is ever charged.
import { api } from "../../shared/api.js";
import { siteUrl } from "../../shared/paths.js";

const STORAGE_KEY = "toon-order";

let itemsById = new Map();
let lines = loadLines();
let toastTimer;

const fab = document.querySelector("[data-order-open]");
const countBadge = document.querySelector("[data-order-count]");
const toast = document.querySelector("[data-order-toast]");
const dialog = document.querySelector("[data-order-dialog]");
const list = dialog.querySelector("[data-order-list]");
const emptyNote = dialog.querySelector("[data-order-empty]");
const totalRow = dialog.querySelector("[data-order-total-row]");
const totalValue = dialog.querySelector("[data-order-total]");
const gate = dialog.querySelector("[data-order-gate]");
const placeButton = dialog.querySelector("[data-order-place]");
const body = dialog.querySelector("[data-order-body]");
const done = dialog.querySelector("[data-order-done]");

function loadLines() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(stored) ? stored.filter((line) => typeof line.id === "string" && line.qty > 0) : [];
  } catch {
    return [];
  }
}

function saveLines() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // The order still works for this visit.
  }
}

const money = (value) => `$${value.toFixed(2)}`;
const itemCount = () => lines.reduce((sum, line) => sum + line.qty, 0);

function updateBadge({ bump = false } = {}) {
  const count = itemCount();
  countBadge.textContent = String(count);
  fab.setAttribute("aria-label", `Open my order, ${count} ${count === 1 ? "item" : "items"}`);
  if (bump) {
    fab.classList.remove("is-bumped");
    void fab.offsetWidth;
    fab.classList.add("is-bumped");
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function makeButton(className, label, text) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.setAttribute("aria-label", label);
  button.textContent = text;
  return button;
}

function renderOrder() {
  const rows = lines
    .map((line) => ({ line, item: itemsById.get(line.id) }))
    .filter(({ item }) => item);

  list.replaceChildren(...rows.map(({ line, item }) => {
    const row = document.createElement("li");
    row.className = "mn-order-line";

    const emoji = document.createElement("span");
    emoji.className = "mn-order-emoji";
    emoji.setAttribute("aria-hidden", "true");
    emoji.textContent = item.illustration || "☕";

    const name = document.createElement("span");
    name.className = "mn-order-name";
    name.textContent = item.name;
    const each = document.createElement("small");
    each.textContent = typeof item.price === "number" ? `${money(item.price)} each` : "Price not listed";
    name.append(each);

    const qty = document.createElement("span");
    qty.className = "mn-order-qty";
    const minus = makeButton("mn-qty-btn", `One less ${item.name}`, "−");
    minus.dataset.qtyChange = "-1";
    const amount = document.createElement("output");
    amount.textContent = String(line.qty);
    amount.setAttribute("aria-label", `${line.qty} ${item.name}`);
    const plus = makeButton("mn-qty-btn", `One more ${item.name}`, "+");
    plus.dataset.qtyChange = "1";
    qty.append(minus, amount, plus);

    const remove = makeButton("mn-order-remove", `Remove ${item.name}`, "×");
    remove.dataset.remove = "";

    row.dataset.lineId = line.id;
    row.append(emoji, name, qty, remove);
    return row;
  }));

  const total = rows.reduce((sum, { line, item }) => sum + (typeof item.price === "number" ? item.price * line.qty : 0), 0);
  totalValue.textContent = money(total);
  emptyNote.hidden = rows.length > 0;
  totalRow.hidden = rows.length === 0;
  placeButton.hidden = rows.length === 0;
  updateBadge();
}

export function addToOrder(id) {
  const item = itemsById.get(id);
  if (!item) return;
  const line = lines.find((entry) => entry.id === id);
  if (line) line.qty = Math.min(line.qty + 1, 20);
  else lines.push({ id, qty: 1 });
  saveLines();
  renderOrder();
  updateBadge({ bump: true });
  showToast(`${item.illustration || "☕"} Added ${item.name} to your order`);
}

function openOrder() {
  body.hidden = false;
  done.hidden = true;
  gate.hidden = true;
  renderOrder();
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

function closeOrder() {
  if (typeof dialog.close === "function" && dialog.open) dialog.close();
  else dialog.removeAttribute("open");
}

async function placeOrder() {
  placeButton.disabled = true;
  let user = null;
  try {
    ({ user } = await api("auth/me"));
  } catch {
    user = null;
  }
  placeButton.disabled = false;

  if (!user) {
    // Guests can browse and build an order; placing it needs an account.
    const next = encodeURIComponent(`${window.location.pathname}#order`);
    gate.querySelector("[data-order-login]").href = `${siteUrl("frontend/auth/login.html")}?next=${next}`;
    gate.querySelector("[data-order-register]").href = `${siteUrl("frontend/auth/register.html")}?next=${next}`;
    gate.hidden = false;
    gate.querySelector("[data-order-login]").focus();
    return;
  }

  const number = `TC-${String(Math.floor(1000 + Math.random() * 9000))}`;
  dialog.querySelector("[data-order-number]").textContent = number;
  dialog.querySelector("[data-order-done-text]").textContent =
    `Thanks, ${user.displayName}! Your pretend treats will be ready in about 15 make-believe minutes. Nothing was charged.`;
  lines = [];
  saveLines();
  updateBadge();
  body.hidden = true;
  done.hidden = false;
}

export function setupOrder(menuItems) {
  itemsById = new Map(menuItems.map((item) => [item.id, item]));
  lines = lines.filter((line) => itemsById.has(line.id));
  updateBadge();

  fab.addEventListener("click", openOrder);
  dialog.querySelectorAll("[data-order-close]").forEach((button) => button.addEventListener("click", closeOrder));
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeOrder();
  });
  placeButton.addEventListener("click", placeOrder);

  list.addEventListener("click", (event) => {
    const row = event.target.closest("[data-line-id]");
    if (!row) return;
    const line = lines.find((entry) => entry.id === row.dataset.lineId);
    if (!line) return;
    if (event.target.closest("[data-remove]")) line.qty = 0;
    const change = event.target.closest("[data-qty-change]");
    if (change) line.qty = Math.min(20, line.qty + Number(change.dataset.qtyChange));
    lines = lines.filter((entry) => entry.qty > 0);
    saveLines();
    renderOrder();
  });

  // Coming back from logging in reopens the order.
  if (window.location.hash === "#order") openOrder();
}
