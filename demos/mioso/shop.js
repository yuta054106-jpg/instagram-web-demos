const featured=document.querySelector("#featured");
const productList=document.querySelector("#product-list");
const panel=document.querySelector("#panel"),panelContent=document.querySelector("#panel-content");
const byId=new Map(products.map(p=>[p.id,p]));
const money=value=>"¥"+value.toLocaleString("ja-JP");
const storage="mioso-bag-v1";
const bag=new Map();
let current=0,mode="water",panelMode="",origin=null;
try {
  const saved=JSON.parse(localStorage.getItem(storage)||"[]");
  if(Array.isArray(saved)) for(const [id,n] of saved) if(byId.has(id)&&Number.isInteger(n)&&n>0&&n<=9) bag.set(id,n);
} catch { /* empty cart */ }
function saveBag() {
  document.querySelector("#bag-count").textContent=[...bag.values()].reduce((a,b)=>a+b,0);
  try{localStorage.setItem(storage,JSON.stringify([...bag]));}catch{ /* keep tab cart */ }
}
function chooseProduct(index) {
  current=(index+products.length)%products.length;
  const item=products[current];
  featured.innerHTML='<button class="feature-detail" type="button" data-details="'+item.id+'"><strong>'+item.name+'</strong></button><span>'+String(current+1).padStart(2,"0")+' / 08</span>';
  waterStudio.choose(item);
}
productList.innerHTML=products.map(item=>'<button class="product-row" type="button" data-details="'+item.id+'"><i aria-hidden="true"></i>'+
  '<span><strong>'+item.name+'</strong><small>'+item.kind+' · '+item.size+'</small></span><span>'+money(item.price)+' ↗</span></button>').join("");
for(const row of productList.querySelectorAll(".product-row")) row.querySelector("i").style.background=byId.get(row.dataset.details).swatch;
function panelHtml(mode,body,source=null) {
  if(!panel.open)origin=source;
  panelMode=mode;
  panelContent.innerHTML='<div class="panel-bar"><button type="button" data-close>← 戻る</button><span>MIŌSŌ</span></div>'+body;
  if(!panel.open){panel.showModal();waterStudio.cover(true);}
  panel.scrollTop=0;
  panelContent.querySelector("#panel-title").focus({preventScroll:true});
}
function closePanel() {
  panel.close();panelMode="";waterStudio.cover(false);
  if(origin?.isConnected)origin.focus({preventScroll:true});
  origin=null;
}
panel.addEventListener("cancel",event=>{event.preventDefault();closePanel();});
function showDetails(item,source){
  panelHtml("detail",'<section class="panel-body"><p class="eyebrow">'+item.kind+'</p><h2 id="panel-title" tabindex="-1">'+item.name+'</h2>'+
    '<p>'+item.desc+'</p><dl><div><dt>内容量と価格</dt><dd>'+item.size+' · '+money(item.price)+'</dd></div>'+
    '<div><dt>主な成分例</dt><dd>'+item.ingredients+'</dd></div><div><dt>使用方法</dt><dd>'+item.use+'</dd></div></dl>'+
    '<div class="action-row"><button type="button" class="quiet" data-preview="'+item.id+'">3Dで見る</button><button type="button" class="primary" data-add="'+item.id+'">バッグへ</button></div>'+
    '<p id="bag-notice" role="status"></p><button type="button" class="quiet" data-bag>バッグを確認</button></section>',source);
}
function total(){
  return [...bag].reduce((sum,[id,count])=>sum+byId.get(id).price*count,0);
}
function showBag(source) {
  const rows=[...bag].map(([id,count])=>'<article class="bag-line" data-line="'+id+'"><p>'+byId.get(id).name+' · '+money(byId.get(id).price)+'</p>'+
    '<div class="action-row"><button class="quiet" type="button" data-qty="-1" aria-label="1点減らす" '+(count===1?'disabled':'')+'>−</button>'+
    '<span>'+count+'点</span><button class="quiet" type="button" data-qty="1" aria-label="1点増やす" '+(count===9?'disabled':'')+'>＋</button>'+
    '<button class="quiet" type="button" data-qty="0">削除</button></div></article>').join("");
  panelHtml("bag",'<section class="panel-body"><p class="eyebrow">購入デモ</p><h2 id="panel-title" tabindex="-1">バッグ</h2>'+
    (rows?rows+'<p><strong>商品小計 '+money(total())+'</strong></p><button class="primary" type="button" data-checkout>模擬購入へ</button>':'<p>バッグは空です。</p>')+'</section>',source);
}
function showCheckout(){
  panelHtml("confirm",'<section class="panel-body"><p class="eyebrow">購入デモ</p><h2 id="panel-title" tabindex="-1">模擬購入の確認</h2>'+
    '<dl>'+[...bag].map(([id,count])=>'<div><dt>'+byId.get(id).name+'</dt><dd>'+count+'点 · '+money(byId.get(id).price*count)+'</dd></div>').join("")+'</dl>'+
    '<p><strong>商品小計 '+money(total())+'</strong></p><p>架空の購入です。決済や連絡先の入力はありません。</p><div class="action-row">'+
    '<button class="quiet" type="button" data-bag>バッグへ戻る</button><button class="primary" type="button" data-confirm>模擬購入を確定</button></div></section>');
}
function finishCheckout(){
  if(panelMode!=="confirm"||!bag.size)return;
  bag.clear();saveBag();
  panelHtml("done",'<section class="panel-body"><p class="eyebrow">購入デモ</p><h2 id="panel-title" tabindex="-1">模擬購入が完了</h2>'+
    '<p>購入フローを試せました。支払いや注文の送信はありません。</p><button class="quiet" type="button" data-close>商品に戻る</button></section>');
}
function changeMode(target) {
  mode=target;
  for(const button of document.querySelectorAll("[data-mode]")) button.setAttribute("aria-pressed",String(button.dataset.mode===mode));
  document.querySelector("#scene-help").textContent=mode==="water"?
    "横になぞって水を動かします。縦に指を動かすとページをスクロールできます。":
    "横へドラッグして一周。斜めに動かすと少し傾きます。縦の動きはページをスクロールします。";
}
document.querySelector("#quiz-form").onsubmit=event=>{
  event.preventDefault();
  const {feel,finish}=Object.fromEntries(new FormData(event.currentTarget));
  const result=byId.get(feel==="dry"?(finish==="rich"?"tsukishiro":"nagi"):(finish==="rich"?"ushio":"suimyaku"));
  document.querySelector("#quiz-result").innerHTML='<p><strong>'+result.name+'</strong> · '+result.desc+'</p>'+
    '<button class="quiet" type="button" data-details="'+result.id+'">商品を見る</button>';
};
document.querySelector("#quality").onchange=event=>waterStudio.setQuality(event.target.value);
document.querySelector("#sample").onclick=async event=>{
  const button=event.currentTarget;
  const result=document.querySelector("#sample-result");
  button.disabled=true;result.textContent="測定中…";
  const test=await waterStudio.measure();
  result.textContent=test.engine+" · "+test.fps.toFixed(1)+" fps · フレーム間隔 P95 "+test.p95.toFixed(1)+" ms";
  button.disabled=false;
};

let gesture;
function point(event) {
  const r=scene.getBoundingClientRect();
  return {x:clamp((event.clientX-r.left)/r.width),y:clamp(1-(event.clientY-r.top)/r.height)};
}
scene.addEventListener("pointerdown",event=>{
  if(!event.isPrimary || event.button!==0)return;
  gesture={id:event.pointerId,sx:event.clientX,sy:event.clientY,x:event.clientX,y:event.clientY,active:false,at:performance.now()};
  const p=point(event);
  waterStudio.drag(mode==="bottle");
  waterStudio.coordinate(p.x,p.y,mode==="water"?.48:0,0);
});
scene.addEventListener("pointermove",event=>{
  if(gesture?.id!==event.pointerId)return;
  const totalX=event.clientX-gesture.sx,totalY=event.clientY-gesture.sy;
  if(!gesture.active) {
    if(Math.abs(totalY)>9 && Math.abs(totalY)>Math.abs(totalX)*1.13)return;
    if(Math.abs(totalX)<6)return;
    gesture.active=true;
    scene.setPointerCapture(event.pointerId);
  }
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
  if(Math.hypot(dx,dy)<2)return;
  const p=point(event);
  if(mode==="bottle") {
    waterStudio.orbit(dx*.016,dy*.005,true);
    waterStudio.coordinate(p.x,p.y,0,0);
  } else waterStudio.coordinate(p.x,p.y,.26,dx||1);
  gesture.x=event.clientX;gesture.y=event.clientY;gesture.at=performance.now();
});
function endDrag(event,cancel) {
  if(gesture?.id!==event.pointerId)return;
  if(cancel||performance.now()-gesture.at>110)waterStudio.orbit(0,0,false);
  gesture=undefined;
  waterStudio.drag(false);
}
scene.addEventListener("pointerup",event=>endDrag(event,false));
scene.addEventListener("pointercancel",event=>endDrag(event,true));
scene.addEventListener("lostpointercapture",event=>{if(event.target===scene)endDrag(event,true);});

let press;
let cancelled;
function release(cancel) {
  if(!press)return;
  delete press.button.dataset.pressed;
  cancelled=cancel?press.button:null;press=undefined;
}
document.addEventListener("pointerdown",event=>{
  if(!event.isPrimary||event.button!==0)return;
  release(false);cancelled=null;
  const button=event.target.closest("button:enabled");
  if(!button)return;
  press={button,id:event.pointerId,x:event.clientX,y:event.clientY};
  button.dataset.pressed="";
},true);
document.addEventListener("pointermove",event=>{
  if(press?.id===event.pointerId&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>10)release(true);
},true);
document.addEventListener("pointercancel",event=>{if(press?.id===event.pointerId)release(true);},true);
document.addEventListener("pointerup",event=>{if(press?.id===event.pointerId)release(false);},true);
document.addEventListener("click",event=>{
  const button=event.target.closest("button:enabled");
  if(!button||(event.detail>0&&cancelled===button))return;
  const a=button.dataset;
  if(a.step)chooseProduct(current+Number(a.step));
  else if(a.mode)changeMode(a.mode);
  else if(a.rotate)waterStudio.orbit(Number(a.rotate)*Math.PI/180,0,false);
  else if(button.id==="drop")waterStudio.dropPair();
  else if(button.id==="bag-toggle"||"bag" in a)showBag(button);
  else if(a.details)showDetails(byId.get(a.details),button);
  else if(a.preview) {
    chooseProduct(products.findIndex(p=>p.id===a.preview));
    closePanel();
    document.querySelector("#atelier").scrollIntoView({block:"start"});
    featured.querySelector("button").focus({preventScroll:true});
  } else if(a.add) {
    const prev=bag.get(a.add)||0;
    if(prev<9)bag.set(a.add,prev+1);
    saveBag();
    panelContent.querySelector("#bag-notice").textContent=prev<9?"バッグに追加しました。":"この商品は9点までです。";
  } else if(a.qty) {
    const id=button.closest("[data-line]").dataset.line,count=Number(a.qty);
    if(!count)bag.delete(id);
    else bag.set(id,clamp(bag.get(id)+count,1,9));
    saveBag();showBag();
    const row=panelContent.querySelector('[data-line="'+id+'"]');
    row?.querySelector("button:enabled")?.focus({preventScroll:true});
  } else if("checkout" in a)showCheckout();
  else if("confirm" in a)finishCheckout();
  else if("close" in a) {
    if(panelMode==="confirm")showBag();
    else closePanel();
  }
});
saveBag();chooseProduct(0);
