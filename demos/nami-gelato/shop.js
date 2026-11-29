'use strict';

const flavors = {
  milk: { name: '塩ミルク', note: '海塩とミルク', food: '乳成分', groups: ['milk'] },
  berry: { name: 'いちごミルク', note: 'いちごとミルク', food: '乳成分', groups: ['fruit', 'milk'] },
  lemon: { name: 'レモンソルベ', note: 'レモン果汁', food: '乳原料不使用', groups: ['fruit'] },
  nut: { name: 'ピスタチオ', note: 'ピスタチオとミルク', food: '乳成分・ピスタチオ', groups: ['nut', 'milk'] },
};
const price = 2480;
const box = Array(4).fill(null);
const cart = new Map();
const filters = new Set();
const find = (selector) => document.querySelector(selector);
const yen = (amount) => '¥' + amount.toLocaleString('ja-JP');
let selected = -1;

function announce(message) {
  find('#status').textContent = message;
}

function disable(selector, disabled) {
  find(selector).setAttribute('aria-disabled', String(disabled));
}

function picture(id) {
  return '<span class="scoop ' + id + '" aria-hidden="true"></span>';
}

function drawBox() {
  const filled = box.filter(Boolean).length;
  find('#count').textContent = filled + ' / 4';
  box.forEach((id, index) => {
    const button = find('[data-slot="' + index + '"]');
    const label = id ? flavors[id].name : '空き';
    button.setAttribute('aria-label', (index + 1) + '番 ' + label);
    button.setAttribute('aria-pressed', String(index === selected));
    button.innerHTML = (id ? picture(id) : '<span class="placeholder" aria-hidden="true">＋</span>') + '<span>' + label + '</span>';
  });
  let hint = filled === 4 ? '4個そろいました。枠を押すと味を替えられます。' : 'あと' + (4 - filled) + '個。下の売り場から味を選べます。';
  if (selected >= 0) hint = (selected + 1) + '番を選択中。売り場で味を' + (box[selected] ? '替えられます。' : '選べます。');
  find('#hint').textContent = hint;
  disable('#remove-slot', selected < 0 || !box[selected]);
  disable('#add-cart', filled !== 4);
}

function drawProducts() {
  const matches = Object.entries(flavors).filter(([, flavor]) => [...filters].every((group) => flavor.groups.includes(group)));
  find('#matches').textContent = matches.length + '種類';
  find('#empty').hidden = matches.length > 0;
  find('#products').innerHTML = matches.map(([id, flavor]) =>
    '<article class="product">' + picture(id) +
    '<h3>' + flavor.name + '</h3><p>' + flavor.note + '<br>' + flavor.food + '</p>' +
    '<button type="button" data-add="' + id + '" aria-label="' + flavor.name + 'を選ぶ">この味を選ぶ</button></article>'
  ).join('');
  document.querySelectorAll('[data-filter]').forEach((button) => button.setAttribute('aria-pressed', String(filters.has(button.dataset.filter))));
  disable('#reset', filters.size === 0);
}

function drawCart() {
  let quantity = 0;
  const items = [...cart.entries()];
  find('#cart-items').innerHTML = items.map(([key, row], index) => {
    quantity += row.quantity;
    const number = index + 1;
    return '<article class="cart-item" data-row="' + key + '"><h3>ギフト箱 ' + number +
      '</h3><p>' + row.flavors.map((id) => flavors[id].name).join('・') +
      '</p><p>' + yen(price) + ' × ' + row.quantity +
      '</p><div class="cart-controls">' +
      '<button type="button" data-cart="less" aria-label="ギフト箱 ' + number + 'の数量を減らす" aria-disabled="' + (row.quantity === 1) + '">−</button>' +
      '<button type="button" data-cart="more" aria-label="ギフト箱 ' + number + 'の数量を増やす">＋</button>' +
      '<button type="button" data-cart="remove" aria-label="ギフト箱 ' + number + 'をカートから削除">削除</button></div></article>';
  }).join('');
  find('#badge').textContent = quantity;
  find('#cart-count').textContent = quantity;
  find('#cart-empty').hidden = quantity > 0;
  find('#subtotal').textContent = yen(price * quantity);
}

find('#slots').innerHTML = box.map((_, index) => '<button class="slot" type="button" data-slot="' + index + '"></button>').join('');
drawBox();
drawProducts();
drawCart();

find('#slots').addEventListener('click', (event) => {
  const button = event.target.closest('[data-slot]');
  if (!button) return;
  const index = Number(button.dataset.slot);
  selected = selected === index ? -1 : index;
  drawBox();
  announce(find('#hint').textContent);
});

find('.filters').addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  const group = button.dataset.filter;
  if (filters.has(group)) filters.delete(group);
  else filters.add(group);
  drawProducts();
  announce('該当する味は' + find('#matches').textContent + 'です。');
});

function clearFilters() {
  filters.clear();
  drawProducts();
  find('[data-filter]').focus({ preventScroll: true });
  announce('絞り込みを解除しました。');
}
find('#reset').addEventListener('click', () => {
  if (filters.size) clearFilters();
});
find('#empty-reset').addEventListener('click', clearFilters);

find('#products').addEventListener('click', (event) => {
  const button = event.target.closest('[data-add]');
  if (!button) return;
  const index = selected >= 0 ? selected : box.indexOf(null);
  if (index < 0) {
    find('[data-slot="0"]').focus();
    announce('箱はいっぱいです。入れ替える枠を先に選んでください。');
    return;
  }
  const id = button.dataset.add;
  box[index] = id;
  selected = -1;
  drawBox();
  announce((index + 1) + '番に' + flavors[id].name + 'を入れました。' + find('#hint').textContent);
});

find('#remove-slot').addEventListener('click', () => {
  if (selected < 0 || !box[selected]) return;
  box[selected] = null;
  drawBox();
  find('[data-slot="' + selected + '"]').focus();
  announce((selected + 1) + '番の味を外しました。');
});

find('#add-cart').addEventListener('click', () => {
  if (box.includes(null)) {
    announce('あと' + box.filter((id) => id === null).length + '個選ぶとカートに追加できます。');
    return;
  }
  const key = box.join('-');
  const row = cart.get(key);
  if (row) row.quantity += 1;
  else cart.set(key, { flavors: [...box], quantity: 1 });
  drawCart();
  find('#cart-title').focus();
  announce('ギフト箱をカートに追加しました。小計' + find('#subtotal').textContent);
});

find('#cart-items').addEventListener('click', (event) => {
  const button = event.target.closest('[data-cart]');
  if (!button || button.getAttribute('aria-disabled') === 'true') return;
  const action = button.dataset.cart;
  const key = button.closest('[data-row]').dataset.row;
  if (action === 'remove') cart.delete(key);
  else cart.get(key).quantity += action === 'more' ? 1 : -1;
  drawCart();
  const target = find('[data-row="' + key + '"] [data-cart="' + action + '"]');
  (target || find('#cart-title')).focus({ preventScroll: Boolean(target) });
  announce('カートを更新しました。小計' + find('#subtotal').textContent);
});
