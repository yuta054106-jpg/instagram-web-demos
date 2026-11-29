"use strict";

const zones = [
  { id: "a", name: "朝露棚", code: "A", leaf: "葉は張りあり", time: "09:20", done: false },
  { id: "b", name: "木漏れ棚", code: "B", leaf: "葉先に丸まり", time: "11:40", done: false },
  { id: "c", name: "薄影棚", code: "C", leaf: "葉色は均一", time: "08:40", done: true }
];
const historyLog = [{ id: "c", text: "給水を実施", detail: "08:40 実施" }];
const demoTime = "09:05";
const get = (id) => document.getElementById(id);
const zoneFilter = get("zone");
const stateFilter = get("state");
const list = get("zones");
const dialog = get("detail");
const title = get("detail-title");
const schedule = get("schedule");
const newTime = get("new-time");
const update = schedule.querySelector("button");
const record = get("record");
const notice = get("notice");
const undo = get("undo");
let selected = null;
let previous = null;
let closing = false;
let showFeedback = false;

for (const zone of zones) {
  zoneFilter.add(new Option(`${zone.code} · ${zone.name}`, zone.id));
}

function render() {
  const pending = zones.filter((zone) => !zone.done);
  const next = pending.slice().sort((a, b) => a.time.localeCompare(b.time))[0];
  const visible = zones.filter((zone) =>
    (!zoneFilter.value || zone.id === zoneFilter.value) &&
    (!stateFilter.value || (zone.done ? "done" : "pending") === stateFilter.value)
  );
  get("pending").textContent = pending.length;
  get("next").textContent = next ? `次の予定  ${next.time} · ${next.name}` : "今日の予定はすべて実施済み";
  get("result").textContent = `${visible.length} / ${zones.length} 区画`;
  get("empty").hidden = visible.length > 0;
  list.replaceChildren(...visible.map((zone) => {
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "zone-row";
    button.id = `open-${zone.id}`;
    button.setAttribute("aria-haspopup", "dialog");
    button.innerHTML = `
      <span>${zone.code} · ${zone.name}<span class="observed">${zone.leaf}</span></span>
      <span class="zone-time">${zone.time}<span><small class="${zone.done ? "done" : ""}">${zone.done ? "実施済み" : "未実施"}</small></span></span>
      <span class="arrow" aria-hidden="true">›</span>`;
    button.addEventListener("click", () => openZone(zone));
    row.append(button);
    return row;
  }));
  const entries = historyLog.filter((entry) => !zoneFilter.value || entry.id === zoneFilter.value);
  get("log").replaceChildren(...entries.map((entry) => {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    const detail = document.createElement("small");
    name.textContent = `${zones.find((zone) => zone.id === entry.id).name} · ${entry.text}`;
    detail.textContent = entry.detail;
    item.append(name, detail);
    return item;
  }));
  get("empty-log").hidden = entries.length > 0;
}

function openZone(zone, fromHistory = false) {
  if (dialog.open) return;
  selected = zone;
  closing = false;
  showFeedback = false;
  title.textContent = `${zone.code} · ${zone.name}`;
  get("detail-summary").textContent = `${zone.leaf} ／ ${zone.time} 予定・${zone.done ? "実施済み" : "未実施"}`;
  schedule.reset();
  update.disabled = true;
  schedule.hidden = zone.done;
  record.hidden = zone.done;
  if (!zone.done) record.textContent = `給水を記録（${demoTime}）`;
  if (!fromHistory) history.pushState({ zone: zone.id }, "", `#zone-${zone.id}`);
  dialog.showModal();
  title.focus();
}

function finishDetail() {
  if (!dialog.open) return;
  dialog.close();
  const target = showFeedback ? notice : get(`open-${selected.id}`) || stateFilter;
  selected = null;
  closing = false;
  target.focus();
}

function backFromDetail() {
  if (closing || !dialog.open) return;
  closing = true;
  history.back();
}

function save(entry, changes) {
  if (closing || !selected || selected.done) return;
  const zone = selected;
  previous = { zone, time: zone.time, done: zone.done };
  Object.assign(zone, changes);
  historyLog.unshift({ id: zone.id, ...entry });
  notice.textContent = `${zone.name} · ${entry.text}。 ${entry.detail}`;
  undo.hidden = false;
  render();
  showFeedback = true;
  backFromDetail();
}

for (const filter of [zoneFilter, stateFilter]) filter.addEventListener("change", render);
get("clear").addEventListener("click", () => {
  zoneFilter.value = "";
  stateFilter.value = "";
  render();
  zoneFilter.focus();
});
get("close").addEventListener("click", backFromDetail);
dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  backFromDetail();
});
window.addEventListener("popstate", (event) => {
  const zone = event.state && zones.find((entry) => entry.id === event.state.zone);
  if (zone) openZone(zone, true);
  else finishDetail();
});

function timeChanged() {
  return selected && newTime.value && selected.time !== newTime.value;
}

newTime.addEventListener("change", () => { update.disabled = !timeChanged(); });
schedule.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!timeChanged()) return;
  save({ text: "給水予定を更新", detail: `${selected.time} → ${newTime.value}` }, { time: newTime.value });
});
record.addEventListener("click", () => {
  if (!selected) return;
  save({ text: "給水を実施", detail: `${demoTime} 実施・予定 ${selected.time}` }, { done: true });
});
undo.addEventListener("click", () => {
  if (!previous) return;
  const { zone, time, done } = previous;
  zone.time = time;
  zone.done = done;
  historyLog.shift();
  previous = null;
  undo.hidden = true;
  notice.textContent = `${zone.name}の直前の変更を取り消しました。`;
  render();
  notice.focus();
});

if (location.hash.startsWith("#zone-")) history.replaceState(null, "", location.pathname + location.search);
zoneFilter.value = "";
stateFilter.value = "";
render();
