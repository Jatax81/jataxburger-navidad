const combos = [
  { id: "reno", name: "Burger Reno", type: "individual", photo: "hero", meal: "1 hamburguesa a la parrilla con queso y papas fritas.", burgers: 1, drinks: 1, price: 5 },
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

const variants = combos.flatMap(({id, name, burgers = 0, drinks, price}) =>
  Array.from({length: burgers + 1}, (_, regulars) =>
    Array.from({length: drinks + 1}, (_, juices) => ({
      key: variantKey(id, regulars, juices),
      name,
      price,
      details: [burgerLabel(burgers, regulars), drinkLabel(drinks, juices)].filter(Boolean).join(" · ")
    }))
  ).flat()
);
const variantsByKey = Object.fromEntries(variants.map(variant => [variant.key, variant]));

const dollars = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD", maximumFractionDigits: 0});

const phone = "593958700543";
const storageKey = "jataxburger-navidad-pedido-v1";
const cards = document.querySelector("#cards");
const order = document.querySelector("#order");
const items = document.querySelector("#order-items");
const checkout = document.querySelector("#checkout");
const count = document.querySelector("#count");
const orderSubtotal = document.querySelector("#order-subtotal");
const orderNote = document.querySelector("#order-note");
let quantities = {};
let preferredBurgerSize = "mini";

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
  const visible = filter === "hamburguesas"
    ? combos.filter(combo => combo.burgers)
    : combos.filter(combo => filter === "todos" || combo.type === filter);
  cards.innerHTML = visible.map(combo => `
    <article class="card" id="combo-${combo.id}">
      <img src="assets/${combo.id === "reno" && preferredBurgerSize === "normal" ? "normal" : combo.photo}.webp" alt="" loading="lazy" width="640" height="420">
      <div class="card-body">
        <div class="card-title"><h3 tabindex="-1">${combo.name}</h3><span class="combo-price">${combo.price ? dollars.format(combo.price) : "Por cotizar"}</span></div>
        <p>${combo.meal}</p>
        <p class="included">${combo.drinks === 1 ? "1 bebida y 1 detalle de caramelos" : `${combo.drinks} bebidas y ${combo.drinks} detalles de caramelos`}</p>
        <div class="card-options">
          ${combo.burgers ? `
            <label class="drink-choice" for="size-${combo.id}">
              ${combo.burgers === 1 ? "Tamaño de hamburguesa" : "Tamaño de las hamburguesas"}
              <select id="size-${combo.id}" aria-label="Tamaño de las hamburguesas de ${combo.name}">
                ${Array.from({length: combo.burgers + 1}, (_, regulars) =>
                  `<option value="${regulars}" ${regulars === (preferredBurgerSize === "normal" ? combo.burgers : 0) ? "selected" : ""}>${burgerLabel(combo.burgers, regulars)}</option>`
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
  items.innerHTML = selected.length ? selected.map(({key, name, details, price}) => `
    <div class="order-line"><div><strong>${name}</strong><p class="order-drinks">${details} · ${price ? dollars.format(price) + " por combo" : "Por cotizar"}</p></div><div class="stepper">
      <button type="button" data-id="${key}" data-change="-1" aria-label="Quitar una unidad de ${name} con ${details}">−</button>
      <span>${quantities[key]}</span>
      <button type="button" data-id="${key}" data-change="1" aria-label="Añadir una unidad de ${name} con ${details}">+</button>
    </div></div>`).join("") : '<p class="order-note">Tu pedido está vacío. Agrega los combos que quieras.</p>';
  const subtotal = selected.reduce((total, {key, price}) => total + quantities[key] * (price ?? 0), 0);
  const includesQuote = selected.some(({price}) => price == null);
  orderSubtotal.hidden = subtotal === 0;
  orderSubtotal.textContent = `Subtotal de combos con precio: ${dollars.format(subtotal)}`;
  orderNote.textContent = includesQuote
    ? "Confirma el precio de los combos por cotizar y las opciones de entrega por WhatsApp."
    : "Confirma la disponibilidad y las opciones de entrega por WhatsApp.";
  checkout.hidden = selected.length === 0;
  if (selected.length) {
    const orderLines = selected.map(({key, name, details, price}) =>
      `• ${quantities[key]} × ${name} (${details} por combo) — ${price ? dollars.format(quantities[key] * price) : "por cotizar"}`
    );
    if (subtotal) orderLines.push(`Subtotal de combos con precio: ${dollars.format(subtotal)}`);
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

const filters = document.querySelector(".filters");

function showCategory(category) {
  for (const filter of filters.querySelectorAll("[data-filter]")) {
    filter.setAttribute("aria-pressed", String(filter.dataset.filter === category));
  }
  renderCards(category);
}

filters.addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (button) showCategory(button.dataset.filter);
});

document.querySelector("#tamanos").addEventListener("click", event => {
  const option = event.target.closest("[data-size-choice]");
  if (!option) return;
  event.preventDefault();
  preferredBurgerSize = option.dataset.sizeChoice;
  showCategory("hamburguesas");
  document.querySelector("#menu-title").focus({preventScroll: true});
  document.querySelector("#combos").scrollIntoView();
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
const schoolCombo = combos.find(({id}) => id === "reno");
document.querySelector("#school-link").href = whatsapp([
  `¡Hola, JataxBurger! Quisiera un pedido escolar del combo ${schoolCombo.name} a ${dollars.format(schoolCombo.price)} por unidad.`,
  "Escuela o colegio: __",
  "Fecha del evento: __",
  "Cantidad de combos: __",
  "Hamburguesas normales o mini: __",
  "Cola o jugo: __",
  "Sector de entrega: __"
].join("\n"));
document.querySelector("#party-link").href = whatsapp("¡Hola, JataxBurger! Quisiera cotizar combos navideños para una fiesta. Fecha: __. Número de niños: __. Hamburguesas (normales o mini): __. Bebidas (cola o jugo): __. Sector: __.");
document.querySelector("#contact-link").href = whatsapp("¡Hola, JataxBurger! Quisiera información sobre los combos navideños.");

const showcase = document.querySelector("#destacados");
const slide = document.querySelector("#combo-slide");
const play = document.querySelector("#combo-play");
const announcement = document.querySelector("#combo-announcement");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let slideIndex = 0;
let rotating = !reducedMotion.matches;
let showcaseVisible = false;
let hoveringSlide = false;
let timer;

function renderSlide() {
  const {id, name, photo, meal, price} = combos[slideIndex];
  slide.setAttribute("aria-label", `${slideIndex + 1} de ${combos.length}`);
  slide.innerHTML = `
    <img src="assets/${photo}.webp" alt="" width="640" height="420">
    <div class="slide-copy">
      <h3>${name}</h3>
      <p>${meal}</p>
      <p class="slide-price">${price ? dollars.format(price) : "Por cotizar"}</p>
      <a class="primary" href="#combo-${id}" data-view-combo="${id}">Elegir este combo</a>
    </div>`;
}

function scheduleSlide() {
  clearTimeout(timer);
  play.textContent = rotating ? "Pausar" : "Reproducir";
  play.setAttribute("aria-label", rotating ? "Pausar carrusel" : "Reproducir carrusel");
  if (!rotating || !showcaseVisible || hoveringSlide || document.hidden) return;
  timer = setTimeout(() => moveSlide(1), 5000);
}

function moveSlide(step) {
  slideIndex = (slideIndex + step + combos.length) % combos.length;
  renderSlide();
  scheduleSlide();
}

showcase.addEventListener("click", event => {
  const step = event.target.closest("[data-combo-step]");
  if (step) {
    rotating = false;
    moveSlide(Number(step.dataset.comboStep));
    announcement.textContent = `${combos[slideIndex].name}, combo ${slideIndex + 1} de ${combos.length}`;
  }
});

document.querySelector("main").addEventListener("click", event => {
  const link = event.target.closest("[data-view-combo]");
  if (!link) return;
  event.preventDefault();
  const id = link.dataset.viewCombo;
  if (!document.querySelector(`#combo-${id}`)) showCategory("todos");
  const card = document.querySelector(`#combo-${id}`);
  card.querySelector("h3").focus({preventScroll: true});
  card.scrollIntoView({block: "start"});
});

play.addEventListener("click", () => {
  rotating = !rotating;
  scheduleSlide();
});

slide.addEventListener("focusin", () => {
  rotating = false;
  scheduleSlide();
});

slide.addEventListener("mouseenter", () => {
  hoveringSlide = true;
  scheduleSlide();
});

slide.addEventListener("mouseleave", () => {
  hoveringSlide = false;
  scheduleSlide();
});

reducedMotion.addEventListener("change", event => {
  if (event.matches) rotating = false;
  scheduleSlide();
});

document.addEventListener("visibilitychange", scheduleSlide);

new IntersectionObserver(([entry]) => {
  showcaseVisible = entry.isIntersecting;
  scheduleSlide();
}, {threshold: 0.25}).observe(showcase);

renderSlide();
scheduleSlide();
renderCards("todos");
renderOrder();
