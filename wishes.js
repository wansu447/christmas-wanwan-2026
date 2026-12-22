// The same twelve notes stay on their ornaments as the tree turns.
window.WinterWishes = function (scene) {
  "use strict";
  const notes = [
    "万万，愿你每次晚归，\n都有一盏灯替你亮着，\n有一句「回来啦」在等你。",
    "愿你在冬天的早晨，\n能把闹钟往后拨一拨，\n再做十分钟喜欢的梦。",
    "愿你想去的地方都能抵达。\n路上要是碰到漂亮的晚霞，\n记得分我一小片呀。",
    "万万，偷偷告诉你，\n点亮树顶那颗星星的时候，\n我许的愿是你天天开心。",
    "我把一点好运藏在了这里。\n愿它在你最需要的那天，\n刚好赶到你身边。",
    "愿你偶尔也能安心偷个懒，\n窝在被子里，吃一颗甜橘子，\n把一整个下午都留给自己。",
    "如果哪天觉得有点累，\n就回来点亮这棵树吧。\n这里一直有个拥抱留给你。",
    "愿你喜欢的歌总有下一首，\n想见的人很快就能见到，\n说过的「下次」都有了日期。",
    "万万，新的一年，\n愿你有说走就走的勇气，\n也有随时可以回去的家。",
    "愿初雪落下时，你刚好抬头。\n要是今年冬天没有下雪，\n就把屏幕里这一场送给你。",
    "愿你每一个小小的心愿，\n都像这树上的灯，\n一盏接一盏地亮起来。",
    "万万，圣诞快乐呀。\n明年的这个时候，\n我还想第一个这样对你说。"
  ];
  const layer = document.getElementById("wish-pins");
  const dialog = document.getElementById("wish");
  const body = document.getElementById("wish-body");
  const close = document.getElementById("wish-close");
  const template = document.getElementById("wish-pin");
  const fallback = typeof dialog.showModal !== "function";
  let hinted = false, returnFocus;
  // Only remember the opened ornaments while this card is on screen.
  const sky=document.getElementById("wish-sky");
  const greeting=dialog.querySelector(".wish-year");
  let lit=0,current=-1;
  // The stars also let a viewer reach the back of the tree on devices
  // that can show the still poster but cannot play the rotation video.
  const rays=notes.map((_,i)=>{
    const marker=document.createElement("button");
    marker.type="button";
    marker.tabIndex=-1;
    marker.setAttribute("aria-label","第 "+(i+1)+" 封祝福，未读");
    marker.addEventListener("click",()=>read(i));
    sky.append(marker);
    return marker;
  });
  function read(index){
    if(current>=0){
      rays[current].removeAttribute("aria-current");
      rays[current].tabIndex=-1;
    }
    current=index;
    const star=rays[current],pin=pins[current];
    star.setAttribute("aria-current","true");
    star.tabIndex=0;
    pin.el.classList.add("read");
    body.textContent=pin.text;
    if(!star.classList.contains("lit")){
      star.classList.add("lit");
      star.setAttribute("aria-label","第 "+(index+1)+" 封祝福，已读");
      ++lit;
      sky.setAttribute("aria-label","已点亮 "+lit+" 颗星，共 "+notes.length+" 颗");
    }
    if(lit===notes.length){
      sky.classList.add("complete");
      greeting.lang="zh-CN";
      greeting.textContent="十二颗星，都送给你";
    }
  }
  sky.addEventListener("keydown",e=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
    e.preventDefault();
    const n=notes.length;
    const next=e.key==="Home"?0:e.key==="End"?n-1:(current+(e.key==="ArrowRight"?1:n-1))%n;
    read(next);
    rays[next].focus({preventScroll:true});
  });
  const pins = notes.map((text,i) => {
    const el = template.content.firstElementChild.cloneNode(true);
    el.setAttribute("aria-label","读挂球里的祝福，"+text.split("\n")[0]);
    const pin = {el, text};
    el.addEventListener("click",()=>open(pin));
    layer.append(el);
    return pin;
  });

  function open(pin){
    if(!pin || pin.el.hidden || layer.hidden || dialog.hasAttribute("open"))return;
    layer.querySelector("[data-tip]")?.removeAttribute("data-tip");
    read(pins.indexOf(pin));
    dialog.style.setProperty("--from-x",pin.x-innerWidth/2+"px");
    dialog.style.setProperty("--from-y",pin.y-innerHeight/2+"px");
    if(fallback){
      returnFocus = document.activeElement;
      scene.setAttribute("inert","");
      dialog.setAttribute("open","");
      close.focus({preventScroll:true});
    }else dialog.showModal();
    dialog.scrollTop=0;
  }
  function dismiss(){
    if(fallback){
      dialog.removeAttribute("open");
      scene.removeAttribute("inert");
      returnFocus?.focus({preventScroll:true});
    }else dialog.close();
  }
  close.addEventListener("click",dismiss);
  dialog.addEventListener("click",e=>{if(e.target===dialog)dismiss()});
  if(fallback)document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && dialog.hasAttribute("open"))dismiss();
  });

  // Mirror the renderer's world-space sway, orbit and perspective in CSS
  // pixels. Only front-facing ornaments away from the controls get a seal.
  const sin=Math.sin, cos=Math.cos, tilt=.112;
  // Read the controls once per layout change, including notch insets.
  let topClear=56,toolsX=Infinity,toolsY=Infinity;
  function measure(){
    const top=document.getElementById("music-toggle").getBoundingClientRect();
    const zoom=document.getElementById("zoom-out").getBoundingClientRect();
    topClear=top.bottom+5;
    toolsX=zoom.left-14;
    toolsY=zoom.top-12;
  }
  function project(spots,view,lens,t,angle){
    if(lens.zoom<1.08 || !scene.classList.contains("view-ready"))return;
    const {cx,cy,unit,w,h}=view;
    const c=cos(angle),s=sin(angle);
    const ox=cx+unit*lens.x,oy=cy+unit*lens.y;
    let nearest=null, best=Infinity;
    for(let i=0;i<spots.length;i++){
      const pin=pins[i],el=pin.el;
      const {p,a,drop,size,ry}=spots[i];
      const face=cos(angle+a);
      if(face<.43){if(!el.hidden)el.hidden=true;continue}
      const wave=7.3-p[1]-.06-.115*sin(a*2.3);
      const sway=.41*sin(6.9*wave)*Math.exp(-1.72*wave)+.024*sin(1.61*t+a*2);
      const px=p[0]-drop*sin(sway),py=p[1]-3+drop*(1-cos(sway));
      const z=p[2]*c-px*s;
      const scale=unit*lens.zoom*15/(15-py*sin(tilt)-z*cos(tilt));
      const x=ox+(px*c+p[2]*s)*scale;
      const y=oy+(z*sin(tilt)-py*cos(tilt))*scale;
      const rx=Math.max(15,size*scale+5),rY=Math.max(15,ry*scale+5);
      if(x<rx+4 || x>w-rx-9 || y<topClear+rY || y>h-12-rY || (x+rx>toolsX && y+rY>toolsY)){
        if(!el.hidden)el.hidden=true;
        continue;
      }
      if(!hinted && lens.zoom>=1.16 && face>.55){
        const d=Math.hypot(x-w/2,y-h/2);
        if(d<best){nearest=pin;best=d}
      }
      if(el.hidden)el.hidden=false;
      pin.x=x;pin.y=y;pin.rx=rx;pin.ry=rY;
      const width=Math.round(rx*2),height=Math.round(rY*2);
      if(pin.width!==width || pin.height!==height){
        pin.width=width;pin.height=height;
        el.style.width=width+"px";el.style.height=height+"px";
      }
      el.style.transform="translate3d("+(x-width/2).toFixed(2)+"px,"+(y-height/2).toFixed(2)+"px,0)";
      const alpha=Math.min(1,(face-.43)*9,(lens.zoom-1.07)*8).toFixed(2);
      if(pin.alpha!==alpha){pin.alpha=alpha;el.style.opacity=alpha}
    }
    if(layer.hidden)layer.hidden=false;
    if(nearest){
      hinted=true;
      nearest.el.dataset.tip=nearest.x<w/2?"right":"left";
      setTimeout(()=>nearest.el.removeAttribute("data-tip"),3900);
    }
  }
  function hide(){
    if(layer.hidden)return;
    layer.hidden=true;
    scene.classList.remove("over-wish");
    layer.querySelector("[data-tip]")?.removeAttribute("data-tip");
  }
  function pick(x,y){
    if(layer.hidden)return null;
    let best=null,distance=1;
    for(const pin of pins){
      // Even a faint envelope at the edge of the tree is still visible.
      if(pin.el.hidden || Number(pin.alpha)===0)continue;
      const dx=x-pin.x,dy=y-pin.y;
      const tip=pin.el.dataset.tip;
      if(tip && Math.abs(dy-.6*pin.ry)<16){
        const offset=tip==="left"?-dx-pin.rx-7:dx-pin.rx-13;
        if(offset>=0 && offset<=94)return pin;
      }
      const d=Math.min(Math.hypot(dx/(pin.rx+8),dy/(pin.ry+8)),
        Math.hypot(dx-.77*pin.rx,dy-.7*pin.ry)/18);
      if(d<distance){best=pin;distance=d}
    }
    return best;
  }
  return {dialog,project,hide,pick,open,measure};
};
