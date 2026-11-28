const products = [
  { name: '照明', price: 5000, cost: 3000, daily: [7, 8, 10, 9, 10, 13, 11, 8, 10, 12, 9, 14, 13, 16] },
  { name: '器', price: 4000, cost: 2200, daily: [6, 9, 10, 8, 11, 8, 10, 12, 13, 10, 14, 16, 12, 15] },
  { name: '布小物', price: 3000, cost: 1800, daily: [8, 6, 7, 10, 7, 9, 8, 9, 7, 11, 10, 9, 12, 14] }
];
const currency = new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' });
const input = document.querySelector('input');
const buttons = [...document.querySelectorAll('[data-period]')];
let days = 7;

function render() {
  const query = input.value.normalize('NFKC').trim().toLowerCase();
  const matches = products.filter(product => product.name.includes(query));
  const daily = Array.from({ length: days }, (_, index) => {
    return matches.reduce((sales, product) => sales + product.daily.at(index - days) * product.price, 0);
  });
  const total = daily.reduce((sum, value) => sum + value, 0);
  const profit = matches.reduce((sum, product) => {
    const units = product.daily.slice(-days).reduce((subtotal, count) => subtotal + count, 0);
    return sum + units * (product.price - product.cost);
  }, 0);
  const points = daily.map((value, index) => [index * 280 / (days - 1), 88 - value * 86 / 200000]);
  const coordinates = points.map(point => point.join(',')).join(' ');
  document.querySelector('#sales').textContent = currency.format(total);
  document.querySelector('#profit').textContent = currency.format(profit);
  document.querySelector('#from').textContent = '11/' + (29 - days);
  document.querySelector('#range').textContent = '日別・' + days + '日間';
  document.querySelector('#line').setAttribute('points', coordinates);
  document.querySelector('#area').setAttribute('d', 'M' + coordinates + ' L280,88 L0,88 Z');
  document.querySelector('svg').setAttribute('aria-label', '日別売上、' + daily.map(value => currency.format(value)).join('、'));
  const summary = matches.length ? '対象商品 ' + matches.length + '件' : '該当する商品がありません';
  document.querySelector('#status').textContent = summary + '・売上 ' + currency.format(total) + '・利益 ' + currency.format(profit);
  for (const button of buttons) button.setAttribute('aria-pressed', Number(button.dataset.period) === days);
}

for (const button of buttons) {
  button.addEventListener('click', () => {
    days = Number(button.dataset.period);
    render();
  });
}
input.addEventListener('input', render);
render();
