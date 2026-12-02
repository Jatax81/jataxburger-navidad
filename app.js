const combos = [
  { id: "reno", name: "Burger Reno", type: "individual", photo: "hero", meal: "1 hamburguesa a la parrilla con queso y papas fritas.", burgers: 1, drinks: 1 },
  { id: "trineo", name: "Mini Hot Dog Trineo", type: "individual", photo: "hotdog", meal: "1 mini hot dog con papas fritas.", drinks: 1 },
  { id: "duende", name: "Salchipapas Duende", type: "individual", photo: "salchi", meal: "1 porción infantil de papas fritas con salchicha en rodajas.", drinks: 1 },
  { id: "doble", name: "Doble Burger Noel", type: "individual", photo: "sliders", meal: "2 hamburguesas a la parrilla con queso y papas fritas.", burgers: 2, drinks: 1 },
  { id: "duo", name: "Dúo Navideño", type: "compartir", photo: "duo", meal: "1 hamburguesa, 1 mini hot dog y 2 porciones de papas fritas.", burgers: 1, drinks: 2 },
  { id: "fiesta", name: "Caja Fiesta", type: "compartir", photo: "fiesta", meal: "2 hamburguesas, 2 mini hot dogs, 4 porciones de papas fritas y 1 salchipapa al centro.", burgers: 2, drinks: 4 }
];

function portionLabel(count, singular, plural) {
  if (count === 0) return "";
  return `${count} ${count === 1 ? singular : plural}`;
}

function drinkLabel(drinks, juices) {
  return [
    portionLabel(drinks - juices, "cola", "colas"),
    portionLabel(juices, "jugo", "jugos")
  ].filter(Boolean).join(" + ");
}

function burgerLabel(burgers, regulars) {
  return [
    portionLabel(burgers - regulars, "hamburguesa mini", "hamburguesas mini"),
    portionLabel(regulars, "hamburguesa normal", "hamburguesas normales")
  ].filter(Boolean).join(" + ");
}

function variantKey(id, regulars, juices) {
  // Keep the previous standalone Hamburguesa Normal selections in saved carts.
  const sizeKey = id === "reno" && regulars === 1 ? "normal" : id;
  const burgerKey = regulars && sizeKey === id ? `${id}-normal-${regulars}` : sizeKey;
  return juices ? `${burgerKey}-jugo-${juices}` : burgerKey;
}

const variants = combos.flatMap(({id, name, burgers = 0, drinks}) =>
  Array.from({length: burgers + 1}, (_, regulars) =>
    Array.from({length: drinks + 1}, (_, juices) => ({
      key: variantKey(id, regulars, juices),
      name,
      details: [burgerLabel(burgers, regulars), drinkLabel(drinks, juices)].filter(Boolean).join(" · ")
    }))
  ).flat()
);
const variantsByKey = Object.fromEntries(variants.map(variant => [variant.key, variant]));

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
  for (const {key} of variants) {
    const quantity = stored?.[key];
    if (Number.isInteger(quantity) && quantity > 0 && quantity <= 99) quantities[key] = quantity;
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
        <p class="included">${combo.drinks === 1 ? "1 bebida y 1 detalle de caramelos" : `${combo.drinks} bebidas y ${combo.drinks} detalles de caramelos`}</p>
        <div class="card-options">
          ${combo.burgers ? `
            <label class="drink-choice" for="size-${combo.id}">
              ${combo.burgers === 1 ? "Tamaño de hamburguesa" : "Tamaño de las hamburguesas"}
              <select id="size-${combo.id}" aria-label="Tamaño de las hamburguesas de ${combo.name}">
                ${Array.from({length: combo.burgers + 1}, (_, regulars) =>
                  `<option value="${regulars}">${burgerLabel(combo.burgers, regulars)}</option>`
                ).join("")}
              </select>
            </label>` : ""}
          <label class="drink-choice" for="drink-${combo.id}">
            ${combo.drinks === 1 ? "Elige tu bebida" : "Elige tus bebidas"}
            <select id="drink-${combo.id}" aria-label="Bebidas de ${combo.name}">
              ${Array.from({length: combo.drinks + 1}, (_, juices) =>
                `<option value="${juices}">${drinkLabel(combo.drinks, juices)}</option>`
              ).join("")}
            </select>
          </label>
        </div>
        <button type="button" class="add" data-add="${combo.id}" aria-label="Añadir ${combo.name}">Añadir al pedido <span aria-hidden="true">+</span></button>
      </div>
    </article>`).join("");
  document.querySelector("#filter-status").textContent = `${visible.length} combos disponibles en esta categoría`;
}

function renderOrder(focusId, focusChange) {
  const selected = variants.filter(({key}) => quantities[key]);
  count.textContent = selected.reduce((total, {key}) => total + quantities[key], 0);
  items.innerHTML = selected.length ? selected.map(({key, name, details}) => `
    <div class="order-line"><div><strong>${name}</strong><p class="order-drinks">${details}</p></div><div class="stepper">
      <button type="button" data-id="${key}" data-change="-1" aria-label="Quitar una unidad de ${name} con ${details}">−</button>
      <span>${quantities[key]}</span>
      <button type="button" data-id="${key}" data-change="1" aria-label="Añadir una unidad de ${name} con ${details}">+</button>
    </div></div>`).join("") : '<p class="order-note">Tu pedido está vacío. Agrega los combos que quieras.</p>';
  checkout.hidden = selected.length === 0;
  if (selected.length) {
    const orderLines = selected.map(({key, name, details}) => `• ${quantities[key]} × ${name} (${details} por combo)`);
    checkout.href = whatsapp(["¡Hola, JataxBurger! Quisiera cotizar este pedido navideño:", ...orderLines, "", "¿Me confirman el precio, la disponibilidad y las opciones de entrega?"].join("\n"));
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

cards.addEventListener("change", event => {
  if (event.target.id !== "size-reno") return;
  const image = event.target.closest(".card").querySelector("img");
  image.src = event.target.value === "1" ? "assets/normal.webp" : "assets/hero.webp";
});

let toastTimer;
cards.addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (!button) return;
  const id = button.dataset.add;
  const regulars = Number(document.querySelector(`#size-${id}`)?.value ?? 0);
  const juices = Number(document.querySelector(`#drink-${id}`).value);
  const {key, name, details} = variantsByKey[variantKey(id, regulars, juices)];
  const quantity = changeQuantity(key, 1);
  const toast = document.querySelector("#toast");
  toast.textContent = `${name} con ${details} · ${quantity} en tu pedido`;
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
document.querySelector("#party-link").href = whatsapp("¡Hola, JataxBurger! Quisiera cotizar combos navideños para una fiesta. Fecha: __. Número de niños: __. Hamburguesas (normales o mini): __. Bebidas (cola o jugo): __. Sector: __.");
document.querySelector("#contact-link").href = whatsapp("¡Hola, JataxBurger! Quisiera información sobre los combos navideños.");

renderCards("todos");
renderOrder();
