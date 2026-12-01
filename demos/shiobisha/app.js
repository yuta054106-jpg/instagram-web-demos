const menuList = document.querySelector("#menu-list");
const menuFilters = document.querySelector("#menu-filters");
const panel = document.querySelector("#panel");
const panelContent = document.querySelector("#panel-content");
const courseById = new Map(courses.map(course => [course.id,course]));
const dishById = new Map(dishes.map(dish => [dish.id,dish]));
const money = value => "¥"+value.toLocaleString("ja-JP");
const mapImage = '<img src="assets/access-map.svg" width="600" height="380" alt="模擬地図。汐灯駅東口から汐見通りを東へ進み、灯台路地を北へ曲がる。">';
let filter = "all";
let origin = null;

function selectMenu(next) {
  filter = next;
  const visible = dishes.filter(dish => filter==="all" || filter===dish.group);
  for(const option of menuFilters.querySelectorAll("button")) {
    option.setAttribute("aria-pressed",String(option.dataset.filter===filter));
  }
  document.querySelector("#menu-status").textContent = categories[filter]+" · "+visible.length+"品";
  menuList.innerHTML = '<div class="menu-sweep">'+visible.map(dish =>
    '<button class="dish-row'+(dish.photo?' has-photo':'')+'" type="button" data-dish="'+dish.id+'">'+
    (dish.photo?'<img src="assets/'+dish.photo+'.webp" alt="" width="66" height="58" loading="lazy">':'')+
    '<span><strong>'+dish.name+'</strong><small>'+dish.components+'</small></span><span class="arrow" aria-hidden="true">↗</span></button>'
  ).join("")+'</div>';
}
menuFilters.innerHTML = Object.entries(categories).map(([id,name]) => '<button type="button" data-filter="'+id+'">'+name+'</button>').join("");
document.querySelector("#course-list").innerHTML = courses.map(course =>
  '<article class="course"><div class="course-title"><h3>'+course.name+'</h3><strong>'+money(course.price)+'</strong></div>'+
  '<p class="meta">'+course.count+'皿 · 約'+course.minutes+'分</p><p>'+course.note+'</p><details><summary>献立の一例</summary><ol>'+course.menu.map(id=>'<li>'+dishById.get(id).name+'</li>').join('')+'</ol></details>'+
  '<button type="button" data-book="'+course.id+'">このコースで予約 <span aria-hidden="true">↗</span></button></article>'
).join("");
selectMenu("all");

function showPanel(label,body,source = null,moveFocus = true) {
  if(!panel.open) origin = source;
  panelContent.innerHTML = '<div class="panel-bar"><button type="button" data-close><span aria-hidden="true">← </span>戻る</button><span>'+label+'</span></div>'+body;
  if(!panel.open) panel.showModal();
  panel.scrollTop = 0;
  if(moveFocus) panelContent.querySelector("#panel-title").focus({preventScroll:true});
}
function closePanel() {
  panel.close();
  if(origin?.isConnected) origin.focus({preventScroll:true});
  origin = null;
}
function showDish(dish,source) {
  showPanel("季節の献立",'<section class="panel-body"><p class="kicker">'+categories[dish.group]+'</p>'+
    '<h2 id="panel-title" tabindex="-1">'+dish.name+'</h2>'+
    (dish.photo?'<img class="dish-photo" alt="'+dish.name+'" src="assets/'+dish.photo+'.webp" width="768" height="1024">':'')+
    '<p>'+dish.description+'</p><p class="dish-info"><strong>主な食材</strong><br>'+dish.components+'</p>'+
    '<div class="panel-actions"><button class="quiet-button" type="button" data-close>献立へ戻る</button></div></section>',source);
}
function showMap(kind,source) {
  const route = kind==="route";
  showPanel("店舗とアクセス",'<section class="panel-body map-dialog"><p class="kicker">架空店舗のアクセス</p>'+
    '<h2 id="panel-title" tabindex="-1">'+(route?"東口から徒歩6分":"汐火舎の模擬地図")+'</h2>'+
    mapImage+'<p class="dish-info">模擬地図。実在する地名・施設の案内ではありません。</p>'+
    (route?'<ol><li>汐灯駅の東口を出ます。</li><li>汐見通りを運河の方へ東に進みます。</li><li>灯台路地を左手の北へ入り、右側の店舗ピンが汐火舎です。</li></ol>':'<p>架空・汐灯市潮見町 2-7-4 ／ 汐灯駅 東口 徒歩6分</p>')+
    '<div class="panel-actions"><button class="quiet-button" type="button" data-map="'+(route?"map":"route")+'">'+(route?"地図を開く":"徒歩ルートを見る")+'</button></div></section>',source);
}

const tokyoParts = Object.fromEntries(new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",timeZone:"Asia/Tokyo"}).formatToParts(new Date()).map(({type,value}) => [type,value]));
const weekdays = ["日","月","火","水","木","金","土"];
const dateOptions = Array.from({length:14},(_,index) => {
  const date = new Date(Date.UTC(+tokyoParts.year,+tokyoParts.month-1,+tokyoParts.day+index+1));
  const weekday = date.getUTCDay();
  return {
    id:date.toISOString().slice(0,10),
    label:(date.getUTCMonth()+1)+"/"+date.getUTCDate()+"（"+weekdays[weekday]+"）",
    closed:weekday===1 || weekday===2,
    full:false
  };
});
const fullDay = dateOptions.filter(date=>!date.closed)[2];
fullDay.full = true;
const dateById = new Map(dateOptions.map(date=>[date.id,date]));
const slots = [
  {id:"17:30",capacity:4},
  {id:"18:30",capacity:6},
  {id:"19:45",capacity:2}
];
function firstDraft(courseId) {
  return {course:courseId || courses[0].id,party:2,date:dateOptions.find(date=>!date.closed && !date.full).id,time:""};
}
let draft = firstDraft();
let bookingStep = "";
function slotState(slot) {
  const date = dateById.get(draft.date);
  if(!date || date.closed || date.full) return "満席";
  if(draft.party > slot.capacity) return "人数枠なし";
  return "";
}
function isAvailable() {
  const slot = slots.find(item=>item.id===draft.time);
  return slot && !slotState(slot);
}
function showBooking(source = null) {
  bookingStep = "select";
  showPanel("模擬予約 · 1 / 3",'<section class="panel-body"><p class="kicker">汐火舎のお席</p>'+
    '<h2 id="panel-title" tabindex="-1">ご来店の条件</h2><p>デモの空き状況です。入力内容はこの画面内だけで使います。</p>'+
    '<form class="booking-form"><label>コース<select name="course">'+courses.map(course =>
      '<option value="'+course.id+'" '+(draft.course===course.id?'selected':'')+'>'+course.name+' · '+money(course.price)+'</option>'
    ).join("")+'</select></label><label>人数<select name="party">'+Array.from({length:6},(_,index) =>
      '<option value="'+(index+1)+'" '+(draft.party===index+1?'selected':'')+'>'+(index+1)+'名</option>'
    ).join("")+'</select></label><label>日付<select name="date">'+dateOptions.map(date =>
      '<option value="'+date.id+'" '+(date.closed?'disabled':'')+' '+(draft.date===date.id?'selected':'')+'>'+date.label+(date.closed?' 定休日':date.full?' 満席':'')+'</option>'
    ).join("")+'</select></label><fieldset><legend>時間</legend><div class="slot-grid"></div></fieldset><p id="slot-note" role="status"></p>'+
    '<button class="action" type="submit">予約内容を確認</button></form></section>',source);
  const form = panelContent.querySelector(".booking-form");
  function updateSlots() {
    const availability = slots.map(slot=>({slot,reason:slotState(slot)}));
    if(!isAvailable()) draft.time = "";
    form.querySelector(".slot-grid").innerHTML = availability.map(({slot,reason}) =>
      '<button type="button" data-slot="'+slot.id+'" '+(reason?'disabled':'')+' aria-pressed="'+(draft.time===slot.id)+'">'+slot.id+
      (reason?'<span>'+reason+'</span>':'')+'</button>'
    ).join("");
    const available = availability.some(item=>!item.reason);
    form.querySelector("#slot-note").textContent = !available ? "この日は空きがありません。人数、コース、または別の日付をお試しください。" :
      draft.time ? draft.time+"を選択しました。" : "空いている時間を選んでください。";
    form.querySelector("[type=submit]").disabled = !isAvailable();
  }
  form.addEventListener("change",() => {
    draft.course = form.elements.course.value;
    draft.party = Number(form.elements.party.value);
    draft.date = form.elements.date.value;
    updateSlots();
  });
  form.querySelector(".slot-grid").onclick = event => {
    const button = event.target.closest("[data-slot]");
    if(!button || button.disabled) return;
    draft.time = button.dataset.slot;
    updateSlots();
    form.querySelector('[data-slot="'+draft.time+'"]').focus({preventScroll:true});
  };
  form.onsubmit = event => {
    event.preventDefault();
    if(isAvailable()) showConfirmation();
  };
  updateSlots();
}
function receipt() {
  const course = courseById.get(draft.course);
  const date = dateById.get(draft.date);
  return '<dl class="receipt"><div><dt>日時</dt><dd>'+date.label+' '+draft.time+'</dd></div>'+
    '<div><dt>人数</dt><dd>'+draft.party+'名</dd></div><div><dt>コース</dt><dd>'+course.name+'（'+course.count+'皿）</dd></div>'+
    '<div><dt>お見積り</dt><dd>'+money(course.price*draft.party)+'（税込）</dd></div></dl>';
}
function showConfirmation() {
  bookingStep = "confirm";
  showPanel("模擬予約 · 2 / 3",'<section class="panel-body"><p class="kicker">予約内容の確認</p>'+
    '<h2 id="panel-title" tabindex="-1">この内容で進みますか。</h2>'+receipt()+
    '<p>以下はデモ画面です。店舗への送信や決済はありません。</p><div class="panel-actions">'+
    '<button class="quiet-button" type="button" data-edit>条件を変更</button><button class="action" type="button" data-finish>模擬予約を確定</button></div></section>');
}
function showComplete() {
  if(bookingStep!=="confirm" || !isAvailable()) return;
  bookingStep = "done";
  showPanel("模擬予約 · 3 / 3",'<section class="panel-body"><p class="kicker">模擬予約</p>'+
    '<h2 id="panel-title" tabindex="-1">模擬予約が完了</h2><div class="stamp" aria-hidden="true">汐火舎 · 模擬</div>'+
    receipt()+'<p>これはデモです。実際のお席の確保、送信、決済はありません。</p>'+
    '<div class="panel-actions"><button class="quiet-button" type="button" data-close>サイトへ戻る</button></div></section>');
}
function closeOrBack() {
  if(bookingStep==="confirm") showBooking();
  else {
    bookingStep = "";
    closePanel();
  }
}

let press;
let cancelled;
function endPress(fromScroll) {
  if(!press) return;
  delete press.button.dataset.pressed;
  cancelled = fromScroll ? press.button : null;
  press = undefined;
}
document.addEventListener("pointerdown",event => {
  if(!event.isPrimary || event.button!==0) return;
  endPress(false);
  cancelled = null;
  const button = event.target.closest("button:enabled");
  if(!button) return;
  press = {button,id:event.pointerId,x:event.clientX,y:event.clientY};
  button.dataset.pressed = "";
},true);
document.addEventListener("pointermove",event => {
  if(press?.id===event.pointerId && Math.hypot(event.clientX-press.x,event.clientY-press.y)>=10) endPress(true);
},true);
document.addEventListener("pointerup",event => {if(press?.id===event.pointerId) endPress(false);},true);
document.addEventListener("pointercancel",event => {if(press?.id===event.pointerId) endPress(true);},true);
document.addEventListener("click",event => {
  const button = event.target.closest("button");
  if(event.detail>0 && button && button===cancelled) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
},true);
document.addEventListener("click",event => {
  const button = event.target.closest("button");
  if(!button || button.disabled) return;
  if(button.hasAttribute("data-book")) {
    draft = firstDraft(button.dataset.book);
    showBooking(button);
  } else if(button.hasAttribute("data-filter")) selectMenu(button.dataset.filter);
  else if(button.hasAttribute("data-dish")) showDish(dishById.get(button.dataset.dish),button);
  else if(button.hasAttribute("data-map")) showMap(button.dataset.map,button);
  else if(button.hasAttribute("data-close")) closeOrBack();
  else if(button.hasAttribute("data-edit")) showBooking();
  else if(button.hasAttribute("data-finish")) showComplete();
});
panel.addEventListener("cancel",event => {
  event.preventDefault();
  closeOrBack();
});

const hero = document.querySelector(".hero");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
let frame = 0;
function moveEmber() {
  frame = 0;
  const geometry = hero.getBoundingClientRect();
  const amount = reduceMotion.matches ? 0 : Math.max(0,Math.min(1,-geometry.top/geometry.height));
  hero.style.setProperty("--burn",amount.toFixed(3));
}
function scheduleEmber() {
  if(!frame) frame = requestAnimationFrame(moveEmber);
}
addEventListener("scroll",scheduleEmber,{passive:true});
reduceMotion.addEventListener("change",scheduleEmber);
moveEmber();
