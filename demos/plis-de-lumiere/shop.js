const overlay = document.querySelector("#overlay");
const overlayContent = document.querySelector("#overlay-content");
const hero = document.querySelector(".hero");
const search = document.querySelector(".search");
const productList = document.querySelector("#products");
const scentById = new Map(scents.map(scent => [scent.id, scent]));
const priceText = value => "¥" + value.toLocaleString("ja-JP");
const asset = id => "assets/" + id + ".webp";
const phases = ["top","heart","base"];
const phaseLabels = ["トップ","ミドル","ラスト"];
const storageKey = "plis-cart-v1";
const quantityLimit = 9;
let activeRoute = "";
let returnFocus = null;

function readBag() {
  try {
    const entries = Object.entries(JSON.parse(localStorage.getItem(storageKey) || "{}"));
    return Object.fromEntries(entries.filter(([key,count]) => {
      const [id,volume] = key.split(":");
      return key === id + ":" + volume && scentById.get(id)?.volumes.some(([size]) => String(size) === volume) &&
        Number.isInteger(count) && count > 0 && count <= quantityLimit;
    }));
  } catch {
    return {};
  }
}
const bag = readBag();

function syncBag() {
  try { localStorage.setItem(storageKey, JSON.stringify(bag)); } catch { /* session bag remains available */ }
  const quantity = Object.values(bag).reduce((sum,count) => sum + count, 0);
  for (const label of document.querySelectorAll(".bag-count")) label.textContent = quantity;
}
function setQuantity(key,count) {
  if (count <= 0) delete bag[key];
  else bag[key] = Math.min(count,quantityLimit);
  syncBag();
}
function setPalette(node,scent) {
  node.dataset.family = scent.family;
  node.dataset.color = scent.color;
}
function dust(node, seed) {
  const size = 12;
  const pieces = Array.from({length:size},(_, index) => {
    const dot = document.createElement("i");
    dot.style.setProperty("--x", ((index * 31 + seed * 13) % 92 + 3) + "%");
    dot.style.setProperty("--y", ((index * 19 + seed * 7) % 83 + 5) + "%");
    dot.style.setProperty("--size", (2 + (index + seed) % 4) + "px");
    dot.style.setProperty("--delay", -(index % 5) * .7 + "s");
    return dot;
  });
  node.replaceChildren(...pieces);
}
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let lightFrame = 0;
function moveHeroLight() {
  lightFrame = 0;
  const bounds = hero.getBoundingClientRect();
  const shift = reducedMotion.matches ? 0 : Math.max(0,Math.min(1,-bounds.top / bounds.height));
  hero.style.setProperty("--sweep-x",(87 - Math.round(shift * 57)) + "%");
  hero.style.setProperty("--sweep-y",(20 + Math.round(shift * 35)) + "%");
}
function scheduleLight() {
  if (!lightFrame) lightFrame = requestAnimationFrame(moveHeroLight);
}
addEventListener("scroll",scheduleLight,{passive:true});
reducedMotion.addEventListener("change",scheduleLight);
moveHeroLight();

function switchHero(scent) {
  setPalette(hero,scent);
  hero.querySelector("img").src = asset(scent.id);
  hero.querySelector(".hero-open").dataset.product = scent.id;
  document.querySelector("#hero-caption").innerHTML = "<span>"+scent.number+"</span> "+scent.name+" <small>"+scent.accord+"</small>";
  for (const button of document.querySelectorAll("[data-light]")) {
    button.setAttribute("aria-pressed", String(button.dataset.light === scent.id));
  }
  dust(hero.querySelector(".dust"),Number(scent.number));
}
function normalize(text) {
  return text.normalize("NFKC").toLowerCase().replace(/[\u30a1-\u30f6]/g,
    char => String.fromCharCode(char.charCodeAt(0) - 0x60));
}
function renderList() {
  const family = search.elements.family.value;
  const words = normalize(search.elements.query.value.trim()).split(/\s+/).filter(Boolean);
  const visible = scents.filter(scent => {
    const info = normalize([scent.name,scent.reading,scent.accord,scent.description,families[scent.family],...scent.notes.flat()].join(" "));
    return (!family || scent.family === family) && words.every(word => info.includes(word));
  });
  document.querySelector("#result-count").textContent = visible.length + " / " + scents.length + " 香";
  productList.innerHTML = visible.length ? visible.map(scent =>
    '<button type="button" class="product-row" data-product="'+scent.id+'" aria-label="'+scent.name+' '+scent.reading+' の詳細">'+
    '<img src="'+asset(scent.id)+'" alt="" width="720" height="960" loading="lazy">'+
    '<span class="product-copy"><span class="ref">'+scent.number+' / '+families[scent.family]+'</span>'+
    '<span class="product-name">'+scent.name+'</span><span class="product-reading">'+scent.reading+'</span>'+
    '<span class="product-reading">'+scent.accord+'</span><span class="product-price">'+priceText(scent.volumes[0][1])+' 〜</span>'+
    '<span class="product-arrow" aria-hidden="true">↗</span></span></button>'
  ).join("") : '<p class="empty">該当する香りがありません。別の素材名を入力するか、絞り込みを解除してください。</p>';
}
search.addEventListener("input",renderList);
search.addEventListener("submit",event => event.preventDefault());
search.addEventListener("reset",event => {
  event.preventDefault();
  search.elements.query.value = "";
  search.elements.family.value = "";
  renderList();
});

function openRoute(fragment, origin) {
  if (!overlay.open) returnFocus = origin;
  history.pushState({plisOverlay:true},"",fragment);
  renderRoute();
}
function closeRoute() {
  if (history.state?.plisOverlay) {
    history.back();
  } else {
    history.replaceState(null,"",location.pathname + location.search);
    renderRoute();
  }
}
function renderRoute() {
  const route = location.hash;
  if (route === activeRoute) return;
  activeRoute = route;
  const scent = route.startsWith("#scent/") ? scentById.get(route.slice(7)) : null;
  if (!scent && route !== "#bag") {
    if (overlay.open) {
      overlay.close();
      if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
      returnFocus = null;
    }
    return;
  }
  if (scent) renderDetail(scent);
  else renderBag();
  if (!overlay.open) overlay.showModal();
  overlay.scrollTop = 0;
  overlayContent.querySelector("[data-close]").focus({preventScroll:true});
  syncBag();
}
function overlayBar(showBag) {
  return '<div class="overlay-bar"><button type="button" data-close><span aria-hidden="true">← </span>戻る</button>'+
    (showBag?'<button type="button" data-bag>バッグ <span class="bag-count">0</span></button>':'')+'</div>';
}
function renderDetail(scent) {
  overlayContent.innerHTML = overlayBar(true) +
    '<section class="portrait scent-light revealing"><img class="detail-image" src="'+asset(scent.id)+'" alt="'+scent.name+' のボトル" width="720" height="960">'+
    '<div class="dust" aria-hidden="true"></div><div><p class="edition">'+scent.number+' / '+families[scent.family]+'</p>'+
    '<h2 id="overlay-title">'+scent.name+'</h2><p class="sub">'+scent.reading+'</p></div></section>'+
    '<div class="detail-body"><p class="description">'+scent.description+'</p>'+
    '<h3>香りの移ろい</h3><div class="notes-choices" aria-label="香りの段階">'+phases.map((phase,index) =>
      '<button type="button" data-phase-pick="'+index+'">'+phaseLabels[index]+'</button>').join("")+
    '</div><div class="note-body" aria-live="polite"><strong></strong><p></p></div>'+
    '<fieldset class="buy-panel"><legend>容量を選ぶ</legend><div class="volume-set">'+scent.volumes.map(([volume],index) =>
      '<button type="button" data-volume="'+index+'">'+volume+' mL</button>').join("")+'</div>'+
    '<button type="button" class="buy" id="add-to-bag">バッグに入れる <span></span></button>'+
    '<p id="store-feedback" role="status"></p></fieldset></div>';
  const portrait = overlayContent.querySelector(".portrait");
  const notes = [...overlayContent.querySelectorAll("[data-phase-pick]")];
  const volumes = [...overlayContent.querySelectorAll("[data-volume]")];
  const add = overlayContent.querySelector("#add-to-bag");
  const feedback = overlayContent.querySelector("#store-feedback");
  let currentVolume = 0;
  function choosePhase(index) {
    portrait.dataset.phase = phases[index];
    dust(portrait.querySelector(".dust"),Number(scent.number) * 3 + index);
    notes.forEach((button,key) => button.setAttribute("aria-pressed",String(key === index)));
    overlayContent.querySelector(".note-body strong").textContent = scent.notes[index][0];
    overlayContent.querySelector(".note-body p").textContent = scent.notes[index][1];
  }
  function chooseVolume(index) {
    currentVolume = index;
    volumes.forEach((button,key) => button.setAttribute("aria-pressed",String(key === index)));
    const [volume,price] = scent.volumes[index];
    add.querySelector("span").textContent = volume+" mL · "+priceText(price);
    feedback.textContent = "";
  }
  setPalette(portrait,scent);
  choosePhase(0);
  chooseVolume(0);
  notes.forEach((button,index) => button.onclick = () => choosePhase(index));
  volumes.forEach((button,index) => button.onclick = () => chooseVolume(index));
  add.onclick = () => {
    const volume = scent.volumes[currentVolume][0];
    const key = scent.id + ":" + volume;
    const count = bag[key] || 0;
    if (count >= quantityLimit) {
      feedback.textContent = "この容量は9点まで追加できます。";
      return;
    }
    setQuantity(key,count+1);
    feedback.textContent = volume+" mLをバッグに追加しました。";
  };
}
function renderBag(focusItem) {
  const lines = Object.entries(bag).map(([key,count]) => {
    const [id,volume] = key.split(":");
    const scent = scentById.get(id);
    const price = scent.volumes.find(([size]) => String(size) === volume)[1];
    return {key,count,volume,scent,price};
  });
  const subtotal = lines.reduce((sum,line) => sum + line.price * line.count,0);
  const shipping = subtotal && subtotal < 22000 ? 660 : 0;
  overlayContent.innerHTML = overlayBar(false)+'<section class="bag-body"><p class="edition">SHOPPING BAG</p><h2 id="overlay-title">バッグ</h2>'+
    (lines.length ? lines.map(({key,count,volume,scent,price}) =>
      '<article class="bag-line" data-line="'+key+'"><img src="'+asset(scent.id)+'" alt="">'+
      '<div><h3>'+scent.name+'</h3><p>'+volume+' mL · '+priceText(price)+'</p>'+
      '<div class="bag-actions"><button type="button" data-adjust="-1" aria-label="'+scent.name+' '+volume+' mLを1点減らす" '+(count===1?'disabled':'')+'>−</button>'+
      '<span aria-label="数量">'+count+'</span><button type="button" data-adjust="1" aria-label="'+scent.name+' '+volume+' mLを1点増やす" '+(count===quantityLimit?'disabled':'')+'>＋</button>'+
      '<button type="button" data-adjust="0" aria-label="'+scent.name+' '+volume+' mLを削除">削除</button></div></div></article>'
    ).join("")+'<div class="bag-summary" aria-live="polite"><p>商品小計 <strong>'+priceText(subtotal)+'</strong></p>'+
    '<p>デモ配送料 <strong>'+priceText(shipping)+'</strong></p><p>合計 <strong>'+priceText(subtotal+shipping)+'</strong></p><small>架空のショップです。注文受付・決済はありません。</small></div>' :
    '<p class="bag-empty">バッグは空です。</p><button type="button" class="buy" data-close>香りの閲覧に戻る</button>')+'</section>';
  overlayContent.querySelectorAll(".bag-line").forEach((row,index) => {
    row.onclick = event => {
      const button = event.target.closest("[data-adjust]");
      if (!button || button.disabled) return;
      const key = lines[index].key;
      const adjustment = Number(button.dataset.adjust);
      setQuantity(key,adjustment === 0 ? 0 : bag[key] + adjustment);
      renderBag({index,adjustment});
    };
  });
  if (focusItem) {
    const rows = overlayContent.querySelectorAll(".bag-line");
    const row = rows[Math.min(rows.length-1,focusItem.index)];
    const control = row?.querySelector('[data-adjust="'+focusItem.adjustment+'"]:enabled') || row?.querySelector("[data-adjust]:enabled");
    (control || overlayContent.querySelector("[data-close]")).focus({preventScroll:true});
  }
}

let press;
let cancelledButton;
function clearPress(cancelled) {
  if (!press) return;
  delete press.button.dataset.pressed;
  cancelledButton = cancelled ? press.button : null;
  press = undefined;
}
document.addEventListener("pointerdown",event => {
  if (!event.isPrimary || event.button !== 0) return;
  clearPress(false);
  cancelledButton = null;
  const button = event.target.closest("button:enabled");
  if (!button) return;
  press = {button,id:event.pointerId,x:event.clientX,y:event.clientY};
  button.dataset.pressed = "";
},true);
document.addEventListener("pointermove",event => {
  if (press?.id === event.pointerId && Math.hypot(event.clientX-press.x,event.clientY-press.y) >= 10) clearPress(true);
},true);
document.addEventListener("pointerup",event => {if (press?.id === event.pointerId) clearPress(false);},true);
document.addEventListener("pointercancel",event => {if (press?.id === event.pointerId) clearPress(true);},true);
document.addEventListener("click",event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (event.detail > 0 && cancelledButton === button) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
},true);
document.addEventListener("click",event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.matches("[data-close]")) closeRoute();
  else if (button.matches("[data-bag]")) openRoute("#bag",button);
  else if (button.dataset.product) openRoute("#scent/"+button.dataset.product,button);
  else if (button.dataset.light) switchHero(scentById.get(button.dataset.light));
});
overlay.addEventListener("cancel",event => {
  event.preventDefault();
  closeRoute();
});
addEventListener("hashchange",renderRoute);
dust(hero.querySelector(".dust"),1);
renderList();
syncBag();
renderRoute();
