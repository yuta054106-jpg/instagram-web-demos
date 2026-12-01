const byId=new Map(projects.map(item=>[item.id,item]));
const asset=id=>"assets/"+id+".webp";
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const home=document.querySelector("#home");
const screen=document.querySelector("#screen");
const nav=document.querySelector("#nav-dialog");
const shardLayer=document.querySelector("#shards");
const navButton=document.querySelector("#open-nav");
const field=document.querySelector("#field");
const world=document.querySelector("#world");
const category=document.querySelector("#category");
const stageWidth=620,stageHeight=475;
let mode="field";
let offsetX=0,offsetY=0;
let drag,glide=0,fieldWasDragged=false;
let activeRoute;
let leavingScroll=0,leavingControl=null;
let lastTransition=0;
let contactStep="edit";
const draft={name:"",email:"",kind:"brand",budget:"",message:""};

function currentWorks() {
  return projects.filter(item=>!category.value || item.category===category.value);
}
function bindPosition(node,x,y) {
  node.style.left=x+"px";
  node.style.top=y+"px";
}
function renderWorks() {
  const visible=currentWorks();
  document.querySelector("#work-count").textContent=visible.length+" / "+projects.length+"作品";
  document.querySelector("#list-view").innerHTML=visible.map(item=>
    '<button class="list-item" type="button" data-route="work/'+item.id+'"><span>'+item.number+'</span>'+
    '<span><strong>'+item.name+'</strong><small>'+categories[item.category]+'</small></span>'+
    '<img src="'+asset(item.id)+'" width="700" height="875" loading="lazy" alt=""></button>'
  ).join("");
  const tiles=document.createDocumentFragment();
  for(const y of [-1,0,1]) for(const x of [-1,0,1]) {
    const tile=document.createElement("div");
    tile.className="world-tile";
    tile.setAttribute("aria-hidden","true");
    bindPosition(tile,x*stageWidth,y*stageHeight);
    for(const item of visible) {
      const poster=document.createElement("button");
      poster.type="button";
      poster.className="work-piece";
      poster.tabIndex=-1;
      poster.dataset.route="work/"+item.id;
      const [pieceX,pieceY,angle]=item.position;
      bindPosition(poster,pieceX,pieceY);
      poster.style.rotate=angle+"deg";
      poster.innerHTML='<img src="'+asset(item.id)+'" loading="lazy" width="700" height="875" alt="" draggable="false"><span>'+item.number+' / '+item.name+'</span>';
      tile.append(poster);
    }
    tiles.append(tile);
  }
  world.replaceChildren(tiles);
  if(category.value) centerField();
}
function wrap(value,span) {
  return ((value%span)+span)%span;
}
function paintField() {
  const x=wrap(offsetX,stageWidth)-stageWidth;
  const y=wrap(offsetY,stageHeight)-stageHeight;
  world.style.transform="translate3d("+x+"px,"+y+"px,0)";
}
function stopGlide() {
  if(glide) cancelAnimationFrame(glide);
  glide=0;
}
function centerField() {
  stopGlide();
  if(category.value) {
    const point=currentWorks()[0].position;
    offsetX=(field.clientWidth-148)*.5-point[0];
    offsetY=(field.clientHeight-121)*.5-point[1];
  } else {offsetX=0;offsetY=0;}
  paintField();
}
function changeMode(next) {
  mode=next;
  stopGlide();
  document.querySelector("#field-view").hidden=mode!=="field";
  document.querySelector("#list-view").hidden=mode!=="list";
  for(const button of document.querySelectorAll("[data-mode]")) button.setAttribute("aria-pressed",String(button.dataset.mode===mode));
  if(mode==="field" && category.value) centerField();
}
const panVectors={left:[112,0],right:[-112,0],up:[0,94],down:[0,-94]};
function pan(direction) {
  stopGlide();
  const [dx,dy]=panVectors[direction];
  offsetX+=dx;offsetY+=dy;
  paintField();
}
field.addEventListener("keydown",event=>{
  const direction=event.key.toLowerCase().replace(/^arrow/,"");
  if(!panVectors[direction] || event.key.indexOf("Arrow")!==0) return;
  event.preventDefault();
  pan(direction);
});
field.addEventListener("pointerdown",event=>{
  if(!event.isPrimary || event.button!==0) return;
  stopGlide();
  fieldWasDragged=false;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,baseX:offsetX,baseY:offsetY,lastX:event.clientX,lastY:event.clientY,vx:0,vy:0,at:performance.now(),started:false};
});
field.addEventListener("pointermove",event=>{
  if(drag?.id!==event.pointerId) return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(!drag.started) {
    if(Math.hypot(dx,dy)<7) return;
    drag.started=true;
    fieldWasDragged=true;
    field.setPointerCapture(event.pointerId);
  }
  const now=performance.now();
  const dt=Math.max(12,now-drag.at);
  drag.vx=Math.max(-24,Math.min(24,(event.clientX-drag.lastX)*16/dt));
  drag.vy=Math.max(-24,Math.min(24,(event.clientY-drag.lastY)*16/dt));
  drag.lastX=event.clientX;drag.lastY=event.clientY;drag.at=now;
  offsetX=drag.baseX+dx;offsetY=drag.baseY+dy;
  paintField();
});
function finishField(event,momentum) {
  if(drag?.id!==event.pointerId) return;
  const running=drag;
  drag=undefined;
  if(!momentum || !running.started || reduce.matches || performance.now()-running.at>95) return;
  let {vx,vy}=running;
  function step() {
    vx*=.86;vy*=.86;
    offsetX+=vx;offsetY+=vy;
    paintField();
    glide=Math.hypot(vx,vy)>.5?requestAnimationFrame(step):0;
  }
  glide=requestAnimationFrame(step);
}
field.addEventListener("pointerup",event=>finishField(event,true));
field.addEventListener("pointercancel",event=>finishField(event,false));
field.addEventListener("lostpointercapture",event=>{if(event.target===field) finishField(event,false);});
field.addEventListener("click",event=>{
  if(fieldWasDragged && event.detail>0) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
},true);
category.insertAdjacentHTML("beforeend",Object.entries(categories).map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join(""));
category.onchange=()=>{renderWorks();if(!category.value)centerField();};

const pad=document.querySelector("#type-pad");
const canvas=document.querySelector("#ink");
const ctx=canvas.getContext("2d");
let inkPointer,markCount=0;
let lastMark=null;
function sizeCanvas() {
  const width=pad.clientWidth,height=pad.clientHeight;
  if(!width || !height) return;
  const dpr=Math.min(2,devicePixelRatio||1);
  if(canvas.width===Math.round(width*dpr) && canvas.height===Math.round(height*dpr)) return;
  canvas.width=Math.round(width*dpr);
  canvas.height=Math.round(height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
new ResizeObserver(sizeCanvas).observe(pad);
function putInk(x,y,old) {
  const colors=["#2933d2","#e9432d","#161616"];
  ctx.globalAlpha=.85;
  ctx.strokeStyle=colors[Math.floor(markCount/7)%colors.length];
  ctx.lineWidth=3+(markCount%6);
  ctx.lineCap="round";
  ctx.beginPath();
  ctx.moveTo(old?.x ?? x-.5,old?.y ?? y);
  ctx.lineTo(x,y);
  ctx.stroke();
  ctx.fillStyle=ctx.strokeStyle;
  for(let i=0;i<4;i++) {
    const angle=(markCount*2.39+i*1.7);
    const distance=6+((markCount+i*3)%16);
    ctx.fillRect(x+Math.sin(angle)*distance,y+Math.cos(angle)*distance,2+i%2,2+i%2);
  }
  markCount++;
}
function trackInk(event) {
  const bounds=pad.getBoundingClientRect();
  const x=event.clientX-bounds.left,y=event.clientY-bounds.top;
  if(lastMark && Math.hypot(x-lastMark.x,y-lastMark.y)<2) return;
  putInk(x,y,lastMark);
  lastMark={x,y};
  if(reduce.matches) return;
  const ratio=Math.max(-.5,Math.min(.5,x/bounds.width-.5));
  pad.style.setProperty("--dx",(14+ratio*21)+"px");
  pad.style.setProperty("--dy",Math.round((y/bounds.height-.5)*18)+"px");
  pad.style.setProperty("--sx",(1+Math.abs(ratio)*.2).toFixed(3));
  pad.style.setProperty("--twist",(ratio*20)+"deg");
}
function stopInk(event) {
  if(event.pointerId!==inkPointer) return;
  inkPointer=undefined;lastMark=null;
  for(const name of ["--dx","--dy","--sx","--twist"]) pad.style.removeProperty(name);
}
pad.addEventListener("pointerdown",event=>{
  if(!event.isPrimary || event.button!==0) return;
  inkPointer=event.pointerId;lastMark=null;trackInk(event);
});
pad.addEventListener("pointermove",event=>{if(event.pointerId===inkPointer) trackInk(event);});
pad.addEventListener("pointercancel",stopInk);
pad.addEventListener("pointerup",stopInk);
pad.addEventListener("pointerleave",stopInk);
function clearInk(){ctx.clearRect(0,0,canvas.width,canvas.height);markCount=0;}

function revealShards(img,title) {
  const sequence=++lastTransition;
  shardLayer.replaceChildren();
  if(reduce.matches || !img) return;
  const fragment=document.createDocumentFragment();
  for(let i=0;i<6;i++) {
    const piece=document.createElement("div");
    piece.className="shard";
    const x=i%2,y=Math.floor(i/2);
    piece.style.setProperty("--ix",x);
    piece.style.setProperty("--iy",y);
    piece.style.setProperty("--cx",x===0?-1:1);
    piece.style.setProperty("--cy",y===0?-1:1);
    piece.style.setProperty("--angle",(x===0?-10:10)+"deg");
    piece.style.animationDelay=(i*14)+"ms";
    const image=document.createElement("img");
    image.src=img.getAttribute("src");image.alt="";
    const text=document.createElement("span");
    text.textContent=title;
    piece.append(image,text);
    fragment.append(piece);
  }
  shardLayer.append(fragment);
  setTimeout(()=>{if(sequence===lastTransition) shardLayer.replaceChildren();},640);
}
function closeNav(restore=true) {
  if(nav.open) nav.close();
  if(restore) navButton.focus({preventScroll:true});
}
function openNav() {
  nav.showModal();
  nav.querySelector("[data-nav-close]").focus({preventScroll:true});
}
nav.addEventListener("cancel",event=>{event.preventDefault();closeNav();});

function decodeRoute() {
  const raw=location.hash.slice(1);
  if(raw==="works" || raw==="studio" || raw==="contact") return raw;
  if(raw.startsWith("work/") && byId.has(raw.slice(5))) return raw;
  return "top";
}
function isHome(route){return route==="top" || route==="works" || route==="studio";}
function setRoute(next,animate=true,restore=false) {
  const current=activeRoute;
  if(animate && current!==next) {
    const old=isHome(current)?home:screen;
    revealShards(old.querySelector("[data-transition-source]") || home.querySelector("[data-transition-source]"),
      old.querySelector("h1")?.textContent.trim() || "BREAK THE GRID");
  }
  activeRoute=next;
  closeNav(false);
  home.hidden=!isHome(next);
  screen.hidden=isHome(next);
  if(isHome(next)) {
    if(restore && !isHome(current) && leavingControl?.isConnected) {
      scrollTo(0,leavingScroll);
      leavingControl.focus({preventScroll:true});
    } else if(next==="top") scrollTo(0,0);
    else {
      const section=document.getElementById(next);
      section.scrollIntoView({block:"start"});
      section.querySelector("h2").focus({preventScroll:true});
    }
    document.title="BREAK THE GRID — 触れるポートフォリオ";
    if(!isHome(current) && current) screen.replaceChildren();
    return;
  }
  if(next==="contact") renderContact();
  else renderCase(byId.get(next.slice(5)));
  scrollTo(0,0);
  screen.querySelector("h1").focus({preventScroll:true});
}
function go(next,source) {
  if(isHome(activeRoute) && !isHome(next)) {
    leavingScroll=scrollY;
    leavingControl=source.closest("#nav-dialog")?navButton:source;
  }
  if(next==="contact" && activeRoute!=="contact" && contactStep==="done") contactStep="edit";
  if(next!==activeRoute) history.pushState(null,"","#"+next);
  setRoute(next);
}
addEventListener("hashchange",()=>setRoute(decodeRoute(),true,true));

function renderCase(item) {
  document.title=item.name+" | BREAK THE GRID";
  screen.innerHTML='<article class="case" data-type="'+item.type+'" data-effect="'+item.effect+'">'+
    '<header class="case-head"><a class="back" href="#works" data-route="works">← 作品へ</a>'+
    '<p class="case-meta">'+item.number+' / '+categories[item.category]+'</p><h1 class="case-title" tabindex="-1">'+item.name+'</h1><p>架空の制作実績</p></header>'+
    '<figure class="case-art"><img src="'+asset(item.id)+'" width="700" height="875" alt="'+item.name+' の完成ビジュアル" data-transition-source></figure>'+
    '<section class="case-body"><dl class="case-copy">'+[
      ["制作背景",item.background],["課題",item.problem],["コンセプト",item.idea],["制作過程",item.process],["完成デザイン",item.result]
    ].map(([key,value])=>'<div><dt>'+key+'</dt><dd>'+value+'</dd></div>').join("")+'</dl>'+
    '<h2>初稿と完成を比べる</h2><p class="small">左は初稿の構図を再現した比較用の図、右は制作ビジュアルです。</p>'+
    '<div class="comparator"><div class="compare-stage" role="img" aria-label="'+item.name+'の初稿と完成の比較"><div class="before-board" data-sketch="'+item.category+'" aria-hidden="true"><b class="sketch-shape"></b><span class="before-tag">'+item.before+'</span><strong>'+item.name+'</strong><i></i><i></i></div>'+
    '<img src="'+asset(item.id)+'" alt="" aria-hidden="true"><span class="cut-line" aria-hidden="true"></span></div>'+
    '<div class="compare-labels" aria-hidden="true"><span>初稿</span><span>完成</span></div>'+
    '<input class="compare-slider" type="range" min="0" max="100" value="50" aria-label="初稿の表示割合"></div>'+
    '<a class="cta" href="#contact" data-route="contact">制作について相談する <span aria-hidden="true">↗</span></a></section></article>';
  const card=screen.querySelector(".case");
  card.style.setProperty("--case-bg",item.bg);
  card.style.setProperty("--case-ink",item.ink);
  card.style.setProperty("--case-accent",item.accent);
  const range=screen.querySelector(".compare-slider");
  const box=screen.querySelector(".comparator");
  function showSplit() {
    box.style.setProperty("--cut",range.value+"%");
    range.setAttribute("aria-valuetext","初稿 "+range.value+"％、完成 "+(100-range.value)+"％");
  }
  range.oninput=showSplit;
  showSplit();
}
function renderContact() {
  document.title="制作の相談 | BREAK THE GRID";
  const titles={edit:"制作の相談",review:"内容を確認",done:"模擬送信完了"};
  const title=titles[contactStep];
  screen.innerHTML='<section class="contact"><a class="back" href="#studio" data-route="studio">← スタジオへ</a>'+
    '<h1 tabindex="-1">'+title+'</h1><p class="small">架空の相談フォーム。内容はこのタブの中だけで扱います。</p>'+
    (contactStep==="edit"?'<form id="contact-form"><label>お名前または呼び名<input name="name" required maxlength="50" autocomplete="off" placeholder="例：デモ担当"></label>'+
      '<label>メールアドレス<input name="email" type="email" required maxlength="90" autocomplete="off" placeholder="demo@example.test"></label>'+
      '<label>依頼の種類<select name="kind"><option value="brand">ブランド・グラフィック</option><option value="web">Webの設計・実装</option><option value="direction">アートディレクション</option><option value="other">その他</option></select></label>'+
      '<label>予算の目安<select name="budget"><option value="">未定</option><option>20〜40万円</option><option>40〜80万円</option><option>80万円以上</option></select></label>'+
      '<label>相談内容<textarea name="message" required minlength="8" maxlength="800" placeholder="目的と見せたい相手を教えてください"></textarea></label>'+
      '<div class="form-actions"><button class="primary" type="submit">内容を確認</button></div></form>':
      contactStep==="review"?'<dl class="review-list"><div><dt>呼び名</dt><dd data-copy="name"></dd></div><div><dt>メール</dt><dd data-copy="email"></dd></div>'+
      '<div><dt>依頼</dt><dd data-copy="kind"></dd></div><div><dt>予算</dt><dd data-copy="budget"></dd></div><div><dt>相談内容</dt><dd data-copy="message"></dd></div></dl>'+
      '<div class="form-actions"><button type="button" data-contact="edit">修正する</button><button class="primary" type="button" data-contact="done">模擬送信する</button></div>':
      '<p>デモ操作が完了しました。外部への送信はありません。</p><div class="form-actions"><button class="primary" type="button" data-contact="edit">別の相談を試す</button></div>')+'</section>';
  if(contactStep==="edit") {
    const form=screen.querySelector("#contact-form");
    for(const [key,value] of Object.entries(draft)) form.elements[key].value=value;
    form.addEventListener("input",event=>{
      if(event.target.name in draft) draft[event.target.name]=event.target.value;
      if(event.target.name==="message") event.target.setCustomValidity("");
    });
    form.onsubmit=event=>{
      event.preventDefault();
      for(const fieldName of ["name","message"]) form.elements[fieldName].value=form.elements[fieldName].value.trim();
      const message=form.elements.message;
      message.setCustomValidity(message.value.length<8?"相談内容は8文字以上で入力してください。":"");
      if(!form.reportValidity()) return;
      Object.assign(draft,Object.fromEntries(new FormData(form)));
      updateContact("review");
    };
  } else if(contactStep==="review") {
    const kindNames={brand:"ブランド・グラフィック",web:"Webの設計・実装",direction:"アートディレクション",other:"その他"};
    for(const element of screen.querySelectorAll("[data-copy]")) {
      const key=element.dataset.copy;
      element.textContent=key==="kind"?kindNames[draft.kind]:draft[key] || "未定";
    }
  }
}
function updateContact(step) {
  if(step==="done") {
    if(contactStep!=="review") return;
    Object.assign(draft,{name:"",email:"",kind:"brand",budget:"",message:""});
  }
  contactStep=step;
  renderContact();
  scrollTo(0,0);
  screen.querySelector("h1").focus({preventScroll:true});
}

let press;
let cancelledClick;
let handledFieldControl;
function releasePress(cancel) {
  if(!press) return;
  delete press.element.dataset.pressed;
  cancelledClick=cancel?press.element:null;
  press=undefined;
}
document.addEventListener("pointerdown",event=>{
  if(!event.isPrimary || event.button!==0) return;
  releasePress(false);
  cancelledClick=null;
  handledFieldControl=null;
  const element=event.target.closest("button:enabled,a[data-route]");
  if(!element) return;
  press={element,id:event.pointerId,x:event.clientX,y:event.clientY};
  element.dataset.pressed="";
},true);
document.addEventListener("pointermove",event=>{
  if(press?.id===event.pointerId && Math.hypot(event.clientX-press.x,event.clientY-press.y)>=9) releasePress(true);
},true);
document.addEventListener("pointerup",event=>{
  if(press?.id!==event.pointerId) return;
  const button=press.element;
  releasePress(false);
  // A native touch sequence immediately after a drag can omit the click event.
  if(event.pointerType!=="touch" || !button.contains(event.target) || !button.closest(".field-tools")) return;
  handledFieldControl=button;
  if(button.dataset.pan) pan(button.dataset.pan);
  else centerField();
},true);
document.addEventListener("pointercancel",event=>{if(press?.id===event.pointerId)releasePress(true);},true);
document.addEventListener("click",event=>{
  const element=event.target.closest("a[data-route],button:enabled");
  if(!element) return;
  if(event.detail>0 && (cancelledClick===element || handledFieldControl===element)) {event.preventDefault();return;}
  const action=element.dataset;
  if(element===navButton) openNav();
  else if(action.route) {event.preventDefault();go(action.route,element);}
  else if(action.mode) changeMode(action.mode);
  else if(action.pan) pan(action.pan);
  else if("recenter" in action) centerField();
  else if("navClose" in action) closeNav();
  else if("clearInk" in action) clearInk();
  else if(action.contact) updateContact(action.contact);
});

renderWorks();
centerField();
setRoute(decodeRoute(),false);
