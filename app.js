const combos = [
  { id: "reno", name: "Mini Burger Reno", type: "individual", photo: "hero", meal: "1 mini hamburguesa a la parrilla con queso y papas fritas.", drinks: 1 },
  { id: "trineo", name: "Mini Hot Dog Trineo", type: "individual", photo: "hotdog", meal: "1 mini hot dog con papas fritas.", drinks: 1 },
  { id: "duende", name: "Salchipapas Duende", type: "individual", photo: "salchi", meal: "1 porción infantil de papas fritas con salchicha en rodajas.", drinks: 1 },
  { id: "doble", name: "Doble Mini Noel", type: "individual", photo: "sliders", meal: "2 mini hamburguesas a la parrilla con queso y papas fritas.", drinks: 1 },
  { id: "duo", name: "Dúo Navideño", type: "compartir", photo: "duo", meal: "1 mini hamburguesa, 1 mini hot dog y 2 porciones de papas fritas.", drinks: 2 },
  { id: "fiesta", name: "Caja Fiesta", type: "compartir", photo: "fiesta", meal: "2 mini hamburguesas, 2 mini hot dogs, 4 porciones de papas fritas y 1 salchipapa al centro.", drinks: 4 }
];

const phone = "593958700543";
const storageKey = "jataxburger-navidad-pedido-v1";
const cards = document.querySelector("#cards");
const order = document.querySelector("#order");
const items = document.querySelector("#order-items");
const checkout = document.querySelector("#checkout");
const count = document.querySelector("#count");
let quantities = {};

try {
  const stored = JSON.parse(localStorage.getItem(storageKey));
  for (const {id} of combos) {
    const quantity = stored?.[id];
    if (Number.isInteger(quantity) && quantity > 0 && quantity <= 99) quantities[id] = quantity;
  }
} catch {}

function whatsapp(message) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function renderCards(filter) {
  const visible = combos.filter(combo => filter === "todos" || combo.type === filter);
  cards.innerHTML = visible.map(combo => `
    <article class="card">
      <img src="assets/${combo.photo}.webp" alt="" loading="lazy" width="640" height="420">
      <div class="card-body">
        <h3>${combo.name}</h3>
        <p>${combo.meal}</p>
        <p class="included">${combo.drinks === 1 ? "1 cola y 1 detalle de caramelos" : `${combo.drinks} colas y ${combo.drinks} detalles de caramelos`}</p>
        <button type="button" class="add" data-add="${combo.id}" aria-label="Añadir ${combo.name}">Añadir al pedido <span aria-hidden="true">+</span></button>
      </div>
    </article>`).join("");
  document.querySelector("#filter-status").textContent = `${visible.length} combos disponibles en esta categoría`;
}

function renderOrder(focusId, focusChange) {
  const selected = combos.filter(({id}) => quantities[id]);
  count.textContent = selected.reduce((total, {id}) => total + quantities[id], 0);
  items.innerHTML = selected.length ? selected.map(({id, name}) => `
    <div class="order-line"><strong>${name}</strong><div class="stepper">
      <button type="button" data-id="${id}" data-change="-1" aria-label="Quitar una unidad de ${name}">−</button>
      <span>${quantities[id]}</span>
      <button type="button" data-id="${id}" data-change="1" aria-label="Añadir una unidad de ${name}">+</button>
    </div></div>`).join("") : '<p class="order-note">Tu pedido está vacío. Agrega los combos que quieras.</p>';
  checkout.hidden = selected.length === 0;
  if (selected.length) {
    const details = selected.map(({id, name}) => `• ${quantities[id]} × ${name}`);
    checkout.href = whatsapp(["¡Hola, JataxBurger! Quisiera cotizar este pedido navideño:", ...details, "", "¿Me confirman el precio, la disponibilidad y las opciones de entrega?"].join("\n"));
  } else {
    checkout.removeAttribute("href");
  }
  if (focusId) {
    const control = items.querySelector(`[data-id="${focusId}"][data-change="${focusChange}"]`);
    (control ?? items.querySelector("button") ?? document.querySelector("#continue")).focus();
  }
}

function changeQuantity(id, amount, keepFocus = false) {
  const quantity = Math.min((quantities[id] ?? 0) + amount, 99);
  if (quantity > 0) quantities[id] = quantity;
  else delete quantities[id];
  try { localStorage.setItem(storageKey, JSON.stringify(quantities)); } catch {}
  renderOrder(keepFocus ? id : undefined, amount);
  return quantity;
}

document.querySelector(".filters").addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  for (const filter of document.querySelectorAll("[data-filter]")) {
    filter.setAttribute("aria-pressed", String(filter === button));
  }
  renderCards(button.dataset.filter);
});

let toastTimer;
cards.addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (!button) return;
  const {id, name} = combos.find(combo => combo.id === button.dataset.add);
  const quantity = changeQuantity(id, 1);
  const toast = document.querySelector("#toast");
  toast.textContent = `${name} · ${quantity} en tu pedido`;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
});

items.addEventListener("click", event => {
  const button = event.target.closest("[data-change]");
  if (button) changeQuantity(button.dataset.id, Number(button.dataset.change), true);
});

document.querySelector("[data-open]").addEventListener("click", () => order.showModal());
document.querySelector("#continue").addEventListener("click", () => order.close());
order.addEventListener("click", event => { if (event.target === order) order.close(); });
document.querySelector("#party-link").href = whatsapp("¡Hola, JataxBurger! Quisiera cotizar combos navideños para una fiesta. Fecha: __. Número de niños: __. Sector: __.");
document.querySelector("#contact-link").href = whatsapp("¡Hola, JataxBurger! Quisiera información sobre los combos navideños.");

renderCards("todos");
renderOrder();
