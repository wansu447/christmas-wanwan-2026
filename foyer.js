// Depth-sorted glints in the air over the two gilded covers.
(() => {
  "use strict";
  const intro = document.getElementById("intro");
  const canvas = document.getElementById("glints");
  const mount = intro.querySelector(".mount");
  const box = intro.querySelector(".case");
  const button = document.getElementById("open-gift");
  const replay = document.getElementById("replay");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const hover = matchMedia("(hover:hover) and (pointer:fine)");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const tau = Math.PI * 2;
  const rand = Math.random;
  const clamp = x => Math.max(0, Math.min(1, x));
  const sq = x => x * x;
  let w, h, size, left, top, x0, y0;
  let openedAt = null, previous = -100, request = 0, over = 0;
  let driftX = 0, driftY = 0;
  // Cached light sprites. Their radius is in CSS pixels at the point of use.
  function light(stops, flare) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 128;
    const g = tile.getContext("2d");
    const ramp = g.createRadialGradient(64,64,0,64,64,64);
    stops.forEach(([p,c])=>ramp.addColorStop(p,c));
    g.fillStyle = ramp;
    g.fillRect(0,0,128,128);
    if (flare) {
      g.translate(64,64);
      g.globalCompositeOperation = "lighter";
      for (let i=0; i<8; i++) {
        const beam = g.createLinearGradient(0,0,64,0);
        beam.addColorStop(0,"#fffef5");
        beam.addColorStop(.22,"#ffeebdc2");
        beam.addColorStop(1,"#ffca6100");
        g.save();
        if(i%2)g.scale(.4,.53);
        g.fillStyle=beam;
        g.beginPath();
        g.moveTo(0,-5);
        g.quadraticCurveTo(4,-1.25,64,0);
        g.quadraticCurveTo(4,1.25,0,5);
        g.fill();
        g.restore();
        g.rotate(tau/8);
      }
    }
    return tile;
  }
  const glow = light([[0,"#ffffed"],[.11,"#ffe5a4c6"],[.36,"#ffab464a"],[1,"#ff890000"]]);
  const star = light([[0,"white"],[.085,"#fff8deee"],[.2,"#ffe19970"],[.57,"#ffae3824"],[1,"#ffab4200"]],true);
  const mote = light([[0,"white"],[.18,"#fff8df"],[.3,"#ffd88db8"],[.5,"#ffd28833"],[1,"#ffb26200"]]);
  function stamp(tile,x,y,r,opacity) {
    if (opacity <= .012 || r < .17) return;
    ctx.globalAlpha = clamp(opacity);
    ctx.drawImage(tile,x-r,y-r,2*r,2*r);
  }

  // Gold leaf catches the light at the antler tips, the village and the fir branches.
  const facets = [[.16,.14],[.121,.085],[.35,.036],[.83,.184],[.925,.25],[.791,.045],
    [.239,.592],[.353,.653],[.749,.703],[.273,.765],[.85,.786],[.121,.832],[.617,.781],
    [.44,.841],[.92,.924],[.183,.940],[.963,.581],[.041,.544],[.032,.023],[.981,.98]];
  const air=Array.from({length:180},()=>({
    x:rand(), y:rand(), z:Math.pow(rand(),3), phase:tau*rand(), v:.4+rand()*.8
  })).sort((a,b)=>a.z-b.z);
  const dust=Array.from({length:205},(_,i)=>({
    a:rand()*tau, d:.034+rand()*.21, b:rand(), z:.22+rand()*.8,
    speed:(.07+.13*rand())*(i%3?1:-1),ray:i%13===0
  }));
  const shower=Array.from({length:440},(_,i)=>({
    a:rand()*tau, r:.19+rand()*.74, z:rand(), delay:rand()*.33, ray:i%19===0
  }));
  function resize(){
    w=intro.clientWidth;
    h=intro.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(1850000/(w*h)));
    canvas.width=Math.round(w*dpr);
    canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.globalCompositeOperation="lighter";
    size=box.offsetWidth;
    left=(w-size)/2;top=(h-box.offsetHeight)/2;
    x0=w/2;
    y0=top+box.offsetHeight*.456;
    wake();
  }
  function atmosphere(t,alpha){
    for(const p of air) {
      const x=p.x*w+Math.sin(t*p.v+p.phase)*10;
      const y=h*((p.y+1-(t*(4+p.z*15)/h)%1)%1);
      const cover=Math.abs(x-x0)<size*.52 && y>=top && y<top+size*1.5;
      if(cover)continue;
      const f=.45+.45*Math.sin(p.phase+t*p.v*2.25);
      stamp(p.z>.82?glow:mote,x+driftX*p.z*5,y+driftY*p.z*5,1.5+Math.pow(p.z,3)*10,f*alpha*(p.z>.82?.42:.81));
    }
  }
  function jewel(t,alpha,spark){
    for(let i=0;i<facets.length;i++){
      const [u,v]=facets[i];
      const phase= .5+.5*Math.cos(t*(1.1+.09*(i%5))+i*2.401);
      const bright=Math.pow(phase,23);
      stamp(star,left+u*size,top+size*1.5*v,size*(.013+bright*.027),alpha*bright*.94);
    }
    // Tiny suspended gold filings catch light in the same eight directions as the clasp.
    for(const p of dust) {
      const a=p.a+t*p.speed;
      const shine=Math.pow(.5+.5*Math.cos(8*a),4);
      const x=p.d*Math.cos(a);
      const y=p.d*Math.sin(a)*.78;
      const luminance=.5+.5*Math.sin(t*(.64+p.z*3)+p.b*tau);
      const show=clamp(1.24-p.d*3.7)*clamp((p.d-.038)*19);
      const b=alpha*show*(.05+.9*luminance)*(.53+shine*.62+over*.35);
      stamp(p.ray?star:mote,x0+x*size,y0+y*size,size*p.z*(p.ray?.024:.009),b);
    }
    const phase=t*1.66;
    const crown=.5+.5*Math.cos(phase);
    stamp(glow,x0,y0,size*.22,(.065+.048*crown+over*.08)*alpha);
    for(let i=0;i<8;i++){
      const pulse=Math.pow(.5+.5*Math.sin(phase*1.2-i*2.4),16);
      const radius=size*(i%2?.119:.084);
      stamp(star,x0+radius*Math.cos(i*tau/8),y0+radius*Math.sin(i*tau/8),size*(.017+.047*pulse),pulse*alpha);
    }
    const turn=1.6*t;
    stamp(star,x0+size*.034*Math.cos(turn), y0+size*.034*Math.sin(turn),
          size*(.035+.04*crown),alpha*(.6+.4*crown));
    stamp(star,x0-size*.012,y0-size*.012,size*.058,alpha*Math.pow(crown,11)*.93);
    if(spark>0)stamp(star,x0,y0,size*.27,spark);
  }
  function unlock(elapsed) {
    // A column of light follows the first opening between the two covers.
    const bloom=Math.exp(-sq((elapsed-.52)*5.5));
    const beam=Math.exp(-sq((elapsed-.57)*7.5));
    const y=y0+(h*.5-y0)*clamp((elapsed-.28)*1.76);
    stamp(glow,x0,y,size*(.19+.63*bloom),bloom*.94);
    stamp(star,x0,y,size*(.12+.47*bloom),bloom);
    if(beam>.01){
      const r=size*(.009+.083*beam);
      ctx.globalAlpha=beam*.93;
      ctx.drawImage(glow,x0-r,top,r*2,size*1.5);
      ctx.globalAlpha=beam*.57;
      ctx.drawImage(star,x0-size*.6,y-r*.59,size*1.2,r*1.18);
    }
    const reach=Math.hypot(w,h)*.61;
    for(const p of shower) {
      const age=elapsed-.35-p.delay;
      if(age<0||age>1.1)continue;
      const depth=1/(1-p.z*age*.69);
      const d=p.r*reach*(1-Math.exp(-age*2.27))*depth;
      const a=p.a+.34*age*(1-p.z);
      const x=x0+Math.cos(a)*d;
      const y=y0+Math.sin(a)*d+53*age*age;
      const len=depth*(1+p.z*3);
      const alpha=clamp(age*12)*clamp(1.3-age*1.68);
      if(p.ray)stamp(star,x,y,len*3.25,alpha);
      else {
        stamp(mote,x,y,len,alpha);
        ctx.globalAlpha=alpha*.6;
        ctx.strokeStyle="#ffe2a2";
        ctx.lineWidth=.35+depth*.45;
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.lineTo(x-Math.cos(a)*len*2.6,y-Math.sin(a)*len*2.6);
        ctx.stroke();
      }
    }
  }
  function frame(now){
    request=0;
    if(document.hidden)return;
    const elapsed=openedAt===null?-1:Math.max(0,(now-openedAt)/1000);
    if(elapsed>1.55 || (elapsed>=0&&reduce.matches)){
      ctx.clearRect(0,0,w,h);
      return;
    }
    if(!reduce.matches)request=requestAnimationFrame(frame);
    if(elapsed<0 && now-previous<27 && !reduce.matches)return;
    previous=now;
    ctx.clearRect(0,0,w,h);
    const t=reduce.matches?3.14:now*.001;
    const alpha=clamp(1-elapsed*2.25);
    atmosphere(t,clamp(1-elapsed*1.16));
    if(alpha)jewel(t,alpha,elapsed>0?clamp(elapsed*4):0);
    if(elapsed>=0)unlock(elapsed);
    ctx.globalAlpha=1;
  }
  function wake(){
    if(!request&&!document.hidden)request=requestAnimationFrame(frame);
  }
  function tilt(x,y){
    driftX=x;driftY=y;
    mount.style.setProperty("--yaw",(x*2.12)+"deg");
    mount.style.setProperty("--pitch",(-y*1.65)+"deg");
  }
  intro.addEventListener("pointermove",event=>{
    if(reduce.matches||openedAt!==null||!hover.matches)return;
    tilt(2*event.clientX/w-1,2*event.clientY/h-1);
  });
  intro.addEventListener("pointerleave",()=>tilt(0,0));
  button.addEventListener("pointerenter",()=>{over=1});
  button.addEventListener("pointerleave",()=>{over=0});
  button.addEventListener("click",()=>{
    openedAt=performance.now();
    tilt(0,0);
    wake();
  });
  replay.addEventListener("click",()=>{openedAt=null;over=0;wake()});
  document.addEventListener("visibilitychange",wake);
  reduce.addEventListener?.("change",wake);
  window.addEventListener("resize",resize);
  resize();
})();
