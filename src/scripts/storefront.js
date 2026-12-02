import { designThumbnail, escapeHtml } from "./design.js";
import {
  concepts,
  collectionLabel,
  sizes,
  getProduct,
  filterProducts,
  asset,
  money,
} from "./catalog.js";
import { createCartStore } from "./cart.js";
const $ = (selector) => document.querySelector(selector);
let storage;
try {
  storage = window.localStorage;
} catch {}
const cartStore = createCartStore(storage);
let cart = cartStore.items();
let collection = ["core", "special", "basic"].includes(
    new URLSearchParams(location.search).get("collection"),
  )
    ? new URLSearchParams(location.search).get("collection")
    : "all",
  sort = "featured",
  query = "",
  selected = null,
  chosenSize = "M",
  chosenView = "front",
  toastTimer;
const openers = new WeakMap();
function openDialog(dialog) {
  if (!dialog.open) {
    openers.set(dialog, document.activeElement);
    dialog.showModal();
  }
}
const pd = $("#productDialog"),
  cd = $("#cartDialog"),
  info = $("#infoDialog");
function sync() {
  cart = cartStore.items();
  document
    .querySelectorAll("[data-cart-count]")
    .forEach((el) => (el.textContent = cartStore.count()));
}

function render() {
  const list = filterProducts({ query, sort, collection });
  const total = list.length;
  $("#products").innerHTML = list
    .map(
      (p) =>
        `<article class="product"><div class="product-visual"><span class="tag">${collectionLabel(p)}</span><button class="image-button product-image-button" data-product="${p.id}" aria-label="${p.name} view details"><img src="${asset(p)}" alt="${p.name} ${p.graphic || "All-over"} boxer brief" loading="lazy"></button><button class="quick" data-product="${p.id}" aria-label="${p.name} choose options">+</button></div><div class="product-title"><h3><button data-product="${p.id}" class="product-name-button">${p.name}</button></h3><span class="price">${money(p.price)}</span></div><p class="product-sub">BOXER BRIEF · ${p.graphic || "All-over"}</p><div class="swatches"><span class="swatch" style="--c:${concepts[p.c].color}"></span><span style="font-size:9px;color:#777">S – XL</span></div></article>`,
    )
    .join("");
  $("#resultsCount").textContent = `${total} designs`;
  $("#noResults").hidden = total !== 0;
  document.querySelectorAll("[data-collection]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.collection === collection),
    );
  });
}
function detail(id, reset = true) {
  selected = getProduct(id);
  if (!selected) return;
  if (reset) {
    chosenSize = "M";
    chosenView = "front";
  }
  const p = selected,
    c = concepts[p.c];
  $("#productDetail").innerHTML =
    `<div class="detail"><div class="product-gallery"><button class="gallery-main detail-image" ${p.hasBack ? "data-gallery-toggle" : "disabled"} aria-label="Show ${chosenView === "front" ? "back" : "front"} view"><img id="detailPhoto" src="${asset(p, chosenView)}" alt="${p.name} — ${chosenView} view" width="1536" height="1024"></button><div class="gallery-controls" role="group" aria-label="Product view">${(p.hasBack ? ["front", "back"] : ["front"]).map((view) => `<button data-view="${view}" aria-pressed="${chosenView === view}"><img src="${asset(p, view)}" alt="" width="1536" height="1024"><span>${view === "front" ? "Front" : "Back"}</span></button>`).join("")}</div><p class="gallery-hint">${p.hasBack ? "Click the image or choose a view." : "Front view / artist collaboration concept."}</p></div><div><div class="eyebrow">${collectionLabel(p)} / ${c.motif.toUpperCase()}</div><h2>${p.name}</h2><b>${money(p.price)}</b><p>${c.description}<br>${p.collection === "special" ? "An artist collaboration concept for the SPANKY design project." : p.collection === "basic" ? "Clean color. Your everyday first layer." : "The message on the back waistband gives this design its name. Choose the words that speak to you."}</p><div class="label">GRAPHIC / ${p.graphic ? p.graphic.toUpperCase() : "ALL-OVER"}</div>${p.collection === "special" ? `<a class="text-link artist-story-link" href="artist-${["eno", "chaemin", "stacey-nah", "velfont"][p.c - 7]}.html">Explore the artist story ↗</a>` : ""}<div class="label">SIZE <button data-guide class="guide-link">Size guide ↗</button></div><div class="choices">${sizes.map((s) => `<button data-size="${s}" aria-pressed="${s === chosenSize}" class="${s === chosenSize ? "selected" : ""}">${s}</button>`).join("")}</div><button class="button green full" id="add">Add to bag <span>+</span></button><p>Design concept. Prices and sizes are illustrative.<br>Final pattern placement and production specifications may vary.</p></div></div>`;
  if (pd.open && !reset)
    document.querySelector(`[data-size="${chosenSize}"]`)?.focus();
  openDialog(pd);
}
function setProductView(view) {
  if (
    !selected ||
    !["front", "back"].includes(view) ||
    (view === "back" && !selected.hasBack)
  )
    return;
  chosenView = view;
  const photo = $("#detailPhoto");
  photo.src = asset(selected, view);
  photo.alt = `${selected.name} — ${view} view`;
  document
    .querySelector("[data-gallery-toggle]")
    .setAttribute(
      "aria-label",
      `Show ${view === "front" ? "back" : "front"} view`,
    );
  document
    .querySelectorAll("[data-view]")
    .forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset.view === view)),
    );
}

function toast(msg) {
  $("#toast").textContent = msg;
  $("#toast").classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 3500);
}
function cartView() {
  const subtotal = cartStore.subtotal();
  $("#cartContent").innerHTML =
    `<div class="eyebrow">YOUR FIRST LAYER</div><h2>Your bag <span style="color:var(--violet)">(${cartStore.count()})</span></h2>${
      cart.length
        ? cart
            .map((r, i) => {
              const p = getProduct(r.id);
              return `<div class="cart-row"><img src="${r.design ? designThumbnail(r.design) : asset(p)}" alt="${p.name}"><div><h3>${p.name}</h3><p>SIZE ${r.size} / ${money(p.price)}</p>${r.design ? `<p class="custom-cart-spec">${r.design.message ? `Back: “${escapeHtml(r.design.message)}”<br>` : ""}${r.design.pattern.toUpperCase()} · SCALE ${r.design.scale}<br>Body ${r.design.body} / Band ${r.design.band}<br>Logo ${r.design.logo} / Pattern ${r.design.accent}</p><div class="custom-cart-palette">${[r.design.body, r.design.band, r.design.logo, r.design.accent].map((color) => `<span style="background:${color}"></span>`).join("")}</div>` : ""}<div class="quantity"><button data-qty="${i}" data-delta="-1" aria-label="Decrease quantity">−</button><span>${r.qty}</span><button data-qty="${i}" data-delta="1" ${r.qty >= 10 ? "disabled" : ""} aria-label="Increase quantity">+</button></div></div><div>${money(p.price * r.qty)}<br><button class="remove" data-remove="${i}">Remove</button></div></div>`;
            })
            .join("") +
          `<div class="total"><span>Subtotal</span><b>${money(subtotal)}</b></div><p class="sample-note">Demo order only. No payment or shipping takes place.</p><button id="checkout" class="button green full">Checkout <span>↗</span></button>`
        : `<p style="padding:45px 0">Your bag is empty. Find a pattern that speaks to you.</p><button class="button full" id="continue">Continue shopping ↗</button>`
    }`;
  openDialog(cd);
}
function guide() {
  $("#infoContent").innerHTML =
    '<div class="eyebrow">FIND YOUR FIT</div><h2>Size guide</h2><table><tr><th>Size</th><th>Waist (cm)</th></tr><tr><td>S</td><td>68–76</td></tr><tr><td>M</td><td>76–84</td></tr><tr><td>L</td><td>84–92</td></tr><tr><td>XL</td><td>92–100</td></tr></table><p class="notice">Illustrative sizing for this concept. Final garment measurements will be confirmed before retail release.</p>';
  openDialog(info);
}
function checkout() {
  $("#cartContent").innerHTML =
    `<div class="eyebrow">ONE STEP CLOSER</div><h2>Checkout</h2><p class="notice">Demo checkout. Use sample details only. No payment, order transmission or shipping takes place. Delivery information is not saved.</p><form id="orderForm"><div class="checkout-grid"><label>Recipient<input name="name" required maxlength="40" placeholder="Sample customer" autocomplete="off"></label><label>Email<input name="email" type="email" required placeholder="test@example.com" autocomplete="off"></label><label>Phone<input name="phone" type="tel" required pattern="[0-9+() -]{7,20}" placeholder="555-0100" autocomplete="off"></label><label>Postal code<input name="zip" required pattern="[A-Za-z0-9 -]{3,12}" placeholder="00000" autocomplete="off"></label><label class="wide">Street address<input name="address" required maxlength="200" placeholder="Sample street address" autocomplete="off"></label><label class="wide">Address line 2<input name="detail" maxlength="100" placeholder="Apartment or suite (optional)" autocomplete="off"></label></div><div class="total"><span>Total · Free shipping (demo)</span><b>${money(cartStore.subtotal())}</b></div><label style="display:block;font-size:12px;margin-top:25px"><input type="checkbox" required> I understand this is a demo order, not a purchase.</label><button class="button green full" type="submit">Place demo order <span>↗</span></button><button type="button" id="backBag" class="load">Back to bag</button></form>`;
}

function shipping() {
  $("#infoContent").innerHTML =
    '<h2 id="infoTitle">Shipping & returns</h2><p class="notice">SPANKY is currently a design project storefront. Products and orders are for demonstration only; no purchases or shipping take place.</p><p>Shipping times, costs, hygiene-related returns, seller details and customer support will be confirmed before retail release.</p>';
  openDialog(info);
}
function resetFilters() {
  collection = "all";
  sort = "featured";
  query = "";
  $("#search").value = "";
  $("#sort").value = sort;
  render();
}
function continueShopping() {
  cd.close();
  const shop = $("#shop");
  if (shop) shop.scrollIntoView({ behavior: "smooth" });
  else location.href = "index.html#shop";
}
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.classList.contains("close")) {
    button.closest("dialog").close();
    return;
  }
  if (button.dataset.collection) {
    collection = button.dataset.collection;
    render();
    return;
  }
  if (button.dataset.product !== undefined) {
    detail(Number(button.dataset.product));
    return;
  }
  if (button.dataset.view) {
    setProductView(button.dataset.view);
    return;
  }
  if (button.hasAttribute("data-gallery-toggle")) {
    setProductView(chosenView === "front" ? "back" : "front");
    return;
  }
  if (button.dataset.size) {
    chosenSize = button.dataset.size;
    detail(selected.id, false);
    return;
  }
  if (button.hasAttribute("data-guide") || button.id === "sizeGuide") {
    guide();
    return;
  }
  if (button.id === "add") {
    if (
      cart.some(
        (row) =>
          row.id === selected.id && row.size === chosenSize && row.qty >= 10,
      )
    ) {
      toast("Maximum 10 per design and size.");
      return;
    }
    cartStore.add(selected.id, chosenSize);
    sync();
    pd.close();
    toast("Added to your bag.");
    return;
  }
  if (button.matches("[data-open-cart]")) {
    cartView();
    return;
  }
  if (button.id === "resetFilters") {
    resetFilters();
    return;
  }
  if (button.dataset.qty !== undefined) {
    const row = cart[Number(button.dataset.qty)];
    cartStore.change(
      row.id,
      row.size,
      Number(button.dataset.delta),
      row.design,
    );
    sync();
    cartView();
    return;
  }
  if (button.dataset.remove !== undefined) {
    const row = cart[Number(button.dataset.remove)];
    cartStore.remove(row.id, row.size, row.design);
    sync();
    cartView();
    return;
  }
  if (button.id === "checkout") {
    checkout();
    return;
  }
  if (button.id === "backBag") {
    cartView();
    return;
  }
  if (button.id === "continue") {
    continueShopping();
    return;
  }
  if (button.id === "shipping") shipping();
});
document.addEventListener("submit", (event) => {
  if (event.target.id !== "orderForm") return;
  event.preventDefault();
  if (!cart.length) {
    cartView();
    return;
  }
  if (!event.target.reportValidity()) return;
  const id = "SP-DEMO-" + crypto.randomUUID().slice(0, 8).toUpperCase();
  const total = cartStore.subtotal();
  $("#cartContent").innerHTML =
    `<div class="success"><div class="check">✳</div><div class="eyebrow">YOUR MOOD IS IN THE BAG</div><h2 tabindex="-1">Demo order complete!</h2><p>${id}</p><p>Order total ${money(total)}</p><p class="notice">You have completed the demo checkout.<br>No payment was taken, order transmitted, email sent or shipment arranged.</p><button class="button green" id="continue">Keep exploring ↗</button></div>`;
  cartStore.clear();
  sync();
  $(".success h2").focus();
});
$("#sort")?.addEventListener("change", (event) => {
  sort = event.target.value;
  render();
});
$("#search")?.addEventListener("input", (event) => {
  query = event.target.value;
  render();
});
window.addEventListener("storage", (event) => {
  if (event.key === "spanky-cart") {
    cartStore.reload();
    sync();
    if (cd.open) cartView();
  }
});
document.querySelectorAll("dialog").forEach((dialog) => {
  dialog.addEventListener("close", () => {
    openers.get(dialog)?.focus();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  });
});
sync();
if ($("#products")) {
  render();
}
if (new URLSearchParams(location.search).get("bag") === "1") cartView();

document.addEventListener("spanky:custom-added", (event) => {
  cartStore.replace(event.detail);
  sync();
  cartView();
});
