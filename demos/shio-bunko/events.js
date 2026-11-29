const labels = {12: '土', 13: '日', 19: '土'};
const dates = document.querySelector('.dates');
const links = [...dates.querySelectorAll('a')];
const status = document.querySelector('#selected-day');
const entries = [...document.querySelectorAll('[data-day]')];

function render() {
  const requestedDay = new URLSearchParams(location.search).get('day');
  const day = Object.hasOwn(labels, requestedDay) ? requestedDay : '12';

  for (const link of links) {
    if (link.getAttribute('href') === '?day=' + day) link.setAttribute('aria-current', 'date');
    else link.removeAttribute('aria-current');
  }
  for (const entry of entries) entry.hidden = entry.dataset.day !== day;

  const entry = entries.find(item => item.dataset.day === day);
  status.textContent = `12月${day}日（${labels[day]}）`;
  document.querySelector('#schedule-status').textContent =
    status.textContent + '、' + (entry.matches('.empty') ? '開催予定なし' : entry.querySelector('a').textContent);
}

dates.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (link.getAttribute('aria-current') === 'date') return;
  history.pushState(null, '', link.href);
  render();
});
window.addEventListener('popstate', render);
render();
