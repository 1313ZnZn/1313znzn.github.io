"use strict";

const canvas = document.querySelector("#scene");
const ctx = canvas.getContext("2d");
const TAU = 2 * Math.PI;
const range = document.querySelector("#progress");
const toggles = [...document.querySelectorAll(".toggle")];
const chips = [...document.querySelectorAll(".protocols li")];
const stageNames = ["DNS — Resolve the hostname", "TCP — Open a connection", "TLS — Negotiate encryption", "HTTP — Request the page"];
const counter = document.querySelector("#counter");
const description = document.querySelector("#stage-info");
const preference = matchMedia("(prefers-reduced-motion: reduce)");
const cycle = 14400;
let progress = 0;
let stage = -1;
let playing = !preference.matches;
let scrubbing = false;
let scheduled = 0;
let previousTime = null;

function gradient(x1, y1, x2, y2, stops) {
  const paint = ctx.createLinearGradient(x1, y1, x2, y2);
  stops.forEach(([offset, color]) => paint.addColorStop(offset, color));
  return paint;
}

function glow(x, y, w, h, center, edge) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const paint = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  paint.addColorStop(0, center);
  paint.addColorStop(1, edge);
  ctx.fillStyle = paint;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

// Round each vertex in screen space to keep the glass edges continuous at any resolution.
function polygon(points, radius, fill, edge, weight = 1) {
  const path = new Path2D();
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    function towards(neighbor) {
      const dx = neighbor[0] - x;
      const dy = neighbor[1] - y;
      const amount = Math.min(.43, radius / Math.hypot(dx, dy));
      return [x + amount * dx, y + amount * dy];
    }
    const before = towards(points[(i + points.length - 1) % points.length]);
    const after = towards(points[(i + 1) % points.length]);
    if (i === 0) path.moveTo(...before);
    else path.lineTo(...before);
    path.quadraticCurveTo(x, y, ...after);
  }
  path.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = weight; ctx.stroke(path); }
  return path;
}

function prism(x, y, w, d, h, radius, palette, edge, weight = 1.5) {
  const north = [x + w * .05, y - d];
  const east = [x + w, y - d * .1];
  const south = [x - w * .05, y + d];
  const west = [x - w, y + d * .1];
  const down = ([a, b]) => [a, b + h];
  polygon([west,south,down(south),down(west)],radius,palette[1],edge,weight);
  polygon([south,east,down(east),down(south)],radius,palette[2],edge,weight);
  polygon([west,north,east,south],radius,palette[0],edge,weight);
}

const glass = [
  [[0,"#fcfdffe8"],[.21,"#e9f6ffba"],[.5,"#acc9f695"],[.72,"#dcf7ffcf"],[1,"#8caee7a3"]],
  [[0,"#b4d2fcaa"],[.35,"#ffffffa3"],[.68,"#8ca8e482"],[1,"#eef6ffb8"]],
  [[0,"#adc9f3af"],[.5,"#698dce85"],[.85,"#c4e5ffae"],[1,"#fff9"]]
];
function glassTile(x, y, w, d, h, r) {
  const paints = glass.map(stops => gradient(x-w,y-d,x+w*.7,y+h+d,stops));
  prism(x,y,w,d,h,r,paints,"#f8fcffea",1.7);
}

function drawBase() {
  glow(388,302,302,67,"#85b3efb0","#b6d6ff00");
  glow(371,340,323,27,"#4365bb63","#5177c400");
  // A wide, bevelled glass plinth, viewed from just above its front edge.
  const top = [[21,308],[121,263],[646,255],[704,287],[599,329],[77,337]];
  const front = [[21,308],[77,337],[599,329],[704,287],[704,301],[599,345],[78,353],[21,325]];
  polygon(front,12,gradient(0,289,10,349,[[0,"#f9ffffd9"],[.42,"#bcd9ffb8"],[.57,"#719de1b8"],[.81,"#f9fdff"],[1,"#bbd5f7a3"]]),"#d9efffee",2);
  polygon(top,20,gradient(55,261,592,358,[[0,"#d0eaffab"],[.18,"#f7feffcb"],[.49,"#97bdff96"],[.74,"#c8e2ffda"],[1,"#82b4f3ab"]]),"#f6ffff",2.6);
  polygon([[42,309],[130,268],[641,260],[680,287],[595,322],[85,330]],17,null,"#a5d8ffdb",2);
  glow(375,283,195,20,"#dbffffec","#94d9ff00");
}

function drawCube(phase) {
  const x = 376;
  const y = 88 + Math.sin(phase) * 5;
  const w = 117, d = 60, h = 111;
  glow(x+4,y+100,163,94,"#8daaff85","#82adff00");
  // Rear wall and floor are visible through the transparent casing.
  prism(x,y+h,w,d,5,16,["#c5e5ff80","#7da6ef70","#c7dfff8f"],"#fff9",1.7);
  polygon([[x-w,y+6],[x+6,y-d],[x+6,y+h-d],[x-w,y+h+6]],14,
    gradient(x-w,y,x,y+h,[[0,"#ccddffbf"],[.18,"#eceeffb3"],[.5,"#7e9ef68f"],[1,"#93d6ff30"]]),"#ebf4ffd9",2);
  polygon([[x+6,y-d],[x+w,y-6],[x+w,y+h-6],[x+6,y+h-d]],14,
    gradient(x,y,x+w,y+h,[[0,"#afc9f17d"],[.57,"#99b5ff80"],[1,"#e4faffaa"]]),"#e4f7ffd9",2);
  const intensity = .66 + .18*Math.sin(phase);
  glow(x,y+74,110,72,"rgba(30,99,255,"+intensity+")","#196afe00");
  for (const level of [2,1,0]) {
    const pos = y+37+level*16;
    const top = gradient(x-70,pos-25,x+55,pos+45,[[0,"#d8e7fff5"],[.23,"#718fffe6"],[.48,"#3157f0f0"],[.71,"#387df7f2"],[1,"#8ffaff"]]);
    const left = gradient(x-56,pos,x,pos+56,[[0,"#8a9ffae0"],[.6,"#3453ead9"],[1,"#215af5ed"]]);
    const right = gradient(x,pos+30,x+81,pos,[[0,"#26d9ffe8"],[.4,"#1265f7ee"],[.84,"#4f6ce8e0"],[1,"#c2fbff"]]);
    prism(x,pos,78,35,level===0?21:12,7,[top,left,right],level===0?"#bfffff":"#a8c7ffbc",1.2);
  }
  glow(x+1,y+81,85,12,"rgba(89,246,255,"+intensity+")","#7df5ff00");
  const shell = [
    gradient(x-50,y-66,x+26,y+66,[[0,"#ffffffdf"],[.12,"#dbe8ffab"],[.26,"#93b3fe94"],[.55,"#b4d9ff61"],[.78,"#edfbff85"],[.94,"#a2deff99"],[1,"#fff"]]),
    gradient(x-w,y,x,y+25,[[0,"#f8fbffe8"],[.065,"#abbcfbb8"],[.13,"#fff8"],[.27,"#d1dcff38"],[.65,"#edf4ff16"],[.9,"#a2cbff55"],[1,"#ebfcffcd"]]),
    gradient(x,y+10,x+w,y+50,[[0,"#e6ffffd6"],[.06,"#88d4ff85"],[.23,"#b4d3ff35"],[.58,"#749ae935"],[.85,"#d2ddff63"],[.93,"#fff9"],[1,"#a0b4e6b3"]])
  ];
  prism(x,y,w,d,h,17,shell,"#fcfdfff2",3.2);
  polygon([[x-w+6,y+6],[x+6,y-d+5],[x+w-6,y-5],[x-5,y+d-5]],15,null,"#a4bdf4db",2);
  polygon([[x-w+11,y+7],[x+5,y-d+9],[x+w-11,y-4],[x-5,y+d-9]],15,null,"#f3fbffac",1.6);
}

function orbitPoint(angle) {
  const horizontal = Math.cos(angle);
  return [369+263*horizontal,167+61*Math.sin(angle)-28*horizontal];
}
function arc(start,end,color,width) {
  ctx.beginPath();
  const steps = Math.max(4,Math.ceil(Math.abs(end-start)*24));
  for (let i=0;i<=steps;i++) {
    const p=orbitPoint(start+(end-start)*i/steps);
    if (!i) ctx.moveTo(...p); else ctx.lineTo(...p);
  }
  ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
}
function dot(x,y,size) {
  const paint = gradient(x,y-size,x,y+size,[[0,"#fdffff"],[.28,"#c8faff"],[.62,"#60aeff"],[1,"#4a74df"]]);
  ctx.beginPath(); ctx.arc(x,y,size,0,TAU); ctx.fillStyle=paint; ctx.fill();
  ctx.strokeStyle="#f2fcff"; ctx.lineWidth=1.4; ctx.stroke();
}
const startAngle = 5*Math.PI/4;
function particle(angle, local) {
  const [x,y] = orbitPoint(angle);
  ctx.save();
  ctx.shadowColor="#66dfff"; ctx.shadowBlur=7;
  for (let i=23;i>=0;i--) {
    const tail=angle+i*.02;
    arc(tail,tail+.024,"rgba(248,255,255,"+(1-i/24)+")",2.6);
  }
  ctx.restore();
  if (local < .54) {
    const t=local/.54;
    const [nx,ny]=orbitPoint(startAngle-Math.floor(Math.min(progress,.999999)*4)*Math.PI/2);
    for (const radius of [10,22]) {
      ctx.beginPath(); ctx.arc(nx,ny,radius+25*t,0,TAU);
      ctx.strokeStyle="rgba(255,255,255,"+((1-t)*.74)+")";ctx.lineWidth=1.3;ctx.stroke();
    }
  }
  glow(x,y,17,17,"#d7ffff","#3d97ff00");dot(x,y,6.9);
}

function drawScene() {
  const scaleX=canvas.width/720,scaleY=canvas.height/365;
  ctx.setTransform(scaleX,0,0,scaleY,0,0);ctx.clearRect(0,0,720,365);
  ctx.lineJoin="round"; ctx.lineCap="round";
  const phase=progress*TAU*2;
  drawBase();
  glassTile(536,35+Math.sin(phase+.6)*2,40,17,6,5);
  glassTile(51,237+Math.sin(phase+1.2)*3,48,18,7,5);
  glassTile(665,233+Math.sin(phase+2)*2,35,13,5,4);
  // Fine leader lines attach the four labels to their actual arrival points.
  const labels=[[148,80],[82,177],[629,201],[655,83]];
  labels.forEach(([x,y],i)=>{
    const [nx,ny]=orbitPoint(startAngle-i*Math.PI/2);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(nx,ny);
    ctx.strokeStyle="#eefaffdc";ctx.lineWidth=1.25;ctx.stroke();
  });
  const position=Math.min(progress*4,3.999999);
  const local=position%1;
  // Hold at each protocol briefly so the arrival and its label are legible.
  const u=Math.max(0,(local-.18)/.82);
  const travel=Math.floor(position)+u*u*(3-2*u);
  const angle=startAngle-travel*Math.PI/2;
  arc(Math.PI,TAU,"#9cc8ffb8",4.6);arc(Math.PI,TAU,"#f7fdff",2.1);
  for(let i=0;i<4;i++) {
    const a=startAngle-i*Math.PI/2;
    if(Math.sin(a)<0) dot(...orbitPoint(a),4.4);
  }
  if(Math.sin(angle)<0) particle(angle,local);
  drawCube(phase);
  ctx.save();ctx.shadowBlur=7;ctx.shadowColor="#70e7ff";arc(0,Math.PI,"#b1ecff",5.2);ctx.restore();
  arc(0,Math.PI,"#fafefe",2.7);
  for(let i=0;i<4;i++) {
    const a=startAngle-i*Math.PI/2;
    if(Math.sin(a)>=0) dot(...orbitPoint(a),4.6);
  }
  if(Math.sin(angle)>=0) particle(angle,local);
}

function paint() {
  const index = Math.min(3,Math.floor(progress*4));
  if(stage!==index) {
    chips.forEach((chip,i)=>chip.classList.toggle("active",i===index));
    counter.value = "0"+(index+1)+" / 04";
    description.textContent = stageNames[index];
    stage=index;
  }
  range.value = Math.round(progress*1000);
  range.style.setProperty("--pct",progress*100+"%");
  range.setAttribute("aria-valuetext",stageNames[index]+", "+Math.round(progress*100)+" percent");
  drawScene();
}
function tick(now) {
  if(previousTime!==null) progress=(progress+(now-previousTime)/cycle)%1;
  previousTime=now; paint();
  scheduled=requestAnimationFrame(tick);
}
function syncPlayback() {
  cancelAnimationFrame(scheduled);previousTime=null;
  for(const button of toggles) {
    button.classList.toggle("playing",playing);
    const label=playing?"Pause the journey":"Play the journey";
    button.setAttribute("aria-label",label);
    const text=button.querySelector("span");
    if(text) text.textContent=label;
  }
  if(playing && !scrubbing && !document.hidden) scheduled=requestAnimationFrame(tick);
}
toggles.forEach(button=>button.addEventListener("click",()=>{
  if(!playing && progress===1) progress=0;
  playing=!playing;syncPlayback();paint();
}));
range.addEventListener("input",()=>{progress=Number(range.value)/1000;previousTime=null;paint();});
range.addEventListener("pointerdown",event=>{scrubbing=true;range.setPointerCapture(event.pointerId);syncPlayback();});
range.addEventListener("lostpointercapture",()=>{scrubbing=false;syncPlayback();});
document.addEventListener("visibilitychange",syncPlayback);
preference.addEventListener("change",()=>{if(preference.matches) {playing=false;syncPlayback();}});

const routeCard = document.querySelector(".route").closest("details");
const route = routeCard.querySelector("canvas");
const pen = route.getContext("2d");
let routeFrame=0;
function drawRoute(offset=0) {
  pen.setTransform(route.width/260,0,0,route.height/74,0,0);
  pen.clearRect(0,0,260,74);
  pen.beginPath(); pen.moveTo(21,22);pen.bezierCurveTo(69,5,81,57,127,39);pen.bezierCurveTo(160,22,172,72,230,38);
  pen.strokeStyle="#4c75e9";pen.lineWidth=2.7;pen.lineCap="round";pen.setLineDash([2,10]);pen.lineDashOffset=-offset;pen.stroke();pen.setLineDash([]);
  pen.beginPath();pen.arc(133,39,14,0,TAU);pen.fillStyle="#edf4ff";pen.fill();pen.setLineDash([3,3]);pen.strokeStyle="#668bf8";pen.lineWidth=1.2;pen.stroke();pen.setLineDash([]);
  for(const [x,y] of [[21,22],[230,38]]) {
    pen.save();pen.shadowColor="#658cd8";pen.shadowBlur=7;pen.shadowOffsetY=2;
    pen.beginPath();pen.arc(x,y,10,0,TAU);pen.fillStyle="#dce8ff";pen.fill();pen.restore();
    pen.beginPath();pen.arc(x,y,5.5,0,TAU);pen.fillStyle="#5484f3";pen.fill();pen.strokeStyle="white";pen.stroke();
  }
}
function routeTick(now) {drawRoute(now/48);routeFrame=requestAnimationFrame(routeTick);}
function syncRoute() {
  cancelAnimationFrame(routeFrame);
  if(!preference.matches && !document.hidden && routeCard.matches(":hover,:focus-within")) routeFrame=requestAnimationFrame(routeTick);
  else drawRoute();
}
for (const event of ["pointerenter","pointerleave","focusin","focusout"]) routeCard.addEventListener(event,()=>queueMicrotask(syncRoute));
preference.addEventListener("change",syncRoute);
document.addEventListener("visibilitychange",syncRoute);
function resize() {
  for(const surface of [canvas,route]) {
    const {width,height}=surface.getBoundingClientRect();
    const ratio=Math.min(window.devicePixelRatio||1,2);
    surface.width=Math.max(1,Math.round(width*ratio));surface.height=Math.max(1,Math.round(height*ratio));
  }
  paint();drawRoute();
}
new ResizeObserver(resize).observe(canvas);
new ResizeObserver(resize).observe(route);
document.querySelector(".transport").hidden=false;
document.querySelector(".hero-toggle").hidden=false;
resize();syncPlayback();


for (const target of document.querySelectorAll(".button,summary")) {
  target.addEventListener("click",event=>{
    if(preference.matches) return;
    const bounds=target.getBoundingClientRect();
    const ring=document.createElement("i");
    ring.className="press-glow";ring.setAttribute("aria-hidden","true");
    ring.style.setProperty("--hit-x",(event.detail?event.clientX-bounds.left:bounds.width/2)+"px");
    ring.style.setProperty("--hit-y",(event.detail?event.clientY-bounds.top:bounds.height/2)+"px");
    ring.addEventListener("animationend",()=>ring.remove(),{once:true});
    target.append(ring);
  });
}
