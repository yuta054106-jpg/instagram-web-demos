'use strict';

const trips = [
  { id: 'MW-21', zone: 'つむぎ区画', status: '受付中', time: '09:20', load: 2, limit: 4 },
  { id: 'MW-22', zone: 'つむぎ区画', status: '受付中', time: '10:10', load: 1, limit: 3 },
  { id: 'MW-23', zone: 'つむぎ区画', status: '受付中', time: '10:40', load: 3, limit: 3 },
  { id: 'MW-31', zone: 'こより区画', status: '運行中', time: '08:40', load: 3, limit: 4 },
  { id: 'MW-32', zone: 'こより区画', status: '受付中', time: '11:00', load: 1, limit: 3 },
  { id: 'MW-19', zone: 'つむぎ区画', status: '完了', time: '08:10', load: 2, limit: 3 },
];
const jobs = [
  { id: '票 041', zone: 'つむぎ区画', trip: null },
  { id: '票 042', zone: 'こより区画', trip: null },
  { id: '票 039', zone: 'こより区画', trip: 'MW-31' },
];
const initialAssignments = jobs.map(job => job.trip);
const get = id => document.getElementById(id);
const search = get('search');
const statusFilter = get('status');
const zoneFilter = get('zone');
const dialog = get('dispatch');
const form = get('assignment');
const confirm = get('confirm');
let activeJob = null;

function load(trip) {
  return trip.load + jobs.filter((job, index) => !initialAssignments[index] && job.trip === trip.id).length;
}

function unavailable(trip, job) {
  if (trip.status !== '受付中') return trip.status;
  if (trip.zone !== job.zone) return '区画外';
  if (load(trip) >= trip.limit) return '満載';
  return '';
}

function renderJobs(message = '') {
  get('pending').textContent = jobs.filter(job => !job.trip).length;
  get('jobs').innerHTML = jobs.map((job, index) => `
    <div class="job">
      <div><strong class="code">${job.id}</strong><span class="meta">${job.zone}${job.trip ? ' ／ ' + job.trip : ''}</span></div>
      ${job.trip
        ? '<span class="stamp">配車済み</span>'
        : `<button type="button" class="primary" data-job="${index}" aria-label="${job.id}を配車する">配車する</button>`}
    </div>`).join('');
  get('notice').textContent = message;
}

function renderTrips() {
  const term = search.value.normalize('NFKC').trim().toLowerCase();
  const visible = trips.filter(trip =>
    (trip.id.toLowerCase().includes(term) || trip.zone.includes(term)) &&
    (!statusFilter.value || statusFilter.value === trip.status) &&
    (!zoneFilter.value || zoneFilter.value === trip.zone));
  get('matches').textContent = `${visible.length} / ${trips.length} 便`;
  get('routes').innerHTML = visible.map(trip => `
    <div class="route">
      <div><strong class="code">${trip.id}</strong><span class="meta">${trip.zone} ／ ${trip.time}発</span></div>
      <div><span class="stamp">${trip.status}</span><div class="meta">積載 ${load(trip)} / ${trip.limit} 件</div></div>
    </div>`).join('') || '<p class="empty">条件に合う便がありません。</p>';
}

function clearFilters() {
  search.value = '';
  statusFilter.value = '';
  zoneFilter.value = '';
  renderTrips();
}

search.addEventListener('input', renderTrips);
statusFilter.addEventListener('change', renderTrips);
zoneFilter.addEventListener('change', renderTrips);
get('clear-search').addEventListener('click', () => {
  search.value = '';
  renderTrips();
  search.focus();
});
get('clear-filters').addEventListener('click', () => {
  clearFilters();
  search.focus();
});

get('jobs').addEventListener('click', event => {
  const button = event.target.closest('[data-job]');
  if (!button) return;
  activeJob = jobs[Number(button.dataset.job)];
  if (!activeJob || activeJob.trip) return;
  get('ticket').textContent = `${activeJob.id} ／ ${activeJob.zone}`;
  get('choices').innerHTML = trips.map(trip => {
    const reason = unavailable(trip, activeJob);
    return `<label class="choice"><input type="radio" name="trip" value="${trip.id}" ${reason ? 'disabled' : ''}>
      <span><strong>${trip.id}</strong> ／ ${reason || trip.time + '・残' + (trip.limit - load(trip)) + '件'}</span></label>`;
  }).join('');
  confirm.disabled = true;
  dialog.showModal();
  get('cancel').focus();
});

form.addEventListener('change', () => {
  confirm.disabled = !form.elements.trip.value;
});
get('cancel').addEventListener('click', () => dialog.close());

form.addEventListener('submit', event => {
  event.preventDefault();
  const trip = trips.find(item => item.id === form.elements.trip.value);
  if (!dialog.open || !activeJob || activeJob.trip || !trip || unavailable(trip, activeJob)) return;
  activeJob.trip = trip.id;
  const message = `${activeJob.id}を ${trip.id} に配車しました。`;
  dialog.close();
  renderJobs(message);
  renderTrips();
  get('queue-title').focus();
});

get('reset').addEventListener('click', () => {
  jobs.forEach((job, index) => { job.trip = initialAssignments[index]; });
  clearFilters();
  renderJobs('デモを初期状態に戻しました。');
  get('queue-title').focus();
});

renderJobs();
renderTrips();
