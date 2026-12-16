// A local recording of the same procedural fir for browsers without WebGL.
window.WinterFallback = function (canvas, zone) {
  "use strict";
  const ctx = canvas.getContext("2d", {alpha:false});
  const video = document.createElement("video");
  const poster = new Image();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const note = document.querySelector(".drag-note");
  const plate = document.createElement("canvas");
  plate.width=490; plate.height=700;
  const ink=plate.getContext("2d");
  const fadeX=ink.createLinearGradient(0,0,plate.width,0);
  const fadeY=ink.createLinearGradient(0,0,0,plate.height);
  for(const g of [fadeX,fadeY]){
    g.addColorStop(0,"transparent");
    g.addColorStop(g===fadeX?.064:.025,"black");
    g.addColorStop(g===fadeX?.936:.976,"black");
    g.addColorStop(1,"transparent");
  }
  const snow=Array.from({length:220},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  let x=0,y=0,w=0,h=0,sky,active=false,time=0,lastManual=0,painted=-1,at=-1;
  let pointer=null;
  function resize(){
    const b=canvas.getBoundingClientRect(), r=zone.getBoundingClientRect();
    if(!b.width||!b.height)return;
    const scale=Math.min(1.6,devicePixelRatio||1,Math.sqrt(1100000/(b.width*b.height)));
    canvas.width=Math.round(b.width*scale);
    canvas.height=Math.round(b.height*scale);
    h=Math.min(r.height,r.width/.7)*scale; w=h*.7;
    x=(r.left-b.left+r.width/2)*scale-w/2;
    y=(r.top-b.top+r.height/2)*scale-h/2;
    sky=ctx.createRadialGradient(x+w/2,y+h/2,0,x+w/2,y+h/2,h*.79);
    sky.addColorStop(0,"#153037");sky.addColorStop(.58,"#0b161a");sky.addColorStop(1,"#020609");
    painted=-1;
  }
  function draw(){
    if(!sky)return;
    const W=canvas.width,H=canvas.height;
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const ready=video.readyState>=2&&!video.error;
    const frame=ready?video:poster.naturalWidth?poster:null;
    if(frame){
      const mark=ready?video.currentTime:-2;
      if(at!==mark){
        ink.globalCompositeOperation="copy";
        ink.drawImage(frame,0,0,plate.width,plate.height);
        ink.globalCompositeOperation="destination-in";
        for(const g of [fadeX,fadeY]){
          ink.fillStyle=g;ink.fillRect(0,0,plate.width,plate.height);
        }
        at=mark;
      }
      const reveal=Math.max(0,Math.min(1,(time-.65)/3.86));
      ctx.save();
      if(reveal<1){
        const top=y+h*(1-reveal);
        const fade=Math.min(.15,1-reveal,reveal)*h;
        ctx.globalAlpha=Math.min(1,reveal*3);
        ctx.beginPath();ctx.rect(x,top-fade,w,h);ctx.clip();
        ctx.drawImage(plate,x,y,w,h);
        const veil=ctx.createLinearGradient(0,top-fade,0,top+fade+.001);
        veil.addColorStop(0,"#0a1519");veil.addColorStop(1,"rgba(10,21,25,0)");
        ctx.fillStyle=veil;ctx.fillRect(x,top-fade,w,2*fade);
      }else ctx.drawImage(plate,x,y,w,h);
      ctx.restore();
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
    if(reduced.matches||video.error)return;
    if(!video.src)video.src="winter-loop.mp4";
    const starting=video.play();
    if(starting)starting.catch(()=>{if(!video.readyState)note.hidden=true});
  }
  function pause(){active=false;video.pause()}
  function render(t,angle,hit,now,manual){
    time=t;pointer=hit;
    const delta=manual-lastManual;
    if(Math.abs(delta)>.003 && Number.isFinite(video.duration) && video.duration>0){
      const length=video.duration;
      video.currentTime=((video.currentTime+delta*length/(2*Math.PI))%length+length)%length;
      lastManual=manual;
    }else if(now-painted<33 && painted>=0 && !reduced.matches)return;
    painted=now;draw();
  }
  resize();
  poster.onload=draw;
  poster.src="fir.webp";
  video.muted=video.defaultMuted=video.loop=video.playsInline=true;
  video.setAttribute("playsinline","");
  video.setAttribute("webkit-playsinline","");
  video.preload="none";
  note.hidden=true;
  video.addEventListener("loadeddata",()=>{note.hidden=false;draw()});
  video.addEventListener("seeked",()=>{if(video.paused)draw()});
  video.addEventListener("error",()=>{note.hidden=true;draw()});
  reduced.addEventListener?.("change",()=>{if(reduced.matches)video.pause();else if(active)play()});
  return {resize,play,pause,render};
};
