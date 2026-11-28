const services = [
  {name: "うるおいフェイシャル", note: "洗顔と保湿パック", duration: "50分", price: "¥6,600"},
  {name: "深呼吸ヘッドスパ", note: "頭皮クレンジングとほぐし", duration: "40分", price: "¥5,500"},
  {name: "つや髪トリートメント", note: "毛先の集中ケアとブロー", duration: "60分", price: "¥7,700"}
];
const days = [
  {label: "12/04", weekday: "金", slots: [["10:30", "13:00", "15:30"], ["11:00", "14:00"], ["12:30", "16:30"]]},
  {label: "12/05", weekday: "土", slots: [[], ["10:00", "15:00"], []]},
  {label: "12/06", weekday: "日", slots: [["12:00", "16:00"], [], ["11:30", "14:30"]]},
  {label: "12/07", weekday: "月", slots: [["11:00", "14:00"], ["12:00", "16:30"], ["13:30"]]}
];

const screen = document.querySelector("#screen");
const actions = document.querySelector("#actions");
const status = document.querySelector("#hint");
const steps = [...document.querySelectorAll(".steps li")];
let stage = 0;
let service = null;
let day = null;
let time = null;
let booking = null;

function slotsFor(index) {
  return days[index].slots[service];
}

function hasTime() {
  return day !== null && slotsFor(day).includes(time);
}

function intro(label, title, copy) {
  return `<section class="intro">
    <p class="kicker" lang="en">${label}</p>
    <h1 tabindex="-1">${title}</h1>
    <p>${copy}</p>
  </section>`;
}

function details(selection) {
  const treatment = services[selection.service];
  const date = days[selection.day];
  return `<dl class="details">
    <div class="detail"><dt>施術</dt><dd>${treatment.name}</dd></div>
    <div class="detail"><dt>日時</dt><dd>${date.label}（${date.weekday}） ${selection.time}</dd></div>
    <div class="detail"><dt>所要時間</dt><dd>${treatment.duration}</dd></div>
    <div class="detail"><dt>料金</dt><dd>${treatment.price}</dd></div>
  </dl>`;
}

function treatmentScreen() {
  return intro("Treatment menu", "施術を選ぶ", "肌と髪を整える、サロンのケア。") +
    `<section class="group" aria-labelledby="menu-label">
      <h2 id="menu-label">施術メニュー</h2>
      <div class="service-list">${services.map((item, index) => `
        <button type="button" class="service" data-service="${index}" aria-pressed="${index === service}">
          <span><strong>${item.name}</strong><span class="service-note">${item.note}</span><small>${item.duration} ・ ${item.price}</small></span>
          <span class="mark" aria-hidden="true">${index === service ? "✓" : ""}</span>
        </button>`).join("")}</div>
    </section>`;
}

function dateScreen() {
  const slots = day === null ? [] : slotsFor(day);
  const times = slots.length
    ? `<div class="time-grid">${slots.map(slot =>
      `<button type="button" class="option" data-time="${slot}" aria-pressed="${slot === time}">${slot}</button>`).join("")}</div>`
    : `<p class="message">${day === null ? "日付を選ぶと空き時間が表示されます。" : "この日は満席です。別の日をお選びください。"}</p>`;
  return intro("Availability", "日時を選ぶ", services[service].name) +
    `<section class="group" aria-labelledby="date-label">
      <h2 id="date-label">日付 <span class="message">2026年12月</span></h2>
      <div class="day-grid">${days.map((item, index) => `
        <button type="button" class="option" data-day="${index}" aria-pressed="${day === index}">
          ${item.label} ${item.weekday}<small>${slotsFor(index).length ? "空きあり" : "満席"}</small>
        </button>`).join("")}</div>
    </section>
    <section class="group" aria-labelledby="time-label"><h2 id="time-label">開始時間（日本時間）</h2>${times}</section>`;
}

function confirmationScreen() {
  return intro("Review", "予約内容を確認", "選んだ施術と日時をご確認ください。") +
    `<section class="group" aria-labelledby="details-label">
      <h2 id="details-label">予約の内訳</h2>
      ${details({service, day, time})}
      <p class="summary-note">架空の予約です。決済や送信はありません。</p>
    </section>`;
}

function completionScreen() {
  return intro("Booked · Demo", "デモ予約完了", "選んだ内容を下にまとめました。") +
    `<section class="group" aria-labelledby="receipt-label">
      <h2 id="receipt-label">予約内容</h2>
      ${details(booking)}
    </section>`;
}

function actionState() {
  if (stage === 0) return ["日時を選ぶ", service === null ? "施術を1つ選んでください。" : ""];
  if (stage === 1) {
    const hint = day === null ? "日付と開始時間を選んでください。"
      : slotsFor(day).length ? "開始時間を選んでください。" : "空きのある日を選んでください。";
    return ["予約内容を確認する", hasTime() ? "" : hint];
  }
  if (stage === 2) return ["デモ予約を確定する", ""];
  return ["施術メニューに戻る", ""];
}

function render() {
  steps.forEach((step, index) => {
    if (stage === index) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
  });
  screen.innerHTML = [treatmentScreen, dateScreen, confirmationScreen, completionScreen][stage]();
  const [label, hint] = actionState();
  status.textContent = hint;
  actions.innerHTML = `
      ${stage === 1 || stage === 2 ? '<button type="button" class="back">戻る</button>' : ""}
      <button type="button" class="primary"${hint ? " disabled" : ""}>${label}</button>`;
}

function showStage(next) {
  stage = next;
  render();
  scrollTo(0, 0);
  screen.querySelector("h1").focus({preventScroll: true});
}

function select(button) {
  const {service: serviceIndex, day: dayIndex, time: start} = button.dataset;
  if (serviceIndex !== undefined && service !== Number(serviceIndex)) {
    service = Number(serviceIndex);
    day = null;
    time = null;
  }
  if (dayIndex !== undefined && day !== Number(dayIndex)) {
    day = Number(dayIndex);
    time = null;
  }
  if (start !== undefined) time = start;
  const key = Object.keys(button.dataset)[0];
  render();
  screen.querySelector(`[data-${key}="${button.dataset[key]}"]`).focus({preventScroll: true});
}

screen.addEventListener("click", event => {
  const option = event.target.closest("button");
  if (option) select(option);
});

history.replaceState({stage: 0}, "");
window.addEventListener("popstate", event => {
  const next = event.state?.stage ?? 0;
  if (booking) showStage(3);
  else if (next > 0 && service === null) showStage(0);
  else if (next > 1 && !hasTime()) showStage(1);
  else showStage(Math.min(next, 2));
});

actions.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  if (button.classList.contains("back")) {
    history.back();
    return;
  }
  if (stage === 3) {
    booking = null;
    service = null;
    day = null;
    time = null;
    history.replaceState({stage: 0}, "");
    showStage(0);
    return;
  }
  if (stage === 2) booking = {service, day, time};
  history.pushState({stage: stage + 1}, "");
  showStage(stage + 1);
});

render();
