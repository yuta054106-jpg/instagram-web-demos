const homeById = new Map(homes.map(home=>[home.id,home]));
const form = document.querySelector(".filters");
const list = document.querySelector("#list");
const panel = document.querySelector("#panel");
const panelContent = document.querySelector("#panel-content");
const selected = new Set();
const viewStack = [];
const storageKey = "sotei-saved-v1";
let origin = null;
let savedOnly = false;
let toastTimer;

function readSaved() {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return new Set(Array.isArray(raw) ? raw.filter(id=>homeById.has(id)) : []);
  } catch {
    return new Set();
  }
}
const saved = readSaved();
const asset = (home,side) => "assets/"+home.id+"-"+side+".webp";
const square = value => value.toFixed(1)+"㎡";
function money(value) {
  if(!value) return "0円";
  const upper = Math.floor(value/10000);
  const lower = value%10000;
  return (upper? upper+"億":"") + (lower? lower.toLocaleString("ja-JP")+"万":"") + "円";
}
function notify(text) {
  document.querySelector("#toast").textContent = panel.open ? "" : text;
  document.querySelector("#panel-message").textContent = panel.open ? text : "";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=> {
    document.querySelector("#toast").textContent = "";
    document.querySelector("#panel-message").textContent = "";
  },2450);
}
function syncActions() {
  document.querySelector("#saved-count").textContent = saved.size;
  document.querySelector("#saved-toggle").setAttribute("aria-pressed",String(savedOnly));
  document.querySelector("#compare-dock").hidden = selected.size===0;
  for (const count of document.querySelectorAll(".compare-count")) count.textContent = selected.size;
  document.querySelector(".dock-count").textContent = selected.size+" / 2件";
  for (const button of document.querySelectorAll("[data-save]")) {
    const has = saved.has(button.dataset.save);
    button.setAttribute("aria-pressed",String(has));
    button.textContent = has ? "保存済み" : "保存";
    button.setAttribute("aria-label",homeById.get(button.dataset.save).name+(has?"の保存を解除":"を保存"));
  }
  for (const button of document.querySelectorAll("[data-select]")) {
    const has = selected.has(button.dataset.select);
    button.setAttribute("aria-pressed",String(has));
    button.textContent = has ? "比較中" : "比較に追加";
    button.setAttribute("aria-label",homeById.get(button.dataset.select).name+(has?"を比較から外す":"を比較に追加"));
  }
}
function withinPrice(price,band) {
  if(band==="under") return price<20000;
  if(band==="middle") return price>=20000 && price<40000;
  if(band==="high") return price>=40000;
  return true;
}
document.querySelector("[name=area]").insertAdjacentHTML("beforeend",Object.entries(areas).map(([id,area])=>
  '<option value="'+id+'">'+area.name+'</option>').join(""));
function renderList() {
  const {query,price,area,layout,type,sort} = Object.fromEntries(new FormData(form));
  const words = query.trim().normalize("NFKC").toLowerCase().split(/\s+/).filter(Boolean);
  const options = homes.filter(home => {
    const location = areas[home.area];
    const text=[home.name,home.id,location.name,location.city,location.station,home.address,home.layout,types[home.type],home.fixtures,home.neighborhood].join(" ").normalize("NFKC").toLowerCase();
    return (!savedOnly || saved.has(home.id)) && (!area || home.area===area) &&
      (!layout || home.layout===layout) && (!type || home.type===type) &&
      withinPrice(home.price,price) && words.every(word=>text.includes(word));
  });
  if(sort) {
    const [key,direction] = sort.split("-");
    options.sort((a,b)=>(a[key==="area"?"size":"price"]-b[key==="area"?"size":"price"])*(direction==="asc"?1:-1));
  }
  document.querySelector(".list-status").textContent=(savedOnly?"保存した物件 · ":"")+options.length+"件 / 全"+homes.length+"件";
  list.innerHTML = options.length ? options.map(home =>
    '<article class="property" data-id="'+home.id+'"><button class="property-open" type="button" data-detail="'+home.id+'">'+
    '<img src="'+asset(home,"out")+'" width="720" height="880" loading="lazy" alt="">'+
    '<span class="property-copy"><span class="index">'+home.id+' / '+areas[home.area].name+'</span><span class="property-name">'+home.name+'</span>'+
    '<span class="property-meta">'+home.layout+' · '+square(home.size)+'<br>'+types[home.type]+'</span>'+
    '<span class="property-price">'+money(home.price)+' <span aria-hidden="true">↗</span></span></span></button>'+
    '<div class="row-actions"><button type="button" data-save="'+home.id+'"></button><button type="button" data-select="'+home.id+'"></button></div></article>'
  ).join("") : '<p class="empty">'+(savedOnly?"該当する保存物件がありません。":"条件に合う物件がありません。条件を変えてお試しください。")+'</p>';
  syncActions();
}
form.addEventListener("input",renderList);
form.addEventListener("submit",event=>event.preventDefault());
form.addEventListener("reset",event=>{
  event.preventDefault();
  for(const input of form.querySelectorAll("input,select")) input.value="";
  savedOnly=false;
  renderList();
});

function panelView() {return viewStack.at(-1);}
function openPanel(view,source) {
  if(!panel.open) origin=source;
  else panelView().scroll=panel.scrollTop;
  viewStack.push(view);
  renderPanel();
}
function paintPanel(label,content) {
  panelContent.innerHTML='<div class="panel-bar"><button type="button" data-back>← 戻る</button><span>'+label+'</span></div>'+content;
  if(!panel.open) panel.showModal();
  panel.scrollTop=panelView().scroll || 0;
  panelContent.querySelector("#panel-title").focus({preventScroll:true});
  syncActions();
}
function backPanel() {
  const view=panelView();
  if(view?.type==="book" && view.step==="confirm") {
    view.step="select";
    renderPanel();
    return;
  }
  viewStack.pop();
  document.querySelector("#panel-message").textContent="";
  if(viewStack.length) renderPanel();
  else {
    panel.close();
    if(origin?.isConnected) origin.focus({preventScroll:true});
    else document.querySelector("#list-title").focus({preventScroll:true});
    origin=null;
  }
}
function renderPanel() {
  const view=panelView();
  if(view.type==="detail") renderDetail(homeById.get(view.id),view);
  else if(view.type==="compare") renderCompare();
  else renderBooking(homeById.get(view.id),view);
}
function facts(home) {
  const area=areas[home.area];
  return {
    "価格":money(home.price),
    "専有・延床":square(home.size),
    "間取り":home.layout,
    "種別":types[home.type],
    "築年数":"築"+home.age+"年",
    "所在地":area.city+" "+home.address,
    "交通":area.station+" 徒歩"+home.walk+"分",
    "主な向き":home.aspect,
    "設備":home.fixtures
  };
}
function descriptionRows(data) {
  return Object.entries(data).map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join("");
}

function planDrawing(home) {
  const [hall,bay,front,divider] = plans[home.id];
  const bedStart=21;
  const bedWidth=Math.floor((356-bedStart)/home.beds);
  const rooms = Array.from({length:home.beds},(_,index)=>({
    x:bedStart+index*bedWidth,y:29,w:bedWidth,h:bay,label:"洋室 "+(index+1),fill:"#edf0e8"
  }));
  rooms.push(
    {x:21,y:30+bay,w:hall-21,h:front,label:"玄関",fill:"#d2dcd7"},
    {x:hall,y:30+bay,w:divider-hall,h:front,label:"水回り",fill:"#d7e0e4"},
    {x:21,y:30+bay+front,w:divider-21,h:260-(30+bay+front),label:"廊下・収納",fill:"#e0e4e1"},
    {x:divider,y:30+bay,w:356-divider,h:260-(30+bay),label:"LDK",fill:"#c9d7df"}
  );
  return '<svg viewBox="0 0 378 280" role="img" aria-label="'+home.name+'、'+home.layout+'の模擬間取り図">'+
    '<path d="M13 20H365V267H13Z" fill="none" stroke="#263b4b" stroke-width="2"/>'+
    rooms.map(room=>'<g><rect x="'+room.x+'" y="'+room.y+'" width="'+room.w+'" height="'+room.h+'" fill="'+room.fill+'" stroke="#455966"/>'+
        '<text x="'+(room.x+room.w/2)+'" y="'+(room.y+room.h/2+5)+'" fill="#213648" font-size="14" font-family="sans-serif" text-anchor="middle">'+room.label+'</text></g>').join("")+
    '<path d="M30 259H48M158 259H192M294 259H340" stroke="#264684" stroke-width="4"/></svg>';
}
function areaMap(home) {
  const [x,y]=home.pin;
  return '<svg viewBox="0 0 450 250" role="img" aria-label="'+areas[home.area].name+'、'+home.name+'の模擬位置図">'+
    '<rect width="450" height="250" fill="#dce2d9"/>'+
    '<path d="M89 -12Q172 48 87 105T112 257" fill="none" stroke="#9ebbc4" stroke-width="45"/>'+
    '<path d="M-10 124L465 91M-10 201L465 190M177 -10L208 260M300 -10L331 268M402 -10L405 268" fill="none" stroke="#f8f5e8" stroke-width="13"/>'+
    '<path d="M184 12Q246 2 285 52T208 91Q172 78 184 12Z" fill="#bbcaba"/>'+
    '<g font-family="sans-serif" font-size="14" fill="#384d54" font-weight="700"><text x="33" y="159">水際</text><text x="192" y="62">丘と緑</text><text x="320" y="71">都心</text>'+
    '<text x="29" y="232">汀浜駅</text><text x="231" y="32">青稜駅</text><text x="345" y="222">新景駅</text><text x="17" y="27">模擬地図</text></g>'+
    '<circle cx="'+x+'" cy="'+y+'" r="14" fill="#963d2c"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="#f8efe3"/></svg>';
}
function renderDetail(home,view) {
  paintPanel(home.id+" / 物件詳細",'<section class="panel-body"><p class="eyebrow">'+areas[home.area].name+' / '+types[home.type]+'</p>'+
    '<h2 id="panel-title" tabindex="-1">'+home.name+'</h2><p class="detail-info">'+money(home.price)+' · '+square(home.size)+' · '+home.layout+'</p>'+
    '<div class="gallery-window" role="group" aria-label="'+home.name+'の外観と内装"><div class="gallery-track">'+
    '<img src="'+asset(home,"out")+'" alt="'+home.name+'の外観" width="720" height="880" draggable="false">'+
    '<img src="'+asset(home,"in")+'" alt="'+home.name+'の内装" width="720" height="880" draggable="false"></div></div>'+
    '<div class="gallery-controls"><button type="button" data-slide="0">01　外観</button><button type="button" data-slide="1">02　内装</button></div><p class="gallery-caption" aria-live="polite"></p>'+
    '<div class="action-row"><button class="quiet" type="button" data-save="'+home.id+'"></button><button class="quiet" type="button" data-select="'+home.id+'"></button>'+
    '<button class="primary" type="button" data-book="'+home.id+'">内見日時を選ぶ</button></div>'+
    '<p>'+home.description+'</p><h3>物件概要</h3><dl class="specs">'+descriptionRows(facts(home))+'</dl>'+
    '<h3>間取り図</h3><figure class="plan">'+planDrawing(home)+'<figcaption class="figure-note">掲載の概念図。寸法、階構成、縮尺はデモのため簡略化しています。</figcaption></figure>'+
    '<h3>地図と周辺</h3><figure class="map-view">'+areaMap(home)+'<figcaption class="figure-note">模擬地図。赤い印が販売物件。地名や駅は架空です。</figcaption></figure>'+
    '<p>'+home.neighborhood+'</p></section>');
  connectGallery(view);
}
function connectGallery(view) {
  const windowEl=panelContent.querySelector(".gallery-window");
  const track=windowEl.querySelector(".gallery-track");
  let gesture;
  function applySlide(index) {
    view.slide=index;
    windowEl.style.setProperty("--slide",index);
    windowEl.style.setProperty("--pull","0px");
    const choices=panelContent.querySelectorAll("[data-slide]");
    choices.forEach((button,key)=>button.setAttribute("aria-pressed",String(key===index)));
    track.querySelectorAll("img").forEach((img,key)=>img.setAttribute("aria-hidden",String(key!==index)));
    panelContent.querySelector(".gallery-caption").textContent=index===0?"01 / 02　外観":"02 / 02　内装";
  }
  if(view.slide) windowEl.style.setProperty("--slide",view.slide);
  applySlide(view.slide || 0);
  panelContent.querySelectorAll("[data-slide]").forEach((button,index)=>button.onclick=()=>applySlide(index));
  windowEl.onpointerdown=event=>{
    if(!event.isPrimary || event.button!==0) return;
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,active:false,startOffset:0};
  };
  windowEl.onpointermove=event=>{
    if(gesture?.id!==event.pointerId) return;
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    if(!gesture.active) {
      if(Math.abs(dy)>10 && Math.abs(dy)>Math.abs(dx)) {gesture=undefined;return;}
      if(Math.abs(dx)<8) return;
      const matrix=new DOMMatrixReadOnly(getComputedStyle(track).transform);
      gesture.startOffset=matrix.m41 + view.slide * windowEl.clientWidth;
      gesture.active=true;
      windowEl.dataset.drag="";
      windowEl.setPointerCapture(event.pointerId);
    }
    const pull=dx+gesture.startOffset;
    const edge=view.slide===0 ? pull>0 : pull<0;
    windowEl.style.setProperty("--pull",Math.max(-windowEl.clientWidth,Math.min(windowEl.clientWidth,pull*(edge ? .24 : 1)))+"px");
  };
  function finish(event,commit) {
    if(gesture?.id!==event.pointerId) return;
    const dx=event.clientX-gesture.x;
    const destination=commit && gesture.active && Math.abs(dx)>42 ? (dx<0?1:0) : view.slide;
    gesture=undefined;
    delete windowEl.dataset.drag;
    applySlide(destination);
  }
  windowEl.onpointerup=event=>finish(event,true);
  windowEl.onpointercancel=event=>finish(event,false);
  windowEl.onlostpointercapture=event=>{if(event.target===windowEl) finish(event,false);};
}

function renderCompare() {
  const entries=[...selected].map(id=>homeById.get(id));
  const values=entries.map(facts);
  const rows=["価格","専有・延床","間取り","種別","築年数","交通","設備"];
  const cards=entries.map(home=>'<article><img src="'+asset(home,"out")+'" alt="" width="720" height="880">'+
    '<h3>'+home.name+'</h3><button class="quiet" type="button" data-detail="'+home.id+'">詳細</button>'+
    '<button class="quiet" type="button" data-remove="'+home.id+'">比較から外す</button></article>').join("");
  const table=entries.length===2?'<dl class="compare-matrix">'+rows.map(label=>'<div><dt>'+label+'</dt><dd>'+values.map((row,index)=> {
    let bar="";
    if(label==="専有・延床") {
      const percent=100*entries[index].size/Math.max(...entries.map(home=>home.size));
      bar='<div class="measure-bar" data-measure="'+Math.round(percent)+'" aria-hidden="true"></div>';
    }
    return '<div>'+row[label]+bar+'</div>';
  }).join("")+'</dd></div>').join("")+'</dl>' : '<p class="empty">候補を2件選ぶと、価格・面積・間取り・設備を比較できます。</p>';
  const delta=entries.length===2?'<p class="difference">価格差 '+money(Math.abs(entries[0].price-entries[1].price))+
    '<br>面積差 '+square(Math.abs(entries[0].size-entries[1].size))+'</p>':"";
  paintPanel(entries.length+" / 2件",'<section class="panel-body"><p class="eyebrow">物件の比較</p><h2 id="panel-title" tabindex="-1">住まいを比べる</h2>'+delta+
    '<div class="compare-list">'+cards+'</div>'+table+'<div class="action-row"><button type="button" class="quiet" data-back>物件一覧に戻る</button></div></section>');
  for(const bar of panelContent.querySelectorAll('[data-measure]')) bar.style.width=bar.dataset.measure+'%';
}

const tokyo = Object.fromEntries(new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",timeZone:"Asia/Tokyo"}).formatToParts(new Date()).map(({type,value})=>[type,value]));
const dayNames=["日","月","火","水","木","金","土"];
const dates=Array.from({length:14},(_,index)=>{
  const date=new Date(Date.UTC(+tokyo.year,+tokyo.month-1,+tokyo.day+index+1));
  return {id:date.toISOString().slice(0,10),label:(date.getUTCMonth()+1)+"/"+date.getUTCDate()+"（"+dayNames[date.getUTCDay()]+"）",closed:date.getUTCDay()===3,index};
});
const times=["10:00","13:00","16:00"];
function slotAvailable(home,day,time) {
  if(!day || day.closed || !times.includes(time)) return false;
  if((day.index+Number(home.id))%9===7) return false;
  return (day.index+Number(home.id)+times.indexOf(time))%4!==0;
}
function bookingDetails(home,view) {
  return {"物件":home.name,"日付":dates.find(day=>day.id===view.date).label,"時間":view.time,"所要時間":"約45分","想定集合":areas[home.area].station+"（架空）"};
}
function renderBooking(home,view) {
  if(view.step==="done" || view.step==="confirm") {
    const done=view.step==="done";
    paintPanel(done?"模擬内見 3 / 3":"模擬内見 2 / 3",'<section class="panel-body"><p class="eyebrow">模擬内見</p><h2 id="panel-title" tabindex="-1">'+
      (done?"模擬内見が完了":"選択した内容を確認")+'</h2>'+(done?'<p class="drawn">内見予定を作成</p>':'')+
      '<dl class="booking-summary">'+descriptionRows(bookingDetails(home,view))+'</dl><p>架空の予約です。店舗や担当者への送信はありません。</p>'+
      '<div class="action-row">'+(done?'<button class="quiet" type="button" data-back>物件詳細に戻る</button>':
      '<button class="quiet" type="button" data-back>日時を変更</button><button class="primary" type="button" data-book-done>模擬予約を確定</button>')+'</div></section>');
    return;
  }
  paintPanel("模擬内見 1 / 3",'<section class="panel-body"><p class="eyebrow">'+home.name+'</p><h2 id="panel-title" tabindex="-1">内見日時を選ぶ</h2>'+
    '<p>東京時間のデモ枠です。連絡先の入力は要りません。</p><form class="book-form"><label>日付<select name="date">'+
    dates.map(day=>'<option value="'+day.id+'" '+(day.closed?'disabled':'')+' '+(day.id===view.date?'selected':'')+'>'+day.label+(day.closed?' 休業':'')+'</option>').join("")+
    '</select></label><fieldset><legend>時間</legend><div class="slots"></div></fieldset><p id="slot-status" role="status"></p>'+
    '<button type="submit" class="primary">内見内容を確認</button></form></section>');
  const ui=panelContent.querySelector(".book-form");
  function paintSlots() {
    const day=dates.find(item=>item.id===view.date);
    const enabled=times.filter(time=>slotAvailable(home,day,time));
    if(!enabled.includes(view.time)) view.time="";
    ui.querySelector(".slots").innerHTML=times.map(time=>'<button type="button" data-time="'+time+'" '+(enabled.includes(time)?'':'disabled')+
      ' aria-pressed="'+(view.time===time)+'">'+time+(enabled.includes(time)?'':'<small>受付不可</small>')+'</button>').join("");
    ui.querySelector("#slot-status").textContent=enabled.length?(view.time?view.time+"を選択中です。":"時間を選択してください。"):"この日は満枠です。別の日付を選んでください。";
    ui.querySelector('[type="submit"]').disabled=!view.time;
  }
  ui.elements.date.onchange=()=>{view.date=ui.elements.date.value;view.time="";paintSlots();};
  ui.querySelector(".slots").onclick=event=>{
    const button=event.target.closest("[data-time]");
    if(!button || button.disabled) return;
    view.time=button.dataset.time;
    paintSlots();
    ui.querySelector('[data-time="'+view.time+'"]').focus({preventScroll:true});
  };
  ui.onsubmit=event=>{
    event.preventDefault();
    if(slotAvailable(home,dates.find(day=>day.id===view.date),view.time)) {
      view.step="confirm";
      renderPanel();
    }
  };
  paintSlots();
}

let press;
let cancelled;
function clearPress(cancel) {
  if(!press) return;
  delete press.target.dataset.pressed;
  cancelled=cancel?press.target:null;
  press=undefined;
}
document.addEventListener("pointerdown",event=>{
  if(!event.isPrimary || event.button!==0) return;
  clearPress(false);
  cancelled=null;
  const target=event.target.closest("button:enabled");
  if(!target) return;
  press={target,pointerId:event.pointerId,x:event.clientX,y:event.clientY};
  target.dataset.pressed="";
},true);
document.addEventListener("pointermove",event=>{
  if(press?.pointerId===event.pointerId && Math.hypot(event.clientX-press.x,event.clientY-press.y)>=10) clearPress(true);
},true);
document.addEventListener("pointercancel",event=>{if(press?.pointerId===event.pointerId) clearPress(true);},true);
document.addEventListener("pointerup",event=>{if(press?.pointerId===event.pointerId) clearPress(false);},true);
document.addEventListener("click",event=>{
  const button=event.target.closest("button:enabled");
  if(!button || (event.detail>0 && cancelled===button)) return;
  const action=button.dataset;
  if(button.id==="saved-toggle") {
    savedOnly=!savedOnly;
    renderList();
    document.querySelector("#catalog").scrollIntoView({block:"start"});
  } else if(action.detail) openPanel({type:"detail",id:action.detail},button);
  else if(action.save) {
    const had=saved.delete(action.save);
    if(!had) saved.add(action.save);
    try {localStorage.setItem(storageKey,JSON.stringify([...saved]));} catch {notify("保存状態は現在の画面内で保持します。");}
    if(savedOnly && !panel.open && had) {
      renderList();
      document.querySelector("#list-title").focus({preventScroll:true});
    } else syncActions();
  } else if(action.select) {
    if(!selected.delete(action.select)) {
      if(selected.size===2) {notify("比較は2件までです。現在の候補を外すと追加できます。");return;}
      selected.add(action.select);
    }
    syncActions();
  } else if("compareOpen" in action) openPanel({type:"compare"},button);
  else if(action.remove) {selected.delete(action.remove);renderPanel();}
  else if(action.book) {
    const home=homeById.get(action.book);
    const date=dates.find(day=>times.some(time=>slotAvailable(home,day,time))).id;
    openPanel({type:"book",id:action.book,step:"select",date,time:""},button);
  } else if("bookDone" in action) {
    const view=panelView();
    if(view?.step==="confirm" && slotAvailable(homeById.get(view.id),dates.find(day=>day.id===view.date),view.time)) {
      view.step="done";
      renderPanel();
    }
  } else if("back" in action) backPanel();
});
panel.addEventListener("cancel",event=>{event.preventDefault();backPanel();});

const cover=document.querySelector(".cover");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let pending=0;
function trackCover() {
  pending=0;
  const bounds=cover.getBoundingClientRect();
  cover.style.setProperty("--travel",reduced.matches?"0":Math.max(0,Math.min(1,-bounds.top/bounds.height)).toFixed(3));
}
function scheduleCover() {if(!pending) pending=requestAnimationFrame(trackCover);}
addEventListener("scroll",scheduleCover,{passive:true});
reduced.addEventListener("change",scheduleCover);
trackCover();
renderList();
