const products = [
  { id: "morning", name: "朝霧", roast: "light", label: "浅煎り", origin: "エチオピア", notes: "白桃・紅茶", price: 1380, description: "白桃を思わせる瑞々しさ。冷めるにつれて、紅茶のような香りがゆっくりと開きます。" },
  { id: "amber", name: "琥珀", roast: "medium", label: "中煎り", origin: "グアテマラ", notes: "カカオ・蜜柑", price: 1480, description: "カカオのまろやかな甘みと、蜜柑の余韻。温度が下がると果実の風味が際立ちます。" },
  { id: "ember", name: "残り火", roast: "dark", label: "深煎り", origin: "ブラジル", notes: "黒糖・胡桃", price: 1580, description: "黒糖を思わせる厚みと胡桃の香ばしさ。ミルクを合わせても深いコクが残ります。" },
];

const byId = (id) => document.getElementById(id);
const money = (amount) => `¥${amount.toLocaleString("ja-JP")}`;
const list = byId("products");
const catalog = byId("catalog");
const detail = byId("detail");
const cartPage = byId("cart");
const cart = new Map();
let filter = "all";
let selected;
let view = catalog;
let catalogScroll = 0;
let catalogTrigger;
let cartOrigin;

function announce(message) {
  byId("notice").textContent = message;
}

function show(next, focus = next.querySelector("h1")) {
  view.hidden = true;
  next.hidden = false;
  view = next;
  window.scrollTo(0, next === catalog ? catalogScroll : 0);
  focus.focus({ preventScroll: true });
}

function renderCatalog() {
  const shown = products.filter((product) => filter === "all" || product.roast === filter);
  list.innerHTML = shown.map((product) => `
    <li><button type="button" id="product-${product.id}" class="product" data-product="${product.id}">
      <img src="assets/${product.id}.jpg" alt="">
      <span class="product-copy">
        <span class="meta">${product.label} ／ ${product.origin}</span>
        <strong>${product.name}</strong>
        <span class="notes">${product.notes}</span>
      </span>
      <span class="product-end"><span class="price">${money(product.price)}</span><span class="arrow" aria-hidden="true">↗</span></span>
    </button></li>`).join("");
  return shown.length;
}

function renderDetail(product) {
  detail.innerHTML = `
    <button type="button" class="back" data-back>← 焙煎豆一覧</button>
    <img class="detail-image" src="assets/${product.id}.jpg" alt="${product.name}のパッケージのイメージ">
    <p class="meta">${product.label} ／ ${product.origin}</p>
    <h1 id="detail-title" tabindex="-1">${product.name}</h1>
    <p class="detail-copy">${product.description}</p>
    <dl class="specs"><dt>香味</dt><dd>${product.notes}</dd><dt>内容量</dt><dd>コーヒー豆 150 g</dd></dl>
    <button type="button" id="add" class="action">カートに入れる <span class="price">${money(product.price)}</span></button>`;
}

function renderCart() {
  const entries = products.filter(({ id }) => cart.has(id));
  const subtotal = entries.reduce((total, product) => total + product.price * cart.get(product.id), 0);
  byId("count").textContent = [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
  cartPage.innerHTML = `
    <button type="button" class="back" data-back>← ${cartOrigin === detail ? "商品詳細" : "焙煎豆一覧"}</button>
    <h1 id="cart-title" tabindex="-1">カート</h1>
    ${entries.length ? `
      <ul class="receipt">${entries.map(({ id, name, price }) => `
        <li class="cart-line" data-line="${id}">
          <div><h2>${name}</h2><p class="meta">150 g ／ ${money(price)}</p></div>
          <div class="stepper">
            <button type="button" data-change="minus" aria-label="${name}の数量を減らす" ${cart.get(id) === 1 ? "disabled" : ""}>−</button>
            <output aria-label="${name}の数量">${cart.get(id)}</output>
            <button type="button" data-change="plus" aria-label="${name}の数量を増やす">＋</button>
          </div>
          <button type="button" class="remove" data-change="remove" aria-label="${name}を削除">削除</button>
        </li>`).join("")}</ul>` : '<p class="empty">カートは空です。</p>'}
    <div class="subtotal">小計 <span class="price" id="subtotal">${money(subtotal)}</span></div>
    <p class="cart-caption">デモカート · ここで操作は完了です。</p>`;
}

function openCart(origin) {
  if (origin === catalog) catalogScroll = window.scrollY;
  cartOrigin = origin;
  renderCart();
  show(cartPage);
}

function returnToCatalog() {
  show(catalog, catalogTrigger || byId("hero-title"));
}

document.querySelector(".filters").addEventListener("click", ({ target }) => {
  const button = target.closest("[data-filter]");
  if (!button || filter === button.dataset.filter) return;
  document.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
  button.setAttribute("aria-pressed", "true");
  filter = button.dataset.filter;
  catalogTrigger = button;
  announce(`${renderCatalog()}件の商品を表示しました。`);
});

list.addEventListener("click", ({ target }) => {
  const trigger = target.closest("[data-product]");
  if (!trigger) return;
  catalogScroll = window.scrollY;
  catalogTrigger = trigger;
  selected = products.find(({ id }) => id === trigger.dataset.product);
  renderDetail(selected);
  show(detail);
});

byId("bag").addEventListener("click", () => {
  if (view !== cartPage) openCart(view);
  else byId("cart-title").focus();
});

detail.addEventListener("click", ({ target }) => {
  if (target.closest("[data-back]")) returnToCatalog();
  if (!target.closest("#add")) return;
  const quantity = (cart.get(selected.id) || 0) + 1;
  cart.set(selected.id, quantity);
  openCart(detail);
  announce(`${selected.name}を追加しました。数量 ${quantity}。`);
});

cartPage.addEventListener("click", ({ target }) => {
  if (target.closest("[data-back]")) {
    if (cartOrigin === detail) show(detail, byId("add"));
    else show(catalog, byId("bag"));
    return;
  }
  const control = target.closest("[data-change]");
  if (!control) return;
  const { line } = control.closest("[data-line]").dataset;
  const { change } = control.dataset;
  const name = products.find(({ id }) => id === line).name;
  if (change === "remove") {
    cart.delete(line);
    renderCart();
    (cartPage.querySelector("[data-change=remove]") || byId("cart-title")).focus();
    announce(`${name}を削除しました。小計 ${byId("subtotal").textContent}。`);
    return;
  }
  const quantity = cart.get(line) + (change === "plus" ? 1 : -1);
  cart.set(line, quantity);
  renderCart();
  const row = cartPage.querySelector(`[data-line="${line}"]`);
  const next = row.querySelector(`[data-change="${change}"]`);
  (next.disabled ? row.querySelector("[data-change=plus]") : next).focus({ preventScroll: true });
  announce(`${name}の数量 ${quantity}。小計 ${byId("subtotal").textContent}。`);
});

renderCatalog();
