// A hanging bell, candlelit glass and the flight of the first spark.
(() => {
  "use strict";
  window.WinterFoyer = true;
  const intro=document.getElementById("intro");
  const canvas=document.getElementById("glints");
  const arm=intro.querySelector(".pendulum");
  const chime=arm.querySelector(".case");
  const room=intro.querySelector(".lodge");
  const view=room.querySelector(".vista");
  const leaves=intro.querySelector(".casements");
  const west=leaves.firstElementChild,east=leaves.lastElementChild;
  const zone=document.getElementById("tree-frame");
  const button=document.getElementById("open-globe");
  const replay=document.getElementById("replay");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const ctx=canvas.getContext("2d");
  if(!ctx)return;

  const {sin,cos,exp,pow,PI,min,max,sqrt}=Math, TAU=2*PI;
  const sat=n=>min(1,max(0,n));
  const ease=n=>{const a=sat(n);return a*a*(3-2*a)};
  const pulse=n=>exp(-n*n);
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

  // All coordinates stay in CSS pixels; only the backing store uses DPR.
  let w,h,d,x,hook,stem,tx,ty,unit,block,signature,frameWidth,frameHeight,top,left;
  let begin=null,loop=0,last=-100,layout,initial=0,kick=1,tilt=0;
  let hiddenAt=null,slept=0,paused=[];
  let dx=0,dy=0,px=0,py=0,hover=0,near=0,mode="";
  const field=sample(low?400:820,i=>({
    u:rand(),v:rand(),z:rand()**2.3,a:TAU*rand(),r:rand(),warm:i%5===0
  }));
  const motes=sample(low?134:256,()=>({
    u:rand(),v:rand(),z:rand(),s:rand(),a:rand()*TAU
  }));
  const sparks=sample(low?315:760,i=>({
    phase:rand()*TAU,delay:rand()*.55,speed:rand(),z:rand(),long:i%17===0
  }));
  // Set within each of the three compositions, in fractions of the opening.
  const accents={
    tall:{
      flame:[[.047,.839],[.087,.873],[.908,.868],[.946,.839]],
      pine:[[.103,.015],[.064,.037],[.886,.012],[.961,.057]],
      roofs:[[.136,.836],[.233,.843],[.347,.849],[.758,.837],[.858,.843]],
      lake:.86,arch:.032
    },
    square:{
      flame:[[.037,.651],[.063,.711],[.086,.773],[.914,.771],[.941,.711],[.966,.653]],
      pine:[[.03,.07],[.083,.015],[.917,.016],[.96,.071]],
      roofs:[[.152,.865],[.234,.852],[.34,.872],[.762,.85],[.854,.863]],
      lake:.883,arch:.05
    },
    wide:{
      flame:[[.032,.555],[.058,.663],[.079,.731],[.926,.72],[.951,.646],[.975,.566]],
      pine:[[.038,.079],[.071,.016],[.961,.064],[.923,.016]],
      roofs:[[.19,.807],[.258,.833],[.338,.861],[.779,.831],[.853,.827]],
      lake:.881,arch:.047
    }
  };
  function resize(){
    w=intro.clientWidth;h=intro.clientHeight;
    if(!w||!h)return;
    const v=view.getBoundingClientRect(),f=zone.getBoundingClientRect();
    frameWidth=v.width;frameHeight=v.height;top=v.top;left=v.left;
    d=chime.offsetWidth;x=w/2;hook=arm.offsetTop;stem=chime.offsetTop;
    signature=intro.querySelector(".inscription").getBoundingClientRect();
    unit=min(f.height/7.34,f.width/5.1);
    tx=f.left+f.width*.5;
    ty=f.top+f.height*.5+unit*2.85;
    const ratio=min(devicePixelRatio||1,3,sqrt((low?1800000:8294400)/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.globalCompositeOperation="lighter";
    const aspect=w/h;
    mode=aspect<=.7?"tall":aspect<=4/3?"square":"wide";
    layout=accents[mode];
    // Extend the ambient light behind the device cutouts, while keeping
    // the crest, candle flames and all lettering inside the visible area.
    const insets=top>0||left>0||v.bottom<h;
    view.classList.toggle("underlay",insets);
    if(insets)view.style.setProperty("--wood",'url("vesper-'+mode+'.webp")');
    block=min(1.85,max(.6,sqrt(frameWidth*frameHeight/780000)));
    leaves.style.perspective=w*1.35+"px";
    wake();
  }
  function windowLight(t,a){
    const at=(p,i,type)=>{
      const [u,v]=p,xx=left+u*frameWidth,yy=top+v*frameHeight;
      const r=block*(type===0?32:19);
      const f=t*2.53+1.632*i;
      const flicker=.62+.2*sin(f*1.26)+.09*cos(i+f*5.2)+.07*sin(i+f*3.74);
      if(type===0){
        stamp(halo,xx,yy,r*2.12,a*(.22+flicker*.27));
        stamp(gold,xx+.58*sin(4*f),yy-1.5*flicker,r*.39,a*(.34+.37*flicker));
      }else if(type===1){
        const shine=pow(.5+.5*cos(f*.69),3);
        stamp(halo,xx,yy,r*1.74,a*(.12+.5*shine));
        stamp(star,xx,yy,r*(.39+.93*shine),a*shine);
      }else{
        stamp(halo,xx,yy,r*.61,a*(.16+.35*flicker));
        // Short glints in the lake directly below the village.
        ctx.fillStyle="#ffbd6e";
        for(let j=0;j<9;j++){
          const phase=t*2.22+j*2.6+i;
          const y=top+frameHeight*(layout.lake+.0055*j);
          ctx.globalAlpha=a*(.052+.081*(.5+.5*sin(phase*1.3)))*(1-j*.09);
          ctx.fillRect(xx+sin(phase)*block*2.4,y,block*(2+cos(phase))*(1+j*.24),.74*block);
        }
      }
    };
    layout.flame.forEach((p,i)=>at(p,i,0));
    layout.pine.forEach((p,i)=>at(p,i,1));
    layout.roofs.forEach((p,i)=>at(p,i,2));
  }
  function quietSky(t,a,bx,by){
    const count=min(field.length,Math.round((low?175:275)*block*1.8));
    for(let i=0;i<count;i++){
      const p=field[i],z=p.z;
      const u=(p.u+1+.014*sin(p.a+t*.46)+.012*t*(.28+z))%1;
      const v=(p.v+t*(.008+.029*z))%1;
      const sx=left+frameWidth*u+px*z*8;
      const sy=top+frameHeight*v+py*z*6;
      // Fade behind the arch, the pendant, the lettering and the sill.
      if(u<.05||u>.95||v>layout.lake||v<layout.arch+.2*pow(Math.abs(u-.5)*2,4))continue;
      const ex=(sx-bx)/d,ey=(sy-by)/d;
      const inBell=Math.abs(ex)<.35&&ey>-.39&&ey<.417;
      const inTitle=sy>signature.top&&sy<signature.bottom&&sx>signature.left&&sx<signature.right;
      if(inBell&&z<.94)continue;
      const envelope=sat((layout.lake-v)*12)*sat((v-layout.arch)*14);
      const alpha=a*envelope*(.26+.52*(.5+.5*sin(t*(.8+p.r)+p.a)))*(inBell?.24:inTitle?.35:1);
      const r=block*(.75+z*(1.34+2.41*p.r));
      if(z>.942&&p.r>.5)stamp(lens,sx,sy,block*(5+9*p.r),alpha*.51);
      else stamp(p.warm?gold:snow,sx,sy,r,alpha);
      if(i%17===1){
        const k=pow(.5+.5*sin(t*1.4+p.a),8);
        stamp(star,sx,sy,block*(3+13*k),alpha*k);
      }
    }
    // Warm dust rises with the air from the candles, framing the bell.
    for(const p of motes){
      const progress=(p.u+t*(.059+.079*p.z))%1;
      const side=p.s>.5?1:-1;
      const outward=.27+.39*progress+.26*p.v+.035*cos(p.a+t*.72);
      const sx=bx+side*d*outward+px*7*p.z;
      const sy=by+d*(.51-progress*.93+.093*sin(p.a+progress*6+t*.42));
      if(sx<left+frameWidth*.08||sx>w-left-frameWidth*.08||sy<hook+.017*h)continue;
      const light=a*sin(PI*progress)*(.12+.63*pow(.5+.5*sin(t*2+p.a),3))*(.76+near*.37);
      stamp(p.z>.96?star:gold,sx,sy,d*(p.z>.96?.025:.002+.005*p.z),light);
    }
  }

  const facets=[
    [.5,.098,.49],[.479,.212,.75],[.527,.248,.61],[.37,.368,.74],
    [.511,.545,.71],[.754,.688,.6],[.298,.742,.66],[.188,.844,.98],[.707,.802,.7],
    [.406,.931,.76],[.493,.855,.37]
  ];
  function metal(t,a,angle,e){
    ctx.save();ctx.translate(x,hook);ctx.rotate(angle);ctx.translate(-.5*d,stem);
    for(let i=0;i<facets.length;i++){
      const [u,v,strength]=facets[i];
      const brightness=pow(.5+.5*sin(t*(.94+.051*i)+i*2.39996+angle*20),35);
      stamp(star,d*u,d*v,d*(.012+.061*brightness),a*brightness*strength);
    }
    const glimmer=.5+.5*cos(t*1.69);
    stamp(halo,d*.497,d*.228,d*.067,a*(.28+.51*glimmer));
    stamp(star,d*.486,d*.201,d*(.027+glimmer*.047),a*(.26+.56*glimmer));
    stamp(halo,d*.5,d*.607,d*.102,a*(.37+.46*near));
    stamp(star,d*.5,d*.607,d*(.037+.052*(1-glimmer)),a*(.38+.38*near+.34*(1-glimmer)));
    const point=.475+.225*sin(t*1.07+angle*12+px*.77);
    const lip=.809+.049*pow((point-.48)*3.1,2);
    stamp(halo,d*point,d*lip,d*.068,a*(.29+near*.38));
    const strike=pulse((e-.156)*13);
    const warm=.22+.17*glimmer+near*.46+strike*.82;
    stamp(halo,d*.494,d*.879,d*(.059+warm*.085),a*warm);
    stamp(star,d*.493,d*.872,d*(.03+warm*.065),a*warm);
    ctx.restore();
  }

  // Each half-window turns on its outside hinge. Project the leading rails
  // through the same perspective as the glass to open the view behind it.
  function openWindow(e){
    const reveal=ease((e-.483)/.783);
    const opening=1.14*reveal;
    const ratio=opening/2.7;
    const turn=Math.acos((1-opening)/Math.hypot(1,ratio))-Math.atan(ratio);
    const gap=opening*.5;
    const inset=max(0,(.5-gap)*100);
    const start=ease((e-.317)/.202),end=1-ease((e-1.065)/.142);
    const cy=hook+stem+.85*d;
    // A line of light travels from the bell to the top and bottom hinges.
    const distance=1-ease((e-.33)/.175);
    const center=cy/h*100,front=1-distance;
    const mask=distance?"linear-gradient(transparent "+(center*distance-9)+"%, black "+(center*distance+5)+"%, black "+(center+(100-center)*front-5)+"%, transparent "+(center+(100-center)*front+9)+"%)":"none";
    leaves.style.webkitMaskImage=mask;
    leaves.style.maskImage=mask;
    leaves.style.setProperty("--shine",String(ease((e-.484)/.188)));
    leaves.style.visibility=start>0&&end>0?"visible":"hidden";
    leaves.style.opacity=(start*end).toFixed(3);
    west.style.transform="rotateY("+(-turn)+"rad)";
    east.style.transform="rotateY("+turn+"rad)";
    leaves.style.setProperty("--catch",20+76*reveal+"%");
    room.style.clipPath="polygon(0 0,"+inset+"% 0,"+inset+"% 100%,"+(100-inset)+"% 100%,"+(100-inset)+"% 0,100% 0,100% 100%,0 100%)";
    room.style.opacity=String(1-ease((e-1.041)/.153));
    if(start*end>.01){
      const flicker=pulse(8*(e-.486));
      for(const side of [-1,1]){
        const rail=x+side*w*gap;
        stamp(halo,rail,cy,d*(.107+.17*flicker),start*end*.43);
        stamp(star,rail,cy,d*(.063+.115*flicker),start*end*.74);
        for(let j=0;j<70;j++){
          const p=motes[j];
          const sy=h*(p.u+e*.09)%h;
          const s=sin(7*e+p.a);
          stamp(p.z>.91?star:gold,rail+side*block*(1+s*4+p.z*9),sy,block*(p.z>.91?11:2.8),start*end*(.42+.35*s));
        }
      }
    }
  }
  const struckAngle=e=>initial*cos(11.1*e)*exp(-1.75*e)+kick*.232*sin(11.1*e)*exp(-1.58*e);
  function lightTheTree(e){
    // A single star leaves the clapper and lands at the foot of the fir
    // just before the model begins to grow (t = 1.26).
    if(e<.16)return;
    const length=stem+.867*d,angle=struckAngle(.16);
    const ox=x-length*sin(angle),oy=hook+length*cos(angle);
    const r=min(d,unit*5.4);
    const position=time=>{
      const u=ease((time-.16)/.895);
      const s=sin(u*PI);
      return [ox+(tx-ox)*u+kick*s*r*.164*sin(u*TAU-.19),oy+(ty-oy)*u-r*.118*s];
    };
    const [sx,sy]=position(e),fade=1-ease((e-1.08)/.47);
    const bloom=pulse((e-1.055)*8);
    for(let j=0;j<80;j++){
      const when=e-j*.00304;if(when<.16)break;
      const [xx,yy]=position(when);
      const light=fade*pow(1-j/80,1.53);
      const spread=d*j*.00046;
      stamp(gold,xx,yy,d*.009,light*.46);
      stamp(j%19?gold:star,xx+spread*sin(j*2.3999),yy+spread*cos(j*2.3999),
        d*(j%19?.004:.02),light);
    }
    stamp(halo,sx,sy,r*(.162+.21*bloom),fade*.78);
    stamp(star,sx,sy,r*(.102+.252*bloom),fade);
    const flight=Math.hypot(w,h)*.75;
    for(const p of sparks){
      const age=e-.16-p.delay;
      if(age<0)continue;
      const fan=1-exp(-age*4.74);
      const spill=ease((e-.57)/.47);
      const wind=age*1.72*(.24+p.z);
      const angle=p.phase+wind+spill*.43;
      const f=max(0,e-.83-.37*p.delay);
      const k=1/max(.32,1-p.z*f);
      const dist=r*fan*(.102+p.speed*.58)*(1-.86*spill)+flight*f*k*(.23+p.speed);
      const xx=sx+cos(angle)*dist;
      const yy=sy+sin(angle)*dist*(.72+.28*spill)+f*f*57;
      const size=(.67+p.z*1.67)*k*block;
      const alpha=ease(age/.14)*(.25+.46*p.speed)*(.47+.48*spill)*(1-ease((e-1.19)/.441));
      stamp(p.long?star:gold,xx,yy,size*(p.long?4.8:1),alpha);
      if(f>.061&&p.z>.5)for(let j=1;j<5;j++){
        const behind=size*j*.9;
        stamp(gold,xx-cos(angle)*behind,yy-sin(angle)*behind,size*(1-.11*j),alpha*(1-j*.199));
      }
    }
  }

  function frame(now){
    loop=0;
    if(document.hidden)return;
    const e=begin===null?-1:max(0,(now-begin)*.001);
    if(e>1.67||(e>=0&&reduce.matches)){
      ctx.clearRect(0,0,w,h);
      leaves.style.visibility="hidden";
      room.style.opacity="0";arm.style.opacity="0";
      return;
    }
    if(!reduce.matches)wake();
    if(e<0&&!reduce.matches&&now-last<(low?33:23))return;
    const t=reduce.matches?2.06:(now-slept)*.001;
    const k=1-exp(-min(80,now-last)*.0072);
    last=now;
    px+=(dx-px)*k;py+=(dy-py)*k;near+=(hover-near)*k;
    const angle=e>=0?struckAngle(e):reduce.matches?0:
      .021*sin(1.41*t)+.006*sin(.613*t)+px*.026;
    tilt=angle;
    const bx=x-(stem+.5*d)*sin(angle),by=hook+(stem+.5*d)*cos(angle);
    arm.style.transform="rotate("+angle+"rad)";
    const bellFade=1-ease((e-.224)/.278);
    ctx.clearRect(0,0,w,h);
    const light=1-ease((e-.29)/.39);
    if(light){
      if(view.classList.contains("painted"))windowLight(t,light);
      quietSky(t,light,bx,by);
    }
    if(bellFade)metal(t,bellFade,angle,e);
    if(e>=0){
      arm.style.opacity=String(bellFade);
      openWindow(e);
      lightTheTree(e);
    }
    ctx.globalAlpha=1;
  }
  function wake(){if(!loop&&!document.hidden)loop=requestAnimationFrame(frame)}
  button.addEventListener("pointermove",event=>{
    if(reduce.matches||begin!==null||event.pointerType!=="mouse")return;
    dx=event.clientX/w*2-1;dy=event.clientY/h*2-1;
    hover=sat(1-Math.hypot(event.clientX-x,event.clientY-hook-stem-d*.5)/d*1.64);
  });
  button.addEventListener("pointerleave",()=>{dx=dy=hover=0});
  button.addEventListener("click",event=>{
    if(begin!==null||button.disabled)return;
    kick=event.clientX>x?1:-1;
    initial=tilt;
    begin=performance.now();
    intro.classList.add("animated");
    wake();
  });
  replay.addEventListener("click",()=>{
    begin=null;dx=dy=hover=px=py=near=tilt=0;last=-100;
    intro.classList.remove("animated");
    room.removeAttribute("style");
    leaves.style.visibility="hidden";
    arm.removeAttribute("style");
    resize();
  });
  view.querySelector("img").addEventListener("load",wake);
  addEventListener("resize",resize);
  window.visualViewport?.addEventListener("resize",resize);
  // The fir and music stop while the viewer is away. Hold both the
  // painted spark and the CSS fades, including the delayed cover hide.
  document.addEventListener("visibilitychange",()=>{
    const now=performance.now();
    if(document.hidden){
      if(hiddenAt!==null)return;
      hiddenAt=now;
      cancelAnimationFrame(loop);loop=0;
      if(begin!==null&&now-begin<2350){
        paused=(intro.parentElement.getAnimations?.({subtree:true})||[])
          .filter(a=>a.playState==="running");
        for(const a of paused)a.pause();
      }
      return;
    }
    if(hiddenAt!==null){
      const gap=now-hiddenAt;
      slept+=gap;
      if(begin!==null)begin+=gap;
      hiddenAt=null;
      for(const a of paused)if(a.playState==="paused")a.play();
      paused=[];
    }
    wake();
  });
  reduce.addEventListener?.("change",wake);
  resize();
})();
