'use strict';

const light = {
  warm: { name: '電球色', kelvin: '2700K', swatch: '#ffad60' },
  soft: { name: '温白色', kelvin: '3500K', swatch: '#ffdb9b' },
  day: { name: '昼白色', kelvin: '5000K', swatch: '#d7e7fa' },
};
const products = [
  { id: 'wall', code: '01', name: '層 SO', use: '壁付け', price: 18400,
    copy: '黒染めの鋼から、壁の凹凸に沿って光が落ちる。廊下や玄関の壁面に。',
    colors: ['warm', 'soft', 'day'] },
  { id: 'pendant', code: '02', name: '芯 SHIN', use: '吊り下げ', price: 24200,
    copy: '細い筒から真下へ光を集める。カウンターや食卓の手元に。',
    colors: ['warm', 'soft'] },
  { id: 'table', code: '03', name: '塊 KAI', use: '卓上', price: 12600,
    copy: '石のような塊に細いスリットを刻んだ灯り。棚やベッド脇に。',
    colors: ['warm', 'day'] },
];
const get = id => document.getElementById(id);
const yen = new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' });
const imagePath = product => './assets/' + product.id + '.webp';
const cart = new Map();
const selections = new Map();
let filter = 'all';
let current;
let color;
let view = 'catalog';
let cartReturn = 'catalog';
let catalogScroll = 0;
let detailScroll = 0;
let messageTimer;

function dot(key) {
  return key === 'all' ? '' : '<span class="dot" aria-hidden="true" style="--swatch:' + light[key].swatch + '"></span>';
}

get('filters').innerHTML = ['all', ...Object.keys(light)].map(key =>
  '<button type="button" data-filter="' + key + '">' + dot(key) +
  (key === 'all' ? 'すべて' : light[key].name) + '</button>'
).join('');

function renderCatalog() {
  const visible = products.filter(product => filter === 'all' || product.colors.includes(filter));
  get('results').textContent = visible.length + ' 点';
  get('filters').querySelectorAll('button').forEach(button =>
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
  get('products').innerHTML = visible.map(product => `
    <li><button type="button" class="product" data-product="${product.id}">
      <img src="${imagePath(product)}" alt="" width="75" height="72">
      <span><span class="meta">${product.code} / ${product.use}</span>
      <span class="product-name">${product.name}</span><span class="price">${yen.format(product.price)}</span></span>
      <span class="arrow" aria-hidden="true">→</span>
    </button></li>`).join('');
}

function show(next, focus, scroll = 0) {
  clearTimeout(messageTimer);
  get('feedback').textContent = '';
  for (const id of ['catalog', 'detail', 'cart']) get(id).hidden = id !== next;
  view = next;
  window.scrollTo(0, scroll);
  focus?.focus({ preventScroll: true });
}

function showDetail(product) {
  catalogScroll = window.scrollY;
  current = product;
  color = filter === 'all' ? selections.get(product.id) || product.colors[0] : filter;
  get('detail-index').textContent = product.code + ' / ' + product.use;
  get('detail-title').textContent = product.name;
  get('detail-price').textContent = yen.format(product.price);
  get('detail-copy').textContent = product.copy;
  get('detail-image').src = imagePath(product);
  get('detail-image').alt = product.use + '照明「' + product.name + '」の点灯イメージ';
  get('colors').innerHTML = product.colors.map(key => `
    <input type="radio" id="color-${key}" name="light" value="${key}" ${key === color ? 'checked' : ''}>
    <label class="option" for="color-${key}">${dot(key)}${light[key].name}</label>`).join('');
  updateLight();
  show('detail', get('detail-title'));
}

function updateLight() {
  const label = light[color].name + ' · ' + light[color].kelvin;
  get('preview').dataset.color = color;
  get('preview-label').textContent = label;
  get('spec').textContent = '選択中　' + label;
}

function updateCount() {
  get('count').textContent = [...cart.values()].reduce((sum, item) => sum + item.quantity, 0);
}

function renderCart() {
  get('items').innerHTML = [...cart.entries()].map(([key, { product, variant, quantity }]) => {
    const specification = light[variant].name + ' ' + light[variant].kelvin;
    const label = product.name + ' ' + specification;
    return `<li class="line-item" data-line="${key}">
      <div class="item-top"><strong>${product.name}</strong><span class="price">${yen.format(product.price * quantity)}</span></div>
      <span class="meta">${specification} / 単価 ${yen.format(product.price)}</span>
      <div class="item-controls">
        <button type="button" data-action="minus" aria-label="${label}の数量を減らす" ${quantity === 1 ? 'disabled' : ''}>−</button>
        <output aria-label="${label}の数量">${quantity}</output>
        <button type="button" data-action="plus" aria-label="${label}の数量を増やす">＋</button>
        <button type="button" data-action="remove" aria-label="${label}を削除">削除</button>
      </div>
    </li>`;
  }).join('');
  get('empty').hidden = cart.size > 0;
  const subtotal = [...cart.values()].reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
  get('subtotal').textContent = yen.format(subtotal);
  updateCount();
}

function feedback(message) {
  clearTimeout(messageTimer);
  get('feedback').textContent = message;
  messageTimer = setTimeout(() => { get('feedback').textContent = ''; }, 2300);
}

get('filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  renderCatalog();
});
get('products').addEventListener('click', event => {
  const button = event.target.closest('[data-product]');
  if (button) showDetail(products.find(product => product.id === button.dataset.product));
});
get('colors').addEventListener('change', event => {
  color = event.target.value;
  selections.set(current.id, color);
  updateLight();
});
get('add').addEventListener('click', () => {
  const key = current.id + '-' + color;
  const item = cart.get(key) || { product: current, variant: color, quantity: 0 };
  item.quantity += 1;
  cart.set(key, item);
  updateCount();
  feedback(current.name + '・' + light[color].name + 'を追加しました');
});
get('home').addEventListener('click', () => show('catalog', get('catalog').querySelector('h1')));
get('back-catalog').addEventListener('click', () =>
  show('catalog', get('products').querySelector('[data-product="' + current.id + '"]'), catalogScroll));
get('open-cart').addEventListener('click', () => {
  if (view === 'cart') return;
  cartReturn = view;
  if (view === 'catalog') catalogScroll = window.scrollY;
  if (view === 'detail') detailScroll = window.scrollY;
  renderCart();
  show('cart', get('cart-title'));
});
get('back-shop').addEventListener('click', () => {
  const scroll = cartReturn === 'detail' ? detailScroll : catalogScroll;
  show(cartReturn, get('open-cart'), scroll);
});
get('items').addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const row = button.closest('[data-line]');
  const key = row.dataset.line;
  const item = cart.get(key);
  const action = button.dataset.action;
  const adjacent = row.nextElementSibling || row.previousElementSibling;
  if (action === 'remove') cart.delete(key);
  if (action === 'plus') item.quantity += 1;
  if (action === 'minus') item.quantity -= 1;
  renderCart();
  const nextRow = get('items').querySelector('[data-line="' + (action === 'remove' ? adjacent?.dataset.line : key) + '"]');
  const nextControl = nextRow?.querySelector('[data-action="' + action + '"]:not(:disabled)');
  (nextControl || nextRow?.querySelector('[data-action="plus"]') || get('back-shop')).focus();
  feedback(action === 'remove' ? 'カートから削除しました' : '数量を更新しました');
});
renderCatalog();
