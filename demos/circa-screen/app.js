'use strict';

const get = (id) => document.getElementById(id);
const seatNames = Array.from({ length: 20 }, (_, index) =>
  'ABCD'[Math.floor(index / 5)] + (index % 5 + 1)
);
const shows = [
  { time: '11:20', taken: ['A2', 'A3', 'B3', 'C4', 'D1'] },
  { time: '14:10', taken: seatNames },
  { time: '18:40', taken: ['A1', 'A5', 'B1', 'B2', 'B4', 'C3', 'D2', 'D5'] },
];

const schedule = get('schedule');
const booking = get('booking');
const heading = get('step-title');
const next = get('next');
const back = get('back');
let activeShow;
let selectedSeat;
let stage;
const seatButtons = new Map();
const showButtons = new Map();

for (const show of shows) {
  const available = seatNames.length - show.taken.length;
  const button = document.createElement('button');
  button.className = 'show';
  button.type = 'button';
  button.disabled = available === 0;
  button.innerHTML = `<time>${show.time}</time><span class="availability">${available ? '空席 ' + available + '席' : '満席'}</span><span aria-hidden="true">${available ? '↗' : '×'}</span>`;
  button.addEventListener('click', () => {
    activeShow = show;
    selectedSeat = null;
    setStage('seat');
  });
  get('shows').append(button);
  showButtons.set(show, button);
}

for (const seat of seatNames) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'seat';
  button.addEventListener('click', () => {
    selectedSeat = selectedSeat === seat ? null : seat;
    refreshSeats();
  });
  seatButtons.set(seat, button);
  get('seats').append(button);
}

function refreshSeats() {
  for (const [seat, button] of seatButtons) {
    const taken = activeShow.taken.includes(seat);
    const chosen = selectedSeat === seat;
    button.disabled = taken;
    button.textContent = seat + (taken ? '×' : chosen ? '✓' : '');
    button.setAttribute('aria-label', seat + (taken ? ' 予約済み' : chosen ? ' 選択中' : ' 空席'));
    button.setAttribute('aria-pressed', String(chosen));
  }
  get('selection').textContent = selectedSeat ? selectedSeat + ' を選択中' : '座席を1つ選択してください';
  next.disabled = !selectedSeat;
}

function showSchedule() {
  booking.hidden = true;
  schedule.hidden = false;
  showButtons.get(activeShow).focus();
}

function setStage(value) {
  stage = value;
  const isSeat = stage === 'seat';
  const isDone = stage === 'done';
  const session = '12/12（土） ' + activeShow.time + ' ／ スクリーン 1';
  schedule.hidden = true;
  booking.hidden = false;
  back.hidden = isDone;
  back.textContent = isSeat ? '← 上映回を変更' : '← 座席を変更';
  get('step').textContent = isSeat ? '01 / SEATS' : isDone ? '03 / COMPLETE' : '02 / REVIEW';
  heading.textContent = isSeat ? '座席を選ぶ' : isDone ? '模擬予約が完了しました' : '予約内容を確認';
  get('session').hidden = !isSeat;
  get('session').textContent = session;
  get('seat-panel').hidden = !isSeat;
  get('summary').hidden = isSeat;
  get('demo-note').hidden = isSeat;
  get('ticket-status').textContent = isDone ? '模擬予約済 ✓' : '確認';
  get('ticket-show').textContent = session;
  get('ticket-seat').textContent = selectedSeat || '';
  next.textContent = isSeat ? '予約内容を確認' : isDone ? '上映スケジュールに戻る' : '模擬予約を確定';
  next.disabled = false;
  if (isSeat) refreshSeats();
  window.scrollTo(0, 0);
  heading.focus({ preventScroll: true });
}

back.addEventListener('click', () => {
  if (stage === 'seat') showSchedule();
  else setStage('seat');
});

next.addEventListener('click', () => {
  if (stage === 'done') showSchedule();
  else if (selectedSeat && !activeShow.taken.includes(selectedSeat)) {
    setStage(stage === 'seat' ? 'review' : 'done');
  }
});

const guide = get('guide');
get('map').append(document.querySelector('[data-access-map]').cloneNode(true));
const guideButtons = new Map(Array.from(document.querySelectorAll('[data-guide]'),
  (button) => [button.dataset.guide, button]));
let guideTrigger;

function syncGuide() {
  const mode = history.state?.circaGuide;
  if (guideButtons.has(mode)) {
    guideTrigger = guideButtons.get(mode);
    get('guide-title').textContent = mode === 'route' ? '模擬経路案内' : '模擬地図';
    get('route').hidden = mode !== 'route';
    if (!guide.open) guide.showModal();
  } else if (guide.open) {
    guide.close();
    requestAnimationFrame(() => {
      if (!guide.open) guideTrigger.focus({ preventScroll: true });
    });
  }
}

for (const [mode, button] of guideButtons) {
  button.addEventListener('click', () => {
    history.pushState({ circaGuide: mode }, '');
    syncGuide();
  });
}
get('close').addEventListener('click', () => history.back());
guide.addEventListener('cancel', (event) => {
  event.preventDefault();
  history.back();
});
window.addEventListener('popstate', syncGuide);
syncGuide();
