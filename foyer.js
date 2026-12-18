// Three depths of snow, light moving through the glass and a flight of stardust.
(() => {
  "use strict";
  const intro=document.getElementById("intro");
  const canvas=document.getElementById("glints");
  const globe=intro.querySelector(".case");
  const zone=document.getElementById("tree-frame");
  const button=document.getElementById("open-globe");
  const replay=document.getElementById("replay");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const ctx=canvas.getContext("2d");
  if(!ctx)return;

  const {sin,cos,exp,pow,PI,min,max,sqrt}=Math, TAU=2*PI;
  const sat=n=>min(1,max(0,n));
  const ease=n=>{const a=sat(n);return a*a*(3-2*a)};
  const bell=n=>exp(-n*n);
  const low=navigator.hardwareConcurrency<=4||navigator.deviceMemory<=2;
  let seed=26122026;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const sample=(count,maker)=>Array.from({length:count},(_,i)=>maker(i));
  function sprite(stops,flare=false){
    const tile=document.createElement("canvas");
    tile.width=tile.height=128;
    const c=tile.getContext("2d"),g=c.createRadialGradient(64,64,0,64,64,64);
    for(const [s,col] of stops)g.addColorStop(s,col);
    c.fillStyle=g;c.fillRect(0,0,128,128);
    if(flare){
      c.translate(64,64);c.globalCompositeOperation="lighter";
      const light=c.createLinearGradient(0,0,64,0);
      light.addColorStop(0,"#fffef0");light.addColorStop(.18,"#fff1ccdb");light.addColorStop(1,"#ffdd7700");
      for(let i=0;i<8;i++){
        c.save();
        if(i%2)c.scale(.4,.6);
        c.fillStyle=light;c.beginPath();c.moveTo(0,-4.6);
        c.quadraticCurveTo(4,-1,64,0);c.quadraticCurveTo(4,1,0,4.6);c.fill();
        c.restore();c.rotate(PI/4);
      }
    }
    return tile;
  }
  const gold=sprite([[0,"#fffff1"],[.19,"#fff2ac"],[.42,"#ffb3399c"],[1,"#ff9b1800"]]);
  const halo=sprite([[0,"#fffde3"],[.1,"#ffe18fde"],[.32,"#ffad4851"],[1,"#e0790100"]]);
  const snow=sprite([[0,"#f9ffff"],[.28,"#e6f4ffff"],[.59,"#cde5ffaa"],[1,"#98bbff00"]]);
  const lens=sprite([[0,"#fff2db96"],[.52,"#ffe3bd73"],[.72,"#ffeeda85"],[1,"#fff4cf00"]]);
  const star=sprite([[0,"white"],[.06,"#fffbe5"],[.19,"#ffe08473"],[.55,"#ffa52e22"],[1,"#ffae3c00"]],true);
  function stamp(texture,x,y,r,a){
    if(a<.012||r<.25||x<-r||x>w+r||y<-r||y>h+r)return;
    ctx.globalAlpha=sat(a);ctx.drawImage(texture,x-r,y-r,r*2,r*2);
  }

  let w,h,d,x,y,tx,ty,unit,begin=null,last=-100,loop=0;
  let dx=0,dy=0,px=0,py=0,hot=0;
  const air=sample(low?295:565,i=>({
    u:rand(),v:rand(),z:rand()**3,a:TAU*rand(),r:rand(),warm:i%4===0
  }));
  const flakes=sample(low?149:286,()=>({
    x:rand()*2-1,z:rand()*2-1,y:rand(),v:.048+.105*rand(),phase:TAU*rand(),r:rand()
  }));
  const line=sample(low?680:1220,i=>({
    u:rand(),a:rand()*TAU,g:rand()**3,s:rand(),bright:i%37===0
  }));
  const blast=sample(low?590:1060,i=>({
    a:rand()*TAU,v:.25+rand(),z:rand(),lag:rand()*.37,ray:i%19===0
  }));
  const facets=[
    [.241,.208],[.719,.166],[.098,.398],[.874,.587],[.223,.746],[.828,.742],
    [.147,.867],[.336,.804],[.736,.873],[.811,.819],[.255,.954],[.642,.974],
    [.393,.341],[.439,.39],[.512,.446],[.314,.51],[.55,.502],[.61,.585],
    [.208,.352],[.185,.426],[.211,.52],[.808,.458],[.792,.512],[.736,.484],
    [.695,.369],[.658,.298],[.577,.336],[.46,.195],[.596,.157],[.284,.23]
  ];

  function resize(){
    const r=globe.getBoundingClientRect(),f=zone.getBoundingClientRect();
    w=intro.clientWidth;h=intro.clientHeight;
    if(!w||!h)return;
    const ratio=min(devicePixelRatio||1,3,sqrt((low?1600000:8294400)/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.globalCompositeOperation="lighter";
    d=r.width;x=r.left+d*.498;y=r.top+d*.425;
    unit=min(f.height/7.34,f.width/5.1);tx=f.left+f.width/2;ty=f.top+f.height/2-unit*.08;
    wake();
  }

  function snowfall(t,fade){
    // Foreground flakes and bokeh have more parallax. The distant layer is
    // occluded by both the globe and the opaque enamel pedestal.
    for(const p of air){
      const depth=.18+p.z;
      const sx=w*((p.u+1+.013*sin(p.a+t*.46)+.019*t*depth)%1)+px*depth*10;
      const sy=(h*p.v+t*(7+27*depth)+py*depth*6+h)%h;
      const u=(sx-x)/d,v=(sy-y)/d;
      const object=u*u+v*v<.176||Math.abs(u)<.387&&v>.309&&v<.56;
      if(object&&p.z<.84)continue;
      const twinkle=.5+.5*sin(t*(.85+p.r)+p.a);
      const brightness=(.21+.55*twinkle)*fade*(object?.26:sy<y-.49*d?.64:1);
      if(p.z>.924)stamp(lens,sx,sy,6+11*p.r,brightness*.46);
      else stamp(p.warm?gold:snow,sx,sy,(.65+depth*(.92+2.25*p.r))*min(1.35,d/368),brightness);
    }
  }

  function crystal(t,a){
    // Uniform snowfall in a sphere. The width of each vertical chord varies
    // with the flake's depth; moving it around Y redistributes the snow.
    for(const p of flakes){
      const rr=p.x*p.x+p.z*p.z;
      if(rr>.96)continue;
      const phase=t*(.31+p.v)+.19*sin(t*.9+p.phase)+px*.09;
      const chord=sqrt(1-rr);
      const q=2*((p.y+t*p.v)%1)-1;
      const u=cos(phase)*p.x+sin(phase)*p.z, z=cos(phase)*p.z-sin(phase)*p.x;
      const v=chord*q;
      if(v>.648)continue;
      const shine=.6+.38*cos(p.phase+t*2.16);
      const alpha=(1-q*q)*a*(z>0?.92:.4)*shine;
      stamp(snow,x+.4*d*u,y+.4*d*v,d*(.0018+.003*p.r)*(1+z*.36),alpha);
    }
    for(let i=0;i<facets.length;i++){
      const [u,v]=facets[i];
      const freq=1.1+.13*(i%7);
      const flare=pow(.5+.5*sin(t*freq+i*2.4),24);
      const sx=x+(u-.498)*d,sy=y+(v-.425)*d;
      stamp(star,sx,sy,d*(.012+.035*flare),a*flare*.94);
      if(i>17)stamp(halo,sx,sy,d*.036,a*(.18+.33*flare));
    }
    const shine=.53+.47*sin(t*1.92);
    // Light from the ruby and distant star is reflected in the curved rim.
    for(const v of [-.298,.434]){
      const b=v>0?1-shine:shine;
      const light=a*(v>0?.48:1);
      stamp(halo,x,y+v*d,d*(.095+.043*b),light*(.2+.39*b+hot*.15));
      stamp(star,x,y+v*d,d*(.041+.072*b),light*(.39+.51*b));
    }
    for(let i=0;i<2;i++){
      const phi=(i?-.45:-2.42)+.17*sin(t*.73+2*i)+px*.13;
      const strength=pow(.5+.5*cos(1.1*t+i*2.8),6);
      stamp(star,x+d*.408*cos(phi),y+d*.408*sin(phi),d*.054,strength*a);
    }
  }

  // A fine orbit around the glass. Its rear half disappears behind the
  // curved silhouette, with a moving bright head and a long gilded tail.
  function orbit(t,e){
    const wind=ease(e/.74),fade=1-ease((e-.27)/.46);
    const phase=t*.68+wind*4.6;
    for(const p of line){
      const u=(p.u+.033*t)%1,angle=u*TAU-.38+wind*4;
      const trail=pow(.5+.5*cos(phase-angle),9);
      const jitter=(.008+p.g*.054)*(.6+.5*trail);
      const r=.54+.023*sin(2*angle+t*.51)+jitter*sin(p.a+t*.77);
      const z=r*cos(angle);
      const sx=sin(angle)*r, sy=z*.19-.29*sx+.127+.05*sin(angle*2+t*.38)+jitter*cos(p.a+.57*t);
      if(z<0&&sx*sx+sy*sy<.176)continue;
      const front=z>0?1:.61;
      const light=fade*front*(.23+trail*.77+.09*hot)*(.57+.42*sin(p.a*13.+t*2.7));
      const size=d*(p.bright?.017:.002+.0038*p.s);
      stamp(p.bright?star:gold,x+d*sx,y+d*sy,size,light);
    }
  }
  function release(e){
    // Unwind the constellation, follow its light into the new camera's
    // optical centre, and send the closest sparks past the viewer.
    const go=ease((e-.08)/.71),charge=bell((e-.29)*6),bloom=bell((e-.735)*5.2);
    const sx=x+(tx-x)*go,sy=y-.298*d+(ty-y+.298*d)*go;
    const radius=min(d,unit*5.4);
    stamp(halo,x,y+.434*d,d*(.14+.36*charge),charge);
    stamp(star,x,y+.434*d,d*.27,charge);
    stamp(halo,sx,sy,radius*(.16+.47*bloom),.69*charge+bloom);
    stamp(star,sx,sy,radius*(.05+.42*bloom),charge+bloom);
    const flight=Math.hypot(w,h)*.84;
    for(const p of blast){
      const age=e-p.lag;
      if(age<0)continue;
      const pull=ease(age/.54);
      const f=max(0,age-.5);
      const k=1/max(.18,1-p.z*f);
      const theta=p.a+2.54*pull+.38*f;
      const r=(1-pull)*d*.425*p.v+flight*f*k*p.v;
      const xx=sx+cos(theta)*r,yy=sy+sin(theta)*r+f*f*25;
      const len=(.85+p.z*2.4)*k;
      const a=ease(age*5)*(1-ease((f-.17)/.71))*(.42+.54*p.v);
      if(p.ray)stamp(star,xx,yy,len*4.2,a);
      else{
        stamp(gold,xx,yy,len,a);
        if(f>.04&&p.z>.42){
          for(let i=1;i<=6;i++){
            const tail=len*i*.62;
            stamp(gold,xx-cos(theta)*tail,yy-sin(theta)*tail,len*(1-i*.08),a*.78*(1-i/7));
          }
        }
      }
    }
  }
  function frame(now){
    loop=0;
    if(document.hidden)return;
    const e=begin===null?-1:max(0,(now-begin)*.001);
    if(e>1.68||(e>=0&&reduce.matches)){ctx.clearRect(0,0,w,h);return}
    if(!reduce.matches)wake();
    if(e<0&&!reduce.matches&&now-last<(low?33:23))return;
    last=now;
    ctx.clearRect(0,0,w,h);
    const t=reduce.matches?1.9:now*.001;
    px+=(dx-px)*.09;py+=(dy-py)*.09;
    const opacity=1-ease((e-.17)/.59);
    if(opacity){
      snowfall(t,opacity);
      crystal(t,opacity);
      orbit(t,e);
    }
    if(e>=0)release(e);
    ctx.globalAlpha=1;
  }
  function wake(){if(!loop&&!document.hidden)loop=requestAnimationFrame(frame)}
  button.addEventListener("pointermove",e=>{
    if(reduce.matches||begin!==null||e.pointerType!=="mouse")return;
    dx=(e.clientX/w-.5)*2;dy=(e.clientY/h-.5)*2;
    hot=sat(1-Math.hypot(e.clientX-x,e.clientY-y)/d*1.78);
  });
  button.addEventListener("pointerleave",()=>{dx=dy=hot=0});
  button.addEventListener("click",()=>{begin=performance.now();wake()});
  replay.addEventListener("click",()=>{begin=null;dx=dy=hot=0;wake()});
  window.addEventListener("resize",resize);
  document.addEventListener("visibilitychange",wake);
  reduce.addEventListener?.("change",wake);
  resize();
})();
