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

  // A printed brass chapter ring. Distances are per thousand units of
  // the glass artwork. This layer is repainted only if its resolution changes.
  const plate=document.getElementById("meridian");
  const brass=plate.getContext("2d");
  let plateSize=0;
  function engrave(ratio){
    const length=min(2688,Math.ceil(d*1.24*ratio));
    if(!brass||length===plateSize||length<=0)return;
    plateSize=plate.width=plate.height=length;
    const c=brass;
    c.translate(length/2,length/2);c.scale(length/1240,length/1240);
    const stop=(g,colors)=>{colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g};
    const golds=["#7f4720","#d9a255","#fff1b3","#aa6d30","#edc176","#ffefb3","#be833d","#75401a","#ffd183","#fff6c5","#af7335"];
    const metal=stop(c.createLinearGradient(-395,-314,408,328),golds);
    const reverse=stop(c.createLinearGradient(396,-273,-337,233),golds);
    const blue=stop(c.createLinearGradient(-319,-444,217,378),["#061524","#163b4b","#041329","#061f2f","#030d18"]);
    const pale="#ffedb7",amber="#d9a965",dark="#512b10";
    const line=(p,color,width=1)=>{
      c.strokeStyle=color;c.lineWidth=width;c.stroke(p);
    };
    function path(data,fill,outline,width){
      const p=new Path2D(data);
      if(fill){c.fillStyle=fill;c.fill(p)}
      if(outline)line(p,outline,width);
    }
    function arc(r,color,thickness=1,start=-PI,end=PI){
      const p=new Path2D();
      p.arc(0,0,r,start-PI*.5,end-PI*.5);
      line(p,color,thickness);
    }
    function pearl(x,y,r,fill){
      c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill();
    }
    function halo(x,y,r,color){
      const light=c.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,color);light.addColorStop(1,"transparent");
      pearl(x,y,r,light);
    }
    function stone(x,y,r){
      c.save();c.translate(x,y);c.scale(r,r);
      pearl(0,0,1.33,reverse);pearl(0,0,1.18,dark);pearl(0,0,1.08,pale);
      for(let j=0;j<10;j++){
        path("M0 0 L0 -1.04 L.617 -.84 Z",["#fa7161","#c52d27","#810518","#61001a","#bc000b","#fe3728","#db4f28","#8b1721","#5b0811","#fa4a3b"][j]);
        c.rotate(TAU/10);
      }
      pearl(0,0,.679,stop(c.createLinearGradient(-.4,-.55,.3,.63),["#fa544e","#af0621","#470319","#d81422"]));
      pearl(-.39,-.54,.15,"#fffce7");pearl(-.12,-.7,.06,pale);
      c.restore();
    }
    // A shallow gilded compass on the ice. It has the same contact point
    // as the reflected image, including when the case is off-centre.
    c.save();c.translate(0,548);
    const footing=stop(c.createLinearGradient(-450,0,450,0),["#53351a50","#ffdd96a3","#6345287d","#deb574d1","#ffe7a6ed","#bb7e49aa","#754823ba","#eac6799c","#643f204d"]);
    function ellipse(r,e,start,end,color,thick){
      const p=new Path2D();p.ellipse(0,0,r,e,0,start,end);line(p,color,thick);
    }
    c.save();c.scale(1,.115);halo(0,4,527,"#ffb03a66");halo(0,9,469,"#020b19eb");c.restore();
    ellipse(454,43,0,TAU,footing,2);
    ellipse(438,39,0,TAU,footing,.77);
    ellipse(501,51,-.93,4.1,footing,1);
    for(let i=0;i<90;i++){
      const a=TAU*i/90;
      pearl(484*cos(a),48.4*sin(a),i%5===0?1.8:.73,footing);
    }
    for(const sign of [-1,1]){
      c.save();c.scale(sign*.861,1);
      path("M483 0 L524 -3 553 0 524 3Z",metal);
      pearl(551,0,2.5,pale);pearl(567,0,1.4,amber);
      c.restore();
    }
    c.restore();
    // Bevels alternate a cold occlusion line and a warm edge. A dark
    // enamel channel between the two rows carries the moving stars.
    const shade=c.createRadialGradient(0,0,411,0,0,559);
    shade.addColorStop(0,"#010613d1");shade.addColorStop(.49,"#03111b9e");shade.addColorStop(1,"#07131d00");
    pearl(0,0,559,shade);
    arc(449,"#010516c4",65);
    arc(448.5,blue,53);
    arc(420,"#663719",5);
    arc(421,metal,3.4);arc(423,reverse,1);
    arc(429,metal,1);arc(439,"#d9a968aa",.85);
    arc(464,"#debd7f9e",1);arc(469,reverse,1.42);
    arc(476,dark,4);arc(475.6,metal,3.12);arc(477.25,reverse,.89);
    arc(481.5,"#ebc98a7d",.88);
    for(let j=0;j<360;j++){
      const t=TAU*j/360,s=sin(t),l=-cos(t);
      const height=j%15===0?10:j%5===0?6.5:2.8,r=430;
      const p=new Path2D();p.moveTo(r*s,r*l);p.lineTo((r+height)*s,(r+height)*l);
      line(p,j%5===0?metal:"#e5bb6aa5",j%5===0?1.52:.93);
      if(j%2===0)pearl(s*472,l*472,j%10===0?1.92:1.13,reverse);
    }
    for(let i=-3;i<=3;i++){
      const a=i*PI/6;
      arc(506.5,"#eac47a8c",.9,a-.158,a+.158);
      arc(501,"#ecce8759",.79,a-.244,a+.244);
      for(const b of [a-.172,a+.172])pearl(sin(b)*506.5,-cos(b)*506.5,1.76,metal);
    }
    // Small hour settings. Alternate engraved leaves with cut rubies
    // and a taller finial sitting precisely over the star in the snow.
    function leaf(left,large){
      c.save();c.scale(left,1);
      path("M3 3 C19 -16 45 16 65 -2 C52 6 42 -5 34 -6 C17 -9 9 -5 3 3",reverse);
      path("M6 7 C15 1 31 1 41 10 Q23 13 6 7Z",metal);
      path("M5 6 C25 -20 40 1 49 -18 Q41 -11 33 -12 Q14 -16 5 6Z",metal);
      if(large){
        path("M4 -6 C50 -55 59 11 85 -20 C100 -39 68 -41 72 -25 C74 -20 81 -20 81 -26",null,metal,1.7);
        path("M12 -13 Q24 -50 57 -44 Q37 -37 12 -13Z",reverse);
        path("M41 -16 C50 -23 60 -17 62 -10 C57 -13 51 -11 41 -16Z",metal);
        pearl(53,-44,2,pale);pearl(96,-18,2,metal);
        path("M52 -7 C73 2 103 -21 127 -15",null,metal,1.42);
      }
      c.restore();
    }
    for(let i=-4;i<=4;i++){
      c.save();c.rotate(i*PI/6);c.translate(0,-477);
      if(!i){
        c.save();c.translate(0,-11);
        halo(0,0,72,"#ffb33e63");
        leaf(-1,true);leaf(1,true);
        for(let j=0;j<8;j++){
          const tall=j%2===0;
          const end=j===0?-71:tall?-42:-31;
          path("M0 "+end+" L8 0H0Z",pale);
          path("M0 "+end+" L-8 0H0Z",metal);
          c.rotate(PI/4);
        }
        stone(0,0,10.72);
        pearl(0,-79,2.32,pale);
        c.restore();
      }else{
        if(i%2===0){leaf(-1,false);leaf(1,false)}
        path("M-19 0 Q-3 -3 0 -27 Q3 -3 19 0 Q3 4 0 14 Q-3 4 -19 0",metal);
        if(i%2===0)stone(0,-1.6,5.36);
        else pearl(0,-1.74,3.1,pale);
      }
      c.restore();
    }
  }
  // A turn of the enamel dial is slow. The streak nearest the cursor
  // takes on more light without moving the inscription or the glass.
  function heavens(t,e,alpha){
    const lift=ease((e+.025)/.72),radius=d*(.451+.062*lift);
    const phase=t*.044+lift*.43;
    ctx.save();
    ctx.translate(x,y);ctx.rotate(phase);
    ctx.strokeStyle="#f6d597";ctx.fillStyle="#ffe2a2";
    for(let i=0;i<72;i++){
      const mark=i%6===0,minor=i%3===0;
      const a=i*TAU/72+phase;
      const ca=cos(a);
      if(ca>-.624){
        const v=.58+.42*pow(.5+.5*sin(i*7.3+t*1.62),4);
        ctx.globalAlpha=alpha*v*ease((ca+.62)*9);
        ctx.beginPath();
        if(mark||minor){
          const k=d*(mark?.0113:.0084),mid=-radius;
          ctx.moveTo(0,mid-k);
          ctx.quadraticCurveTo(k*.13,mid-k*.13,k*1.1,mid);
          ctx.quadraticCurveTo(k*.13,mid+k*.13,0,mid+k);
          ctx.quadraticCurveTo(-k*.13,mid+k*.13,-k*1.1,mid);
          ctx.quadraticCurveTo(-k*.13,mid-k*.13,0,mid-k);
          ctx.fill();
          if(mark){
            ctx.beginPath();ctx.arc(0,mid,k*.72,0,TAU);
            ctx.lineWidth=max(d*.001,.36);ctx.stroke();
          }
        }else{
          ctx.arc(0,-radius,max(d*.00225,.64),0,TAU);ctx.fill();
        }
      }
      ctx.rotate(TAU/72);
    }
    ctx.restore();
    for(let j=0;j<9;j++){
      const angle=(j-4)*PI/6;
      const pulse=pow(.5+.5*cos(t*1.36+j*2.2),12);
      const r=(j===4?.488:.478)*d;
      stamp(star,x+r*sin(angle),y-r*cos(angle),d*(.013+.03*pulse),alpha*(.11+.71*pulse));
    }
    for(let i=0;i<2;i++){
      const a=(i*PI+1.26+.3*t+2*lift)%TAU;
      if(cos(a)<-.47)continue;
      for(let j=0;j<37;j++){
        const t=a-j*.006,r=.479*d;
        const k=(1-j/37);
        stamp(j===0?star:gold,x+r*sin(t),y-r*cos(t),d*(j===0?.041:.0035),k*k*alpha*.77);
      }
    }
  }

  function resize(){
    const r=globe.getBoundingClientRect(),f=zone.getBoundingClientRect();
    w=intro.clientWidth;h=intro.clientHeight;
    if(!w||!h)return;
    const ratio=min(devicePixelRatio||1,3,sqrt((low?1600000:8294400)/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.globalCompositeOperation="lighter";
    d=r.width;x=r.left+d*.498;y=r.top+d*.425;
    unit=min(f.height/7.34,f.width/5.1);tx=f.left+f.width/2;ty=f.top+f.height/2-unit*.08;
    engrave(ratio);wake();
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
    // A narrow reflection moves along the edge of the curved glass.
    // Its position follows the pointer. The miniature stays optically still.
    for(let i=0;i<2;i++){
      const phi=(i?-.45:-2.42)+.17*sin(t*.73+2*i)+px*.13+py*.066;
      const ref=(.54+.46*cos(.8*t+i*3.1))*(.78+.51*hot);
      ctx.save();
      ctx.translate(x,y);ctx.rotate(phi);ctx.scale(d,d);
      const sheen=ctx.createLinearGradient(0,-.145,0,.145);
      sheen.addColorStop(0,"#69aeff00");
      sheen.addColorStop(.56,"#b5e3ff88");
      sheen.addColorStop(1,"#ecfcff00");
      ctx.fillStyle=sheen;ctx.globalAlpha=sat(a*ref);
      ctx.beginPath();
      ctx.moveTo(.363,-.15);
      ctx.quadraticCurveTo(.431,0,.36,.158);
      ctx.quadraticCurveTo(.408,.005,.363,-.15);
      ctx.fill();ctx.restore();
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
  // The garnet clasp strikes both halves of the dial. Two trails meet at
  // twelve o'clock and the same spark falls into the living tree's origin.
  function handoff(e){
    const r=min(d,unit*5.4);
    const charge=bell((e-.114)*12),crown=bell((e-.429)*18);
    const bloom=bell((e-.82)*8);
    const foot=y+.441*d;
    stamp(halo,x,foot,d*(.102+.115*charge),.57*charge);
    stamp(star,x,foot,d*.158,charge*.92);
    const start=2.329,junction=.215,flare=1-ease((e-.402)/.144);
    if(flare>0){
      const head=ease((e-.054)/.383);
      for(let j=0;j<115;j++){
        const u=head-j*.00266;
        if(u<0)break;
        let X,Y;
        if(u<junction){
          const k=u/junction;
          X=.465*sin(start)*k;Y=.441-(.441+.465*cos(start))*k*k;
        }else{
          const a=start*(1-u)/(1-junction);
          X=.465*sin(a);Y=-.465*cos(a);
        }
        const life=pow(1-j/115,1.64)*flare;
        for(const sign of [-1,1]){
          const vx=x+d*sign*X,vy=y+Y*d;
          const noise=j*.00023,phase=2.39*j+sign;
          stamp(gold,vx,vy,.0051*d,.62*life);
          stamp(j%19?gold:star,vx+noise*d*sin(phase),vy+noise*d*cos(phase),
            d*(j%19?.0036:.014),life);
          if(j===0){
            stamp(star,vx,vy,.086*d,life);
            stamp(halo,vx,vy,.101*d,life*.59);
          }
        }
      }
    }
    stamp(star,x,y-.488*d,d*.165,crown);
    stamp(halo,x,y-.488*d,d*.15,crown);
    const point=u=>{
      const drop=ease((u-.417)/.125),fly=ease((u-.523)/.34);
      const curve=sin(PI*fly);
      return [x+(tx-x)*fly+d*(w>h?.027:.092)*curve,
        y+(-.488+.19*drop)*d+(ty-y+.298*d)*fly-d*(w>h?.092:.023)*curve];
    };
    const [sx,sy]=point(e);
    if(e>.402&&e<1.12){
      const brightness=ease((e-.402)/.077)*(1-ease((e-.86)/.195));
      for(let j=0;j<84;j++){
        const u=e-j*.0022;
        if(u<.402)break;
        const [vx,vy]=point(u),a=brightness*pow(1-j/84,1.56);
        const dist=d*j*.00049,theta=j*2.39996;
        stamp(gold,vx,vy,d*.008,a*.51);
        stamp(j%17?gold:star,vx+sin(theta)*dist,vy+cos(theta)*dist,
          (j%17?.0039:.019)*d,a);
      }
      stamp(halo,sx,sy,r*(.11+.29*bloom),brightness*.65);
      stamp(star,sx,sy,r*(.109+.17*bloom),brightness);
    }
    const flight=Math.hypot(w,h)*.91;
    for(const p of blast){
      const age=e-.28-p.lag*.71;
      if(age<0)continue;
      const pull=ease(age/.515);
      const f=max(0,age-.483);
      const k=1/max(.24,1-p.z*f);
      const theta=p.a+1.94*pull+.38*f;
      const length=(1-pull)*d*.451+flight*f*k*p.v;
      const pivot=ease(age/.52);
      const xx=x+(sx-x)*pivot+cos(theta)*length;
      const yy=y+(sy-y)*pivot+sin(theta)*length+f*f*25;
      const len=(.75+p.z*2.21)*k*min(1.6,d/390);
      const a=ease(age*7)*(1-ease((f-.117)/.542))*(.33+.44*p.v)*(.26+.74*ease(f*12));
      if(p.ray)stamp(star,xx,yy,len*4.3,a);
      else{
        stamp(gold,xx,yy,len,a);
        if(f>.032&&p.z>.42){
          for(let i=1;i<=5;i++){
            const tail=len*i*.68;
            stamp(gold,xx-cos(theta)*tail,yy-sin(theta)*tail,len*(1-i*.1),a*.69*(1-i/6));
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
      heavens(t,e,opacity);
      crystal(t,opacity);
      orbit(t,e);
    }
    if(e>=0)handoff(e);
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
