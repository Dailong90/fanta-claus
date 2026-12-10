"use strict";

const people = window.FANTA_ROSTER.filter(person =>
  /^[a-z0-9-]+$/.test(person.id) && /^[a-z0-9-]+\.png$/.test(person.avatar) &&
  typeof person.first === "string" && typeof person.last === "string"
).map(person => ({...person})).sort((a,b)=>a.last.localeCompare(b.last,"it")||a.first.localeCompare(b.first,"it"));
const byId = new Map(people.map(person=>[person.id,person]));
const maximum = 7;
let members = ["diana","mario","veronica"];
let captain = null;
let mode = "members";
let confirmed = false;
const storageKey = "fanta-claus:album-prototype:v3";
let feedbackTimer;
let pointerAction = null;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const roster = document.querySelector("#roster");
const cast = document.querySelector("#cast");
const formation = document.querySelector("#formation");
const captainButton = document.querySelector("#captain-button");
const $ = selector=>document.querySelector(selector);
const icon = name=>`<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const avatarPath = person=>`assets/avatars/${person.avatar}`;
const fullName = person=>`${person.first} ${person.last}`;
const escapeHTML = value=>String(value).replace(/[&<>"']/g,character=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[character]));
const isComplete = ()=>members.length===maximum&&members.includes(captain);

try{
  const saved=JSON.parse(localStorage.getItem(storageKey));
  if(saved&&Array.isArray(saved.members)&&saved.members.length<=maximum&&
    new Set(saved.members).size===saved.members.length&&saved.members.every(id=>byId.has(id))&&
    (saved.captain===null||saved.members.includes(saved.captain))){
    members=saved.members;captain=saved.captain;
    confirmed=saved.confirmed===true&&isComplete();
    if(confirmed)mode="confirmed";
  }
}catch{/* Unavailable or invalid browser storage leaves the initial preview intact. */}

function saveDraft(){
  try{localStorage.setItem(storageKey,JSON.stringify({members,captain,confirmed}));return true;}
  catch{return false;}
}

function notify(message){
  const feedback=$("#feedback");
  clearTimeout(feedbackTimer);
  feedback.textContent=message;
  feedback.classList.add("visible");
  feedbackTimer=setTimeout(()=>feedback.classList.remove("visible"),2400);
}

function renderRoster(focusId){
  const readOnly=mode==="confirmed";
  const visible=mode==="members"?people:people.filter(person=>members.includes(person.id));
  roster.classList.toggle("captain-mode",mode==="captain");
  roster.classList.toggle("review-mode",readOnly);
  roster.replaceChildren();
  $("#page-title").textContent=mode==="captain"?"Scegli il capitano.":mode==="confirmed"?"Squadra confermata.":"Scegli 7 colleghi.";
  $("#confirmed-mark").toggleAttribute("hidden",mode!=="confirmed");
  $("#selection-back").hidden=mode!=="captain";
  $("#team-title").hidden=!isComplete();
  for(const person of visible){
    const selected=members.includes(person.id);
    const isCaptain=captain===person.id;
    const button=document.createElement(readOnly?"article":"button");
    if(!readOnly)button.type="button";
    button.className=`person${selected?" selected":""}${isCaptain?" captain":""}`;
    button.dataset.person=person.id;
    if(!readOnly){
      button.setAttribute("aria-pressed",String(mode==="captain"?isCaptain:selected));
      button.disabled=mode==="members"&&!selected&&members.length>=maximum;
    }
    button.setAttribute("aria-label",readOnly?`${fullName(person)}${isCaptain?", capitano":""}`:`${mode==="captain"?isCaptain?"Capitano attuale:":"Nomina capitano":selected?"Rimuovi dalla squadra":"Aggiungi alla squadra"} ${fullName(person)}`);
    const status=mode==="captain"?(isCaptain?"Capitano":"Nomina capitano"):readOnly?(isCaptain?"Capitano":"In squadra"):selected?"In squadra":"Aggiungi";
    button.innerHTML=`<span class="portrait"><img src="${avatarPath(person)}" alt="" width="128" height="128" draggable="false"><span class="person-marker" aria-hidden="true">${isCaptain?"C":selected?icon("check"):icon("plus")}</span></span><span class="person-name">${escapeHTML(person.first)}<strong>${escapeHTML(person.last)}</strong></span><span class="person-state">${status}</span>`;
    roster.append(button);
  }
  if(focusId)roster.querySelector(`[data-person="${focusId}"]`)?.focus({preventScroll:true});
}

function renderFormation(){
  const dense=members.length>=4||(!captain&&members.length>=3);
  formation.classList.toggle("formation-dense",dense);
  const layout=dense?[
    {x:50,y:28,scale:1.05,tilt:-2},
    {x:18,y:30,scale:.82,tilt:-8},
    {x:82,y:30,scale:.82,tilt:8},
    {x:12,y:78,scale:.78,tilt:-7},
    {x:37,y:78,scale:.78,tilt:3},
    {x:63,y:78,scale:.78,tilt:-3},
    {x:88,y:78,scale:.78,tilt:7}
  ]:[
    {x:50,y:42,scale:1.12,tilt:-2},
    {x:25,y:57,scale:.98,tilt:-9},
    {x:76,y:57,scale:.98,tilt:8},
    {x:9,y:70,scale:.72,tilt:-14},
    {x:92,y:70,scale:.72,tilt:12},
    {x:37,y:77,scale:.76,tilt:-5},
    {x:66,y:77,scale:.76,tilt:6}
  ];
  const ordered=captain?[captain,...members.filter(id=>id!==captain)]:members.length<maximum?[null,...members]:[...members];
  const entries=Array.from({length:maximum},(_,index)=>ordered[index]||null);
  const existing=new Map([...cast.children].map(element=>[element.dataset.key,element]));
  const used=new Set();
  entries.forEach((id,index)=>{
    const key=id||`empty-${index}`;
    used.add(key);
    const person=id?byId.get(id):null;
    let node=existing.get(key);
    const isCaptain=id&&id===captain;
    if(!node){node=document.createElement("div");node.dataset.key=key;cast.append(node);}
    node.className=`cast-person${person?"":" empty"}${isCaptain?" captain":""}${!person&&index===0?" captain-empty":""}`;
    node.style.setProperty("--x",layout[index].x+"%");
    node.style.setProperty("--y",layout[index].y+"%");
    node.style.setProperty("--scale",layout[index].scale);
    node.style.setProperty("--tilt",layout[index].tilt+"deg");
    node.style.zIndex=String(isCaptain?8:index<3?5:3);
    node.innerHTML=person?`<span class="cast-portrait"><img src="${avatarPath(person)}" alt="" width="128" height="128"></span><span class="cast-name">${escapeHTML(person.first)}</span>${isCaptain?'<span class="cast-captain-seal">C</span>':""}`:`<span class="cast-portrait">${index===0?'<span class="empty-c">C</span>':icon("plus")}</span>${index===0?'<span class="empty-c-name">Capitano</span>':""}`;
  });
  for(const [key,element] of existing)if(!used.has(key))element.remove();
  $("#recap-count").innerHTML=`${members.length}<span>/${maximum}</span>`;
  $("#recap").setAttribute("aria-label",`Squadra di ${members.length} su ${maximum}`);
  const label=mode==="captain"?"Conferma squadra":mode==="confirmed"?"Modifica squadra":members.includes(captain)?"Modifica capitano":"Scegli capitano";
  $("#captain-button-text").textContent=label;
  captainButton.setAttribute("aria-label",label);
  captainButton.disabled=mode==="members"?members.length!==maximum:mode==="captain"?!isComplete():false;
}

function render(focusId){renderFormation();renderRoster(focusId);}

function animateIntoFormation(person,sourceRect){
  if(reducedMotion.matches||!sourceRect)return;
  const target=cast.querySelector(`[data-key="${person.id}"] img`);
  const destination=target?.getBoundingClientRect()||$("#recap").getBoundingClientRect();
  const visibleDestination=destination;
  const image=document.createElement("img");
  image.src=avatarPath(person);image.alt="";image.className="flying-portrait";
  const size=Math.max(50,Math.min(sourceRect.width,110));
  Object.assign(image.style,{left:sourceRect.left+sourceRect.width/2-size/2+"px",top:sourceRect.top+sourceRect.height/2-size/2+"px",width:size+"px",height:size+"px"});
  document.body.append(image);
  const dx=visibleDestination.left+visibleDestination.width/2-(sourceRect.left+sourceRect.width/2);
  const dy=visibleDestination.top+visibleDestination.height/2-(sourceRect.top+sourceRect.height/2);
  const animation=image.animate([{transform:"translate(0,0) scale(1) rotate(0deg)",opacity:1},{transform:`translate(${dx*.4}px,${dy*.25-55}px) scale(1.12) rotate(-12deg)`,opacity:1,offset:.4},{transform:`translate(${dx}px,${dy}px) scale(.5) rotate(6deg)`,opacity:0}],{duration:500,easing:"cubic-bezier(.2,.8,.2,1)"});
  animation.finished.finally(()=>image.remove());
  formation.classList.add("flash");setTimeout(()=>formation.classList.remove("flash"),600);
}

function toggleMember(id,sourceRect){
  const person=byId.get(id);if(!person)return;
  confirmed=false;
  const selected=members.includes(id);
  if(selected){members=members.filter(value=>value!==id);if(captain===id)captain=null;render(id);notify(`${person.first} rimosso dalla squadra.`);}
  else if(members.length<maximum){members.push(id);render(id);animateIntoFormation(person,sourceRect);notify(`${person.first} entra in squadra.`);}
  else notify("Sette colleghi in squadra. Rimuovine uno per cambiarlo.");
  saveDraft();
}

function nominate(id){
  if(mode!=="captain"||members.length!==maximum||!members.includes(id))return;
  if(captain===id)return;
  captain=id;
  confirmed=false;
  render(id);
  document.body.classList.add("captain-picked");
  setTimeout(()=>document.body.classList.remove("captain-picked"),700);
  saveDraft();
  notify(`${byId.get(id).first} è il capitano.`);
}

function goToMode(nextMode,focusTarget){
  if(nextMode==="captain"&&members.length!==maximum)return;
  clearTimeout(feedbackTimer);$("#feedback").classList.remove("visible");
  mode=nextMode;
  render();
  $("#collection").scrollIntoView({behavior:"instant",block:"start"});
  requestAnimationFrame(()=>{
    if(focusTarget)focusTarget.focus({preventScroll:true});
    else if(mode==="confirmed"){
      $("#page-title").setAttribute("tabindex","-1");$("#page-title").focus({preventScroll:true});
    }else roster.querySelector("button")?.focus({preventScroll:true});
  });
}

roster.addEventListener("click",event=>{
  const button=event.target.closest("[data-person]");if(!button||button.disabled)return;
  if(button.dataset.suppressClick==="true"){delete button.dataset.suppressClick;return;}
  const id=button.dataset.person;
  if(mode==="captain")nominate(id);else if(mode==="members")toggleMember(id,button.querySelector("img").getBoundingClientRect());
});
captainButton.addEventListener("click",()=>{
  if(captainButton.disabled)return;
  if(mode==="captain"){
    if(!isComplete())return;
    confirmed=true;
    if(!saveDraft()){confirmed=false;notify("Conferma non riuscita. Riprova.");return;}
    goToMode("confirmed");
  }else if(mode==="confirmed")goToMode("members");
  else goToMode("captain");
});
$("#selection-back").addEventListener("click",()=>goToMode("members",captainButton));
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&mode==="captain")goToMode("members",captainButton);});

function beginDrag(action,event){
  if(pointerAction!==action)return;
  action.dragging=true;
  action.button.classList.add("is-dragging");
  action.button.dataset.suppressClick="true";
  document.body.classList.add("drag-active");
  action.ghost=document.createElement("img");action.ghost.src=avatarPath(byId.get(action.id));action.ghost.alt="";action.ghost.className="drag-ghost";document.body.append(action.ghost);
  action.ghost.style.left=event.clientX+"px";action.ghost.style.top=event.clientY+"px";
  $(".commandbar").classList.add("drop-ready");
  $("#stage").classList.add("drop-ready");
  action.button.setPointerCapture?.(action.pointerId);
}

roster.addEventListener("pointerdown",event=>{
  if(mode!=="members"||event.button!==0)return;
  const button=event.target.closest("[data-person]");
  if(!button||button.disabled||members.includes(button.dataset.person))return;
  const action={button,id:button.dataset.person,pointerId:event.pointerId,x:event.clientX,y:event.clientY,dragging:false,rect:button.querySelector("img").getBoundingClientRect(),pointerType:event.pointerType};
  pointerAction=action;
  if(event.pointerType!=="mouse")action.timer=setTimeout(()=>beginDrag(action,event),380);
});
roster.addEventListener("pointermove",event=>{
  const action=pointerAction;if(!action||action.pointerId!==event.pointerId)return;
  if(!action.dragging){if(Math.hypot(event.clientX-action.x,event.clientY-action.y)>10){clearTimeout(action.timer);if(action.pointerType==="mouse")beginDrag(action,event);else pointerAction=null;}return;}
  event.preventDefault();
  action.ghost.style.left=event.clientX+"px";action.ghost.style.top=event.clientY+"px";
});

function finishDrag(event,cancelled=false){
  const action=pointerAction;if(!action||action.pointerId!==event.pointerId)return;
  clearTimeout(action.timer);pointerAction=null;
  if(!action.dragging)return;
  action.ghost?.remove();action.button.classList.remove("is-dragging");
  document.body.classList.remove("drag-active");
  $(".commandbar").classList.remove("drop-ready");$("#stage").classList.remove("drop-ready");
  const stageRect=$("#stage").getBoundingClientRect();const barRect=$(".commandbar").getBoundingClientRect();
  const inRect=rect=>event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom;
  if(!cancelled&&(inRect(stageRect)||inRect(barRect)))toggleMember(action.id,action.rect);
  setTimeout(()=>{if(action.button.isConnected)delete action.button.dataset.suppressClick;},100);
}
document.addEventListener("pointerup",event=>finishDrag(event));
document.addEventListener("pointercancel",event=>finishDrag(event,true));
document.addEventListener("touchmove",event=>{if(pointerAction?.dragging&&event.cancelable)event.preventDefault();},{passive:false});
roster.addEventListener("contextmenu",event=>{if(pointerAction?.dragging)event.preventDefault();});
new ResizeObserver(entries=>document.documentElement.style.setProperty("--stage-height",`${entries[0].target.getBoundingClientRect().height+18}px`)).observe($("#stage"));
render();
