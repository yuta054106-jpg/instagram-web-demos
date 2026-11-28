const products = {
  coat: { name: 'The Column Coat', color: 'CHARCOAL', price: 29800, image: 'coat.webp', alt: 'コンクリートの階段前でチャコールのロングコートを纏うモデル', description: 'ゆとりのある肩と、深く重なるラペル。直線のシルエットを描くウールコート。' },
  knit: { name: 'The Rib Knit', color: 'IVORY', price: 12800, image: 'knit.webp', alt: 'コンクリートの台に置かれたアイボリーのリブニット', description: '立ち上がる襟と細い畝。身体に自然に沿うモックネックのニット。' }
};
const sizes = ['S', 'M', 'L'];
const bag = new Map();
const screen = document.querySelector('#screen');
const count = document.querySelector('#bag-count');
const status = document.querySelector('#announcement');
const yen = number => '¥' + number.toLocaleString('ja-JP');
const photo = (item, className = '') => `<img class="${className}" src="assets/${item.image}" alt="${item.alt}">`;
const back = '<a class="back" href="#collection"><span aria-hidden="true">←</span> 商品一覧</a>';
let collectionScroll = 0;
let collectionProduct = '';
let currentView = '';

function collection() {
  return `<section class="intro">
      <p class="kicker" lang="en">AUTUMN / WINTER EDIT</p>
      <h1 lang="en" tabindex="-1">Quiet<br><em>Forms.</em></h1>
      <p>静けさを纏う</p>
    </section>
    <section class="edit" aria-label="商品一覧">${Object.entries(products).map(([id, item]) => `
      <article class="look">
        <a href="#product/${id}" data-product="${id}" aria-label="${item.name} の詳細 ${yen(item.price)}">
          ${photo(item)}
          <div class="caption">
            <div><strong lang="en">${item.name}</strong><span class="meta">${item.color} / ${yen(item.price)}</span></div>
            <span class="arrow" aria-hidden="true">↗</span>
          </div>
        </a>
      </article>`).join('')}</section>`;
}

function detail(id) {
  const item = products[id];
  return `<article class="subpage">${back}
    ${photo(item, 'product-image')}
    <div class="product-info">
      <h1 lang="en" tabindex="-1">${item.name}</h1>
      <p class="meta">${item.color} / ${yen(item.price)}</p>
      <p class="description">${item.description}</p>
    </div>
    <form>
      <fieldset><legend>サイズ</legend><div class="sizes">${sizes.map(size => `
        <div class="size-option">
          <input class="visually-hidden" type="radio" name="size" id="size-${size}" value="${size}" required>
          <label for="size-${size}">${size}</label>
        </div>`).join('')}</div></fieldset>
      <button class="primary" type="submit" disabled>サイズを選択</button>
    </form>
  </article>`;
}

function bagPage() {
  let subtotal = 0;
  const rows = [...bag].map(([key, { id, size, qty }]) => {
    const item = products[id];
    subtotal += item.price * qty;
    return `<li class="bag-row">${photo(item)}
      <div><h2 lang="en">${item.name}</h2><p class="meta">SIZE ${size} / ${item.color}</p>
        <p class="line-price">${yen(item.price * qty)}</p>
        <div class="quantity">
          <div class="stepper" role="group" aria-label="${item.name} サイズ ${size} の数量">
            <button type="button" data-key="${key}" data-action="decrease" aria-label="数量を減らす" ${qty === 1 ? 'disabled' : ''}>−</button>
            <span aria-label="現在の数量">${qty}</span>
            <button type="button" data-key="${key}" data-action="increase" aria-label="数量を増やす">+</button>
          </div>
          <button class="remove" type="button" data-key="${key}" data-action="remove" aria-label="${item.name} サイズ ${size} を削除">削除</button>
        </div>
      </div></li>`;
  }).join('');
  return `<section class="subpage">${back}
    <div class="bag-title"><p class="kicker" lang="en">SHOPPING BAG</p><h1 tabindex="-1">バッグ</h1></div>
    ${rows ? `<ul class="bag-list">${rows}</ul><div class="subtotal"><span>小計</span><strong>${yen(subtotal)}</strong></div>` :
      '<p class="empty">バッグに商品が入っていません。</p><a class="primary" href="#collection">商品を見る</a>'}
  </section>`;
}

function updateCount() {
  count.textContent = [...bag.values()].reduce((sum, row) => sum + row.qty, 0);
}

function render() {
  const route = location.hash.slice(1);
  const id = route.startsWith('product/') ? route.slice(8) : '';
  const view = route === 'bag' ? 'bag' : Object.hasOwn(products, id) ? 'product' : 'collection';
  const returning = view === 'collection' && currentView !== '';
  screen.innerHTML = view === 'bag' ? bagPage() : view === 'product' ? detail(id) : collection();
  const title = screen.querySelector('h1');
  document.title = view === 'collection' ? 'ORVE — 静けさを纏う' : `${title.textContent} — ORVE`;
  window.scrollTo(0, returning ? collectionScroll : 0);
  if (currentView) {
    const previous = returning && screen.querySelector(`[data-product="${collectionProduct}"]`);
    (previous || title).focus({ preventScroll: true });
  }
  currentView = view;
}

screen.addEventListener('click', event => {
  const product = event.target.closest('[data-product]');
  if (product) collectionProduct = product.dataset.product;

  const action = event.target.closest('[data-action]');
  if (!action) return;
  const { key, action: operation } = action.dataset;
  const row = bag.get(key);
  if (!row) return;
  if (operation === 'remove') bag.delete(key);
  else if (operation === 'increase') row.qty++;
  else if (row.qty > 1) row.qty--;
  updateCount();
  screen.innerHTML = bagPage();
  const next = screen.querySelector(`[data-key="${key}"][data-action="${operation}"]:not(:disabled)`);
  const fallback = screen.querySelector(`[data-key="${key}"][data-action="increase"], .bag-row button:not(:disabled), .empty + a`);
  (next || fallback)?.focus({ preventScroll: true });
  const subtotal = screen.querySelector('.subtotal strong')?.textContent || yen(0);
  status.textContent = operation === 'remove'
    ? `商品を削除しました。小計 ${subtotal}`
    : `数量 ${row.qty}。小計 ${subtotal}`;
});

screen.addEventListener('change', event => {
  if (event.target.name !== 'size') return;
  const submit = event.target.form.querySelector('button');
  submit.disabled = false;
  submit.textContent = 'バッグに入れる';
});

screen.addEventListener('submit', event => {
  event.preventDefault();
  const id = location.hash.slice(9);
  const size = new FormData(event.target).get('size');
  if (!Object.hasOwn(products, id) || !sizes.includes(size)) return;
  const key = `${id}-${size}`;
  const row = bag.get(key) || { id, size, qty: 0 };
  row.qty++;
  bag.set(key, row);
  updateCount();
  location.hash = 'bag';
  status.textContent = `${products[id].name} サイズ ${size} をバッグに入れました。`;
});

history.scrollRestoration = 'manual';
window.addEventListener('hashchange', () => {
  if (currentView === 'collection') collectionScroll = window.scrollY;
  render();
});
render();
