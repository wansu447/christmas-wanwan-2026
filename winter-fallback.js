// A local recording of the same procedural fir for browsers without WebGL.
window.WinterFallback = function (canvas, zone, placeWishes) {
  "use strict";
  const ctx = canvas.getContext("2d", {alpha:false});
  const video = document.createElement("video");
  const poster = new Image();
  const forest = new Image();
  const filmUrl = "winter-loop.mp4?v=alpenglow1";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const note = document.querySelector(".drag-note");
  const plate = document.createElement("canvas");
  plate.width=1078; plate.height=1540;
  const loopStart=6;
  const ornaments=window.FirModel?.recordedSpots();
  let view;
  const ink=plate.getContext("2d");
  // A soft cone preserves the needles and lets the village appear
  // beyond the tree, even on a narrow phone. Compose this mask only once.
  const matte=document.createElement("canvas");
  matte.width=plate.width;matte.height=plate.height;
  const mask=matte.getContext("2d");
  const fadeX=mask.createLinearGradient(0,0,plate.width,0);
  const fadeY=mask.createLinearGradient(0,0,0,plate.height);
  for(const g of [fadeX,fadeY]){
    g.addColorStop(0,"transparent");
    g.addColorStop(g===fadeX?.107:.046,"black");
    g.addColorStop(g===fadeX?.893:.954,"black");
    g.addColorStop(1,"transparent");
    mask.fillStyle=g;mask.fillRect(0,0,matte.width,matte.height);
    mask.globalCompositeOperation="destination-in";
  }
  for(const side of [1,-1]){
    const x=side===1?0:matte.width;
    const slope=.46*matte.width/matte.height,length=matte.width/(1+slope*slope);
    const taper=mask.createLinearGradient(x,0,x+side*length,slope*length);
    taper.addColorStop(.176,"transparent");
    taper.addColorStop(.317,"rgba(0,0,0,.51)");
    taper.addColorStop(.446,"black");
    mask.fillStyle=taper;mask.fillRect(0,0,matte.width,matte.height);
  }
  const snow=Array.from({length:220},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  let x=0,y=0,w=0,h=0,sky,active=false,time=0,lastManual=0,painted=-1,at=-1;
  let pointer=null,camera={zoom:1,x:0,y:0},wantsMotion=!reduced.matches;
  let usePoster=true,denied=false,caughtUp=false,pendingTurn=0;
  function resize(){
    const b=canvas.getBoundingClientRect(), r=zone.getBoundingClientRect();
    if(!b.width||!b.height)return;
    const source=b.width/b.height<.98?"selene-tall.webp":"selene-wide.webp";
    if(forest.getAttribute("src")!==source)forest.src=source;
    const scale=Math.min(2.5,devicePixelRatio||1,Math.sqrt(2480000/(b.width*b.height)));
    canvas.width=Math.round(b.width*scale);
    canvas.height=Math.round(b.height*scale);
    h=Math.min(r.height,r.width/.7)*scale; w=h*.7;
    x=(r.left-b.left+r.width/2)*scale-w/2;
    y=(r.top-b.top+r.height/2)*scale-h/2;
    view={cx:(x+w/2)/scale,cy:(y+h/2-.08*h/7.34)/scale,unit:h/7.34/scale,w:b.width,h:b.height};
    sky=ctx.createRadialGradient(x+w/2,y+h/2,0,x+w/2,y+h/2,h*.79);
    sky.addColorStop(0,"#122342");sky.addColorStop(.58,"#091327");sky.addColorStop(1,"#020719");
    painted=-1;
  }
  function draw(){
    if(!sky)return;
    const W=canvas.width,H=canvas.height;
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    if(forest.naturalWidth){
      ctx.globalAlpha=.703/Math.pow(camera.zoom,.92)*Math.min(1,time*.86);
      ctx.drawImage(forest,0,0,W,H);
      ctx.globalAlpha=1;
    }
    // If WebGL was lost while inspecting the tree, never replace a finished
    // tree with the black first frame while the player waits for its seek.
    const behind=time>4.68&&video.currentTime<4.51;
    const ready=!usePoster&&!denied&&!behind&&video.readyState>=2&&!video.error&&!video.seeking;
    const frame=ready?video:usePoster||denied||video.error||at<0||(behind&&at<4.51)?poster:null;
    if(ready||(frame===poster&&poster.naturalWidth)||at!==-1){
      const mark=ready?video.currentTime:-2;
      if(frame&&at!==mark&&(ready||poster.naturalWidth)){
        ink.globalCompositeOperation="copy";
        ink.drawImage(frame,0,0,plate.width,plate.height);
        ink.globalCompositeOperation="destination-in";
        ink.drawImage(matte,0,0);
        at=mark;
      }
      ctx.save();
      const unit=h/7.34;
      const mid=x+w*.5,axis=y+h*.5-.08*unit;
      ctx.translate(mid+camera.x*unit,axis+camera.y*unit);
      ctx.scale(camera.zoom,camera.zoom);
      ctx.translate(-mid,-axis);
      const cy=y+h*.059;
      const halo=ctx.createRadialGradient(mid,cy,0,mid,cy,h*.18);
      halo.addColorStop(0,"rgba(244,159,56,.45)");
      halo.addColorStop(.54,"rgba(184,111,32,.09)");
      halo.addColorStop(1,"rgba(158,94,27,0)");
      ctx.fillStyle=halo;ctx.globalAlpha=Math.min(1,Math.max(0,(time-4)*2.4));
      ctx.fillRect(mid-h*.18,cy-h*.18,h*.36,h*.36);
      ctx.globalAlpha=1;
      if(at===-2)ctx.globalAlpha=Math.max(0,Math.min(1,(time-.81)/1.2));
      ctx.drawImage(plate,x,y,w,h);
      ctx.restore();
      if(ornaments && placeWishes && camera.zoom>1 && time>=4.7 && (at===-2||at>=4.5)){
        // Match the actual frame drawn, including a paused or seeking player.
        const t=at===-2?8:Math.floor(at*24)/24;
        const angle=1.88+.213*(Math.min(t,6)-.227)+Math.PI/10*Math.max(0,t-6);
        placeWishes(ornaments,view,camera,t,angle);
      }
    }
    for(const [a,b,c,d] of snow){
      const px=a*W+8*Math.sin(time*.41+6*b);
      const py=(b*H+time*(7+10*c))%H;
      const s=.75+c*c*1.9;
      ctx.fillStyle=d>.6?"#ffda83":"#d2ebff";
      ctx.globalAlpha=.16+.24*(1+Math.sin(3*a+time*d*2));
      ctx.fillRect(px,py,s,s);
    }
    if(pointer && pointer.age<1){
      const u=pointer.age;
      ctx.fillStyle="#ffdf92";ctx.globalAlpha=(1-u)*(1-u);
      for(let i=0;i<54;i++){
        const radius=(.035+.1*(i%11)/10)*w*(1-Math.pow(1-u,3));
        ctx.fillRect((1+pointer.x)*W/2+Math.cos(i*2.4)*radius,(1-pointer.y)*H/2+Math.sin(i*2.4)*radius+u*u*14,2.5,2.5);
      }
    }
    ctx.globalAlpha=1;
  }
  function play(){
    active=true;
    if(!wantsMotion||video.error)return;
    if(!video.src)video.src=filmUrl;
    const starting=video.play();
    if(starting)starting.then(()=>{denied=false}).catch(e=>{
      if(e.name!=="AbortError"){denied=true;note.hidden=true;draw()}
    });
  }
  function pause(){active=false;video.pause()}
  function reset(){
    time=lastManual=pendingTurn=0;at=painted=-1;usePoster=true;caughtUp=false;
    wantsMotion=!reduced.matches;
    if(video.readyState>=1&&!video.error){
      video.currentTime=reduced.matches?8:0;
      usePoster=reduced.matches;
    }
  }
  // The clip makes one full turn from 6s to its end. Coalesce input while
  // the decoder is busy, then apply the remaining drag to the settled frame.
  function applyTurn(){
    if(!pendingTurn || video.seeking || video.error || !Number.isFinite(video.duration) || video.duration<=loopStart)return;
    const length=video.duration-loopStart;
    const base=usePoster||denied||video.currentTime<4.51?8:video.currentTime;
    const phase=base<loopStart?(base-loopStart)*.213:(base-loopStart)*2*Math.PI/length;
    const offset=(phase+pendingTurn)*length/(2*Math.PI);
    pendingTurn=0;
    usePoster=denied=false;
    video.currentTime=loopStart+(offset%length+length)%length;
  }
  function render(t,angle,hit,now,manual,lens){
    camera=lens||camera;
    const shouldPlay=camera.moving||(!reduced.matches&&t<4.7);
    if(wantsMotion!==shouldPlay){
      wantsMotion=shouldPlay;
      if(wantsMotion&&active)play();
      else video.pause();
    }
    if(active&&wantsMotion&&video.readyState>=2)usePoster=false;
    video.playbackRate=t>=loopStart?.82:1;
    if(!caughtUp&&!usePoster&&t>4.68&&video.currentTime<4.51&&!video.seeking&&video.readyState>=2){
      caughtUp=true;
      video.currentTime=loopStart;
    }
    time=t;pointer=hit;
    const delta=manual-lastManual;
    if(Math.abs(delta)>.003 && t>=4.7){
      pendingTurn+=delta;
      lastManual=manual;
      if(!video.src)video.src=filmUrl;
      applyTurn();
    }else if(now-painted<30 && painted>=0 && !reduced.matches&&lens.zoom===1)return;
    painted=now;draw();
  }
  forest.onload=draw;
  resize();
  poster.onload=draw;
  poster.src="fir.webp?v=alpenglow1";
  video.muted=video.defaultMuted=video.playsInline=true;
  video.setAttribute("playsinline","");
  video.setAttribute("webkit-playsinline","");
  video.preload="auto";
  note.hidden=true;
  video.addEventListener("loadedmetadata",applyTurn);
  video.addEventListener("loadeddata",()=>{
    note.hidden=false;
    if(active&&wantsMotion){
      if(time>1.4)video.currentTime=time>=4.7?8:time;
      usePoster=false;
    }
    draw();
  });
  video.addEventListener("ended",()=>{
    video.currentTime=loopStart;
    if(wantsMotion&&active)play();
  });
  video.addEventListener("seeked",()=>{
    if(video.paused||pendingTurn)draw();
    applyTurn();
  });
  video.addEventListener("error",()=>{note.hidden=true;draw()});
  if(!reduced.matches)video.src=filmUrl;
  return {resize,play,pause,render,reset};
};
