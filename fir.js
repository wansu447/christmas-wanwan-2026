// Procedural fir for Christmas 2026. Coordinates are in tree space, Y up.
// Indexed blocks stay below the limit for 16-bit indices on older phones.
(function () {
  "use strict";
  const PI=Math.PI, TAU=2*PI, {sin,cos,sqrt,pow,abs}=Math;
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm=a=>scale(a,1/(Math.hypot(...a)||1));
  const up=[0,1,0];
  const radial=(a,r,h=0)=>[r*sin(a),h,r*cos(a)];
  const lerp=(a,b,t)=>add(scale(a,1-t),scale(b,t));
  const profile=y=>.045+2.02*pow(Math.max(0,(5.72-y)/5.05),.86);
  function randomSource(seed){
    return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  }

  // Painted sprigs are distributed along individual limbs in several planes.
  // The four tiles differ in their branching, needle length and snow coverage.
  function needles(level){
    const canvas=document.createElement("canvas");
    const factor=level>0?2:1;
    canvas.width=canvas.height=1024*factor;
    const c=canvas.getContext("2d"), rng=randomSource(9268);
    c.scale(factor,factor);
    function stroke(x,y,X,Y,w,col){
      c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);
      c.lineWidth=w;c.strokeStyle=col;c.stroke();
    }
    function sprout(x,y,X,Y,width,tint,ice,thin){
      const dx=X-x,dy=Y-y,L=Math.hypot(dx,dy),bx=-dy/L,by=dx/L;
      stroke(x,y,X,Y,thin?3:6,"#345043");
      const n=Math.floor(L*(thin?.62:.86));
      for(let i=0;i<n;i++){
        const t=i/n;
        const sx=x+dx*t,sy=y+dy*t;
        const sign=i%2?1:-1;
        const k=(.52+.5*rng())*width*(.35+.65*sin(t*PI*.88+.38));
        const ahead=k*(.58+.82*rng()+t*t*.34);
        const spread=(.13+.96*rng())*k*sign*(1-.75*t*t);
        const ex=sx+bx*spread+dx/L*ahead,ey=sy+by*spread+dy/L*ahead;
        const light=(.39+.74*rng())*tint*(.8+.29*t);
        const frosted=ice*(.5+.6*rng())*(.6+t);
        const v=light*142;
        const color="rgb("+(v*.36+frosted*160)+","+(v*1.02+frosted*155)+","+(v*.69+frosted*174)+")";
        const thick=1.52+rng()*1.82;
        // Taper the final third of each needle to pick up a sliver of frost.
        const mx=sx*.32+ex*.68,my=sy*.32+ey*.68;
        stroke(sx,sy,mx,my,thick,color);
        stroke(mx,my,ex,ey,thick*.58,color);
        if(rng()<.38+ice*.8) stroke((sx+ex)*.5,(sy+ey)*.5,ex,ey,.64+rng()*.93,
          "rgba(220,241,218,"+(.13+.22*rng()+ice*.4)+")");
      }
    }
    // Touches of settled snow on the exposed tips of only the iciest sprays.
    // Its independent seed keeps the positions of the wooden twigs stable.
    const dust=randomSource(99231);
    function snow(x,y,X,Y){
      const edge=.41+dust()*.21;
      for(let j=0;j<53;j++){
        const u=edge+(1.01-edge)*dust(), s=(u-edge)/(1.-edge);
        const cx=x+(X-x)*u+(dust()-.5)*12,cy=y+(Y-y)*u+(dust()-.5)*13;
        const radius=(1.15+4.5*dust())*(.44+.56*sin(PI*s));
        c.fillStyle=dust()>.5?"rgba(223,240,255,.77)":"rgba(192,213,235,.83)";
        c.beginPath();c.arc(cx,cy,radius,0,TAU);c.fill();
        stroke(cx-radius,cy-1,cx+radius,cy-2,.8,"rgba(255,255,252,.83)");
      }
    }
    c.lineCap="round";
    for(let k=0;k<4;k++){
      c.save();c.translate((k%2)*512,Math.floor(k/2)*512);
      c.beginPath();c.rect(2,2,508,508);c.clip();
      const frost=[0,.07,.19,.44][k], tilt=(rng()-.5)*44;
      stroke(256,494,256+tilt,53,8,"#40301d");
      for(let i=0;i<22;i++){
        const u=i/23, sign=i%2?-1:1;
        const x=256+tilt*u,y=471-346*u;
        const w=(1-u*.7)*(133+rng()*82);
        const h=(.72+.34*rng())*(118+64*(1-u));
        sprout(x,y,x+w*sign,y-h,29+14*rng(),.84+.3*rng(),frost*(rng()*1.4),true);
        if(k===3&&i>6&&dust()<.8)snow(x,y,x+w*sign,y-h);
      }
      sprout(256,482,256+tilt,58,58,1.05,frost,false);
      c.restore();
    }
    return canvas;
  }

  // A repeating gold-leaf miniature on the satin ornaments. Its adult
  // stag and fawn echo the pair inside the globe on the invitation.
  function cameos(){
    const sheet=document.createElement("canvas");
    sheet.width=sheet.height=512;
    const pen=sheet.getContext("2d");
    pen.fillStyle=pen.strokeStyle="#fff";
    pen.lineCap=pen.lineJoin="round";
    function line(d,w=7){pen.lineWidth=w;pen.stroke(new Path2D(d))}
    const fill=d=>pen.fill(new Path2D(d));
    const star=(x,y,s)=>{
      pen.save();pen.translate(x,y);pen.scale(s,s);
      fill("M0 -1.21 Q.1 -.14 .87 0 Q.1 .14 0 1.21 Q-.1 .14 -.87 0 Q-.1 -.14 0 -1.21");
      pen.restore();
    };
    // Sky, double border, distant pines and a crest of windblown snow.
    for(const y of [52,72,430,450])pen.fillRect(0,y,512,y===72||y===430?6:3);
    for(let j=0;j<16;j++)star(16+j*32,62,4);
    for(const [x,y,s] of [[88,143,24],[380,150,33],[452,216,15],[130,209,11],[348,238,9],[214,396,9]])star(x,y,s);
    for(const [x,y,s] of [[34,123,4],[96,213,6],[390,214,5],[327,124,6],[488,128,6],[118,97,4],[246,200,5]]){
      pen.beginPath();pen.arc(x,y,s,0,TAU);pen.fill();
    }
    for(const [x,y,s] of [[39,365,1],[86,365,.66],[489,372,.74]]){
      pen.save();pen.translate(x,y);pen.scale(s,s);
      fill("M-5 0 L-5 -18 -40 -15 -17 -53 -31 -49 -11 -84 -20 -79 0 -137 20 -79 11 -84 31 -49 17 -53 40 -15 5 -18 5 0 Z");
      pen.restore();
    }
    line("M-5 360 C81 356 122 388 236 374 S411 363 517 360",8);
    line("M-5 388 Q73 378 142 395 M248 394 Q378 368 517 388",4);
    // Draw each silhouette at its own scale. Splayed hooves remain distinct
    // after mipmapping down to a handful of physical pixels in the overview.
    function deer(fawn){
      fill("M141 247 Q163 227 198 233 C253 243 244 222 266 189 L261 180 Q241 175 242 157 Q257 159 275 173 Q287 166 299 175 L327 181 Q332 192 314 196 L292 201 C285 235 296 262 260 284 Q253 316 266 358 L278 369 254 369 Q246 348 243 322 L229 285 Q210 294 184 284 L157 310 136 363 144 374 122 374 138 308 Q126 278 130 257 L112 237 Q131 238 141 247 Z");
      fill("M160 272 Q174 300 197 314 L193 360 202 373 182 373 182 324 147 302 Z M230 276 L223 309 205 365 213 373 225 373 228 344 247 289 Z");
      fill("M276 175 Q276 159 295 149 Q296 164 287 174 Z");
      if(!fawn){
        line("M274 178 C258 151 209 158 181 98 M248 155 Q207 154 187 142 L156 118 M230 142 Q211 118 216 98 M274 176 C270 128 245 146 248 100",9);
        line("M215 133 L184 128 M246 144 L232 116 M273 163 Q277 125 304 109 M265 143 L271 111 M199 149 L167 151",6);
      }
      pen.save();pen.globalCompositeOperation="destination-out";
      pen.beginPath();pen.arc(294,182,4.8,0,TAU);pen.fill();
      if(fawn)for(let i=0;i<3;i++){pen.beginPath();pen.arc(159+28*i,254+5*(i%2),6,0,TAU);pen.fill()}
      pen.restore();
    }
    deer(false);
    pen.save();pen.translate(515,157);pen.scale(-.56,.57);deer(true);pen.restore();
    return sheet;
  }

  function placeOrnaments(rng){
    const rnd=(a,b)=>a+(b-a)*rng(),positions=[];
    for(let i=0;i<201;i++){
      const a=i*2.39996+rnd(-.19,.19);
      const y=.72+4.73*pow((i+.5)/201,1.47);
      const size=rnd(.079,.143)*(1-.39*(y/5.65));
      const p=radial(a,profile(y)*.992+size*.48+rnd(-.029,.036),y);
      if(positions.some(o=>Math.hypot(...sub(o.p,p))<1.64*(o.size+size)+.105))continue;
      positions.push({p,size,a});
    }
    return positions;
  }

  // Pick a few well spaced baubles on each face. Branch density changes
  // the random sequence, so each detail level has its own arrangement.
  function wishSpots(positions,level){
    const chosen=[
      [38,42,47, 59,85,87,75,81,67, 109,113,121],
      [18,28,45, 63,80,73,61,77,55, 96,110,105],
      [36,37,41, 65,62,68,59,73,75, 91,99,100]
    ][level];
    return chosen.map(i=>{
      const {p,size,a}=positions[i];
      const ry=size*(i%8===1?1.52:1);
      return {p,size,ry,a,drop:ry+.115+size*.36};
    });
  }
  function recordedSpots(){
    // RNG state immediately before the ornaments in the mobile film.
    return wishSpots(placeOrnaments(randomSource(3852119272)),1);
  }
  function build({mesh,points,anchors},level){
    const rng=randomSource(242512), rnd=(a,b)=>a+(b-a)*rng(), chance=p=>rng()<p;
    const red=[.91,.028,.055],cranberry=[.57,.012,.037],gold=[1,.68,.21],pearl=[1,.89,.71],pine=[.025,.20,.136];
    const lamps=[[1,.62,.23],[1,.86,.55],[1,.49,.125],[1,.78,.38],[.96,.95,.83]];
    const pick=arr=>arr[Math.floor(rng()*arr.length)];
    let vs=[],is=[],pts=[],total=0;
    // All vertices of a bough or an ornament share its pivot and its onset.
    // The object opens as a whole, including hooks, ribbons and contact shadows.
    const stride=18;
    let pivot=[0,0,0],kind=0,birth=0,phase=0;
    function group(id,origin,height,angle){
      kind=id;pivot=origin;birth=height;phase=angle;
    }
    const flush=(shadow=false)=>{if(is.length)mesh(new Float32Array(vs),new Uint16Array(is),shadow);vs=[];is=[]};
    const room=()=>{if(vs.length>stride*63000)flush()};
    const put=(p,n,c,u,v,k)=>{vs.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],u,v,k,
      pivot[0],pivot[1],pivot[2],kind,birth,phase)};
    function quad(a,b,c,d,n,color,type){
      const i=vs.length/stride;
      put(a,n,color,0,0,type);put(b,n,color,1,0,type);put(c,n,color,1,1,type);put(d,n,color,0,1,type);
      is.push(i,i+1,i+2,i,i+2,i+3);
    }
    function dot(p,s,c,k=0,amp=1,seed=rng()*TAU){
      pts.push(p[0],p[1],p[2],s,c[0],c[1],c[2],k,amp,seed);
    }
    function send(layer){
      total+=pts.length/10;
      points(layer,new Float32Array(pts));pts=[];
    }
    function ellipsoid(p,s,color,mat=4,slices=18,stacks=12,offset=0){
      room();
      const start=vs.length/stride;
      for(let j=0;j<=stacks;j++){
        const b=j/stacks*PI, r=sin(b),y=cos(b);
        for(let i=0;i<=slices;i++){
          const a=i/slices*TAU,x=r*sin(a),z=r*cos(a);
          const pos=add(p,[s[0]*x,s[1]*y,s[2]*z]);
          put(pos,norm([x/s[0],y/s[1],z/s[2]]),color,i/slices+offset,j/stacks,mat);
          if(j&&i){
            const t=start+j*(slices+1)+i;
            is.push(t-slices-2,t-1,t,t-slices-2,t,t-slices-1);
          }
        }
      }
    }
    function rod(a,b,ra,rb,color,mat=2,sides=6){
      room();
      const dir=norm(sub(b,a)),bx=norm(cross(dir,abs(dir[1])>.93?[1,0,0]:up)),bz=cross(dir,bx);
      const start=vs.length/stride;
      for(let i=0;i<=sides;i++){
        const ang=i/sides*TAU, normal=add(scale(bx,cos(ang)),scale(bz,sin(ang)));
        put(add(a,scale(normal,ra)),normal,color,i/sides,0,mat);
        put(add(b,scale(normal,rb)),normal,color,i/sides,1,mat);
        if(i){const k=start+2*i;is.push(k-2,k-1,k,k,k-1,k+1)}
      }
    }
    // The trunk, curved bough spines and sprays all share the same rotation.
    rod([0,.025,0],[0,5.72,0],.13,.022,[.19,.095,.045],2,12);
    function twig(start,dir,side,tile,tint){
      room();
      const base=vs.length/stride;
      const n=norm(cross(side,dir)),width=scale(side,.5);
      for(let j=0;j<=2;j++){
        const f=j/2;
        const curve=add(add(start,scale(dir,f)),[0,-.045*Math.sin(PI*f),0]);
        for(let i=0;i<=1;i++){
          const p=add(curve,scale(width,2*i-1));
          const light=tint*(.41+.59*f);
          put(p,n,[light*.94,light,light*.98],(.008+i*.984+tile%2)*.5,(.992-.984*f+Math.floor(tile/2))*.5,1);
        }
        if(j){const k=base+j*2;is.push(k-2,k-1,k,k,k-1,k+1)}
      }
    }
    // A separate seed keeps the silhouette and ornament placements identical
    // when more detail is enabled on the ends of branches.
    const detail=randomSource(744391);
    function tips(p,dir,bx,by,tint){
      room();
      const d=norm(dir),wide=norm(bx),high=norm(by);
      for(let j=0;j<13;j++){
        const u=.57+.39*detail(),a=2.4*j+.38*detail();
        const spread=add(scale(wide,cos(a)),scale(high,sin(a)));
        const base=add(add(p,scale(dir,u)),[0,-.045*sin(PI*u),0]);
        const reach=(.051+.078*detail())*(1.35-.56*u);
        const tip=add(base,add(scale(d,reach*.89),scale(spread,reach*.76)));
        const side=scale(norm(cross(spread,d)),.003+.002*detail());
        const k=vs.length/stride;
        put(add(base,side),spread,[.28,.41,.4],0,0,11);
        put(sub(base,side),spread,[.28,.41,.4],1,0,11);
        put(tip,spread,[tint*.92,tint*1.06,tint],.5,1,11);
        is.push(k,k+1,k+2);
      }
    }
    let sprays=0;
    function spray(p,a,l,dy,tint,frost=0){
      const dir=radial(a,l,dy),w=Math.hypot(l,dy)*rnd(.58,.89);
      const bx=radial(a+PI/2,w),by=scale(norm(cross(dir,bx)),w);
      const planes=level===2?3:2,roll=rnd(-.35,.35);
      for(let j=0;j<planes;j++){
        const ang=roll+j*PI/planes;
        const side=add(scale(bx,cos(ang)),scale(by,sin(ang)));
        const tile=chance(.08+frost*.22)?3:chance(.37)?2:chance(.5)?1:0;
        twig(p,dir,side,tile,tint*(1-.11*j));
      }
      if(level>0&&tint>.92&&detail()<.68)tips(p,dir,bx,by,tint);
      sprays++;
      for(let j=0;j<(level===0?2:4);j++){
        const t=rnd(.36,1),pos=add(add(p,scale(dir,t)),scale(bx,rnd(-.23,.23)));
        pos[1]+=rnd(-.05,.04);
        dot(pos,rnd(.006,.026),chance(.4)?[.48,.86,.74]:pick(lamps),0,rnd(.14,.68));
      }
    }
    for(let j=0;j<14;j++){
      const f=j/13, height=.69+4.65*f;
      const count=Math.round(6+(1-f)*17), phase=j*2.39;
      for(let i=0;i<count;i++){
        const a=phase+TAU*(i+rnd(-.15,.15))/count;
        const h=height+rnd(-.074,.074);
        const len=profile(h)*rnd(.81,1.06)*(.965+.046*cos(j*PI));
        const droop=(.08+.42*(1-f))*rnd(.76,1.32);
        const lengthScale=.155+.85*pow(1-f,.66), m=4+Math.round(3*(1-f));
        const spine=t=>radial(a+.055*sin(t*PI+i),len*t,h+droop*(1-t) + lengthScale*(.17*sin(PI*t*1.29)+.106*t*t*t));
        group(1,spine(0),h+.23*sin(a*2.1+h*4.8)+.09*cos(a*9),a);
        rod(spine(0),spine(.63),.045*lengthScale,.027*lengthScale,[.19,.11,.046]);
        rod(spine(.63),spine(.94),.027*lengthScale,.009,[.17,.12,.05]);
        for(let b=0;b<m;b++){
          const t=.17+.71*(b+rnd(-.12,.12))/m, base=spine(t);
          const reach=lengthScale*(.442+.31*(1-t))*rnd(.89,1.2);
          const tint=(.42+t*.86)*rnd(.75,1.12);
          const dy=(1-f)*rnd(-.23,.105)+.085*f+.05*t;
          for(const sign of [-1,1]){
            spray(base,a+sign*(.98-.31*t+rnd(-.18,.18)),reach,dy+rnd(-.15,.15)*lengthScale,tint);
          }
          if(b%2===0 || level>0) spray(base,a+rnd(-.15,.15),reach*.78,.09+lengthScale*rnd(.12,.33),tint*1.06,1);
        }
        const tail=spine(.75), reach=len*.235+.083;
        spray(tail,a,reach,.02+rnd(-.09,.08)+.14*f,rnd(.95,1.22),1);
        if(j<12) spray(spine(.74),a+rnd(-.12,.12),reach*.87,-rnd(.14,.31),.72);
      }
    }
    for(let i=0;i<22;i++){
      const f=i/22;
      group(1,[0,5.18+.37*f,0],5.18+.4*f,2.4*i);
      spray([0,5.18+.37*f,0],2.4*i,.25*(1-f)+.025,.23-.06*f,1.08);
    }
    flush();
    // Light bulbs are attached to branch tips. The halos are drawn separately
    // with depth testing, so the rear of the tree cannot shine through its front.
    for(let i=0;i<780;i++){
      const a=2.399963*i+rnd(-.035,.035),y=.63+4.95*pow((i+.8)/781,1.36);
      const r=profile(y)*rnd(.86,1.037)+.02;
      const p=radial(a,r,y), c=pick(lamps),s=rnd(.029,.079),phase=rng()*TAU;
      dot(p,s,c,1,rnd(.69,1.1),phase);
      dot(p,s*rnd(4.3,7.2),[1,.47,.119],2,.63,phase);
      if(chance(.23)) dot(p,s*rnd(2.3,5.5),c,5,.97,phase);
    }
    // Gently sagging, double strings of faceted little beads.
    group(5,[0,0,0],0,0);
    for(let j=0;j<2;j++){
      let previous;
      for(let i=0;i<1120;i++){
        const f=i/1119, a=f*TAU*4.35-.38;
        const h=.7+4.85*f, v=(sqrt(sin(a*3)**2+.012)-.10954)/.8965;
        const y=h-(.154+j*.085)*v*(1-f*.68)-j*.023;
        const p=radial(a,profile(y)+.032+.034*v,y);
        if(level>0&&i%3===0){
          if(previous)rod(previous,p,.0038,.0038,[.64,.38,.107],3,4);
          previous=p;
          if(i%12===0){
            const r=.018*(1.-.34*f);
            ellipsoid(p,[r,r,r],j?pearl:gold,4,7,5);
          }
        }
        dot(p,(i%4===0?.038:.019)*(1-.37*f),j?pearl:gold,11,.74);
        if(i%28===1) dot(p,.127,gold,5,.67);
      }
    }
    const positions=placeOrnaments(rng);
    const keepsakes=wishSpots(positions,level);
    if(anchors)anchors(keepsakes);
    // Reserve evenly spaced positions for the wider decorations. The chosen
    // notes keep exactly the same pivots in the renderer and the film.
    const style=Array(positions.length).fill("globe");
    const reserved=keepsakes.map(note=>note.p);
    const nearest=(p,set)=>set.reduce((d,q)=>Math.min(d,Math.hypot(...sub(p,q))),10);
    const accents=[];
    function spaceOut(name,count,low,high,gap,spacing){
      for(let step=0;step<count;step++){
        let pick=-1,best=0;
        for(let i=0;i<positions.length;i++){
          const {p,size,a}=positions[i];
          if(style[i]!=="globe"||p[1]<low||p[1]>high||nearest(p,reserved)<gap)continue;
          const separation=nearest(p,accents);
          if(separation<spacing)continue;
          const quality=Math.min(separation,2)*(.75+2.2*size+.09*cos(a*5.33));
          if(quality>best){best=quality;pick=i}
        }
        if(pick<0)break;
        accents.push(positions[pick].p);
        style[pick]=name;
      }
    }
    spaceOut("bow",17,1.,5.16,.56,.86);
    spaceOut("bell",14,.84,5.23,.41,.68);
    spaceOut("drop",16,.99,5.08,.38,.48);
    spaceOut("snowflake",10,.92,5.1,.39,.43);

    // A local frame for each pendant, with its face looking out from the tree.
    function mount(center,angle,unit,tilt=0){
      const xAxis=radial(angle+PI/2,unit),zAxis=radial(angle,unit);
      const c=cos(tilt),s=sin(tilt);
      return (x,y,z=0)=>add(center,add(scale(zAxis,z),
        add(scale(xAxis,x*c-y*s),[0,unit*(x*s+y*c),0])));
    }
    // Two curved selvedges and a pleated surface share the same parameter.
    function ribbon(sample,steps,width,shade){
      room();
      const start=vs.length/stride;
      for(let j=0;j<=steps;j++){
        const t=j/steps;
        for(let k=0;k<=width;k++){
          const w=k*2/width-1;
          const p=sample(t,w);
          const edge=sub(sample(t,w+.012),sample(t,w-.012));
          const path=sub(sample(t+.002,w),sample(t-.002,w));
          const n=norm(cross(path,edge));
          put(p,n,shade,(w+1)*.5,t,14);
          if(k&&j){
            const i=start+j*(width+1)+k;
            is.push(i-width-2,i-width-1,i,i-width-2,i,i-1);
          }
        }
      }
    }
    function velvet(at,phase){
      const garnet=[.614,.021,.063],cherry=[.784,.032,.085];
      const pleats=level?8:4;
      for(const side of [-1,1]){
        const turn=.09*sin(phase+side), end=1.74+side*.19;
        ribbon((t,w)=>{
          const theta=t*PI, s=sin(theta), c=cos(theta);
          const fullness=s*(.95+.10*side);
          const folds=.105*cos(w*4.7+.55)*(.84-.53*s);
          return at(side*(.06+1.66*fullness+.092*w*s),
            .025+(.32+turn)*s+.31*sin(2*theta)+w*(.135+.52*s)-.08*w*c,
            -.04+.4*fullness+.34*c-.16*w*w*s+folds);
        },level?26:15,pleats,side>0?cherry:garnet);
        ribbon((t,w)=>{
          const fold=sin(PI*t), curl=2.2*PI*t+side*.5;
          const notch=.22*(1.-abs(w))*pow(t,8);
          return at(side*(.12+.81*t+.17*fold+.15*sin(curl)*t+w*(.19+.16*t)),
            -.04-end*t+notch+.19*w*t,
            -.126+.51*t+.16*sin(curl)+w*.17*cos(curl)+.055*cos(4.3*w));
        },level?19:11,pleats,garnet);
      }
      const s=Math.hypot(...sub(at(1,0),at(0,0)));
      ellipsoid(at(0,0,.175),[s*.356,s*.317,s*.33],cherry,4,14,9);
      ellipsoid(at(0,.03,.45),[s*.22,s*.225,s*.17],gold,3,14,9);
      ellipsoid(at(0,.033,.536),[s*.153,s*.152,s*.137],pearl,4,12,8);
    }
    // Revolve a hand-shaped bell profile. Each segment has a separate
    // normal so that the lip, waist and flared foot catch different lights.
    function chime(at){
      const rings=[[.075,1],[.29,.945],[.5,.831],[.64,.61],[.7,.32],
        [.715,-.08],[.76,-.34],[.9,-.61],[1.025,-.737],[1.04,-.815],
        [.985,-.875],[.878,-.838],[.61,-.475],[.18,-.29],[.001,-.27]];
      const sides=[12,22,28][level];
      room();
      for(let j=1;j<rings.length;j++){
        const [r0,y0]=rings[j-1],[r1,y1]=rings[j];
        const shade=j<12?(j===9||j===10?pearl:gold):[.32,.105,.017];
        const start=vs.length/stride;
        for(let k=0;k<=sides;k++){
          const t=k*TAU/sides;
          const n=norm(sub(at((y0-y1)*sin(t),r1-r0,(y0-y1)*cos(t)),at(0,0)));
          put(at(r0*sin(t),y0,r0*cos(t)),n,shade,k/sides,y0,15);
          put(at(r1*sin(t),y1,r1*cos(t)),n,shade,k/sides,y1,15);
          if(k){const i=start+k*2;is.push(i-2,i-1,i,i,i-1,i+1)}
        }
      }
      const s=Math.hypot(...sub(at(1,0),at(0,0)));
      rod(at(0,-.14),at(0,-.9),s*.04,s*.07,gold,3);
      ellipsoid(at(0,-.98),[s*.205,s*.252,s*.205],gold,4,12,8);
      for(const sign of [-1,1]){
        ellipsoid(at(sign*.262,.968,.05),[s*.193,s*.205,s*.196],cranberry,4,11,7);
      }
    }
    // Opposed facets break a highlight into small glints as a drop turns.
    function prism(at){
      const rings=[[.05,1.03],[.37,.74],[.59,.28],[.57,.04],[.32,-.98],[.01,-1.86]];
      const cut=(a,b,c,col)=>{
        const i=vs.length/stride;
        const n=norm(cross(sub(b,a),sub(c,a)));
        put(a,n,col,0,0,16);put(b,n,col,1,0,16);put(c,n,col,0,1,16);
        is.push(i,i+1,i+2);
      };
      const v=(row,j)=>{
        const theta=(j+row*.5)*TAU/8,[r,y]=rings[row];
        return at(r*sin(theta),y,r*cos(theta));
      };
      room();
      for(let j=0;j<8;j++)for(let row=1;row<rings.length;row++){
        const a=v(row-1,j),b=v(row-1,j+1),c=v(row,j),d=v(row,j-1);
        cut(a,b,c,[.57,.89,.99]);cut(a,c,d,[.75,.96,1]);
      }
    }
    function snowflake(at,s){
      const ray=(t,r,k=0,z=0)=>at(r*sin(t)+k*cos(t),r*cos(t)-k*sin(t),z);
      const silver=[.89,.962,1];
      for(let j=0;j<6;j++){
        const a=j*PI/3;
        rod(at(0,0),ray(a,1.05),s*.071,s*.045,silver,4,5);
        for(const side of [-1,1]){
          rod(ray(a,.49),ray(a,.802,.27*side),s*.047,s*.033,pearl,4,5);
          rod(ray(a,.715),ray(a,.914,.166*side),s*.044,s*.028,silver,4,5);
          rod(ray(a,.19),ray(a,.32,.175*side),s*.042,s*.037,gold,4,5);
        }
        ellipsoid(ray(a,1.05),[s*.073,s*.076,s*.073],pearl,4,6,4);
      }
      ellipsoid(at(0,0,.04),[s*.236,s*.24,s*.15],gold,4,10,6);
      ellipsoid(at(0,0,.15),[s*.154,s*.154,s*.123],silver,4,8,5);
    }
    const decorate=(p,s,a,i)=>{
      const form=style[i];
      if(form!=="globe"){
        // Bring fabric and glass just past the needles.
        const offset=form==="bow"?.14:.105;
        p=add(p,radial(a,offset));
        s=(form==="bow"?.174:form==="snowflake"?.157:form==="drop"?.122:.131)*(1.04-.074*p[1]);
      }
      const color=pick([red,red,cranberry,gold,gold,pearl,pearl,[1,.37,.13]]);
      const elongated=i%8===1&&form==="globe",sy=s*(elongated?1.52:1);
      const cap=add(p,[0,sy,0]);
      const top=add(cap,[0,.115+s*.36,0]);
      if(form==="bow")cap[1]=p[1]+s*.655;
      group(2,top,p[1]+.06+.115*sin(a*2.3),a);
      rod(add(cap,[0,.044,0]),top,.003,.003,gold,3,5);
      // A short hooked twig connects each thread to the nearest bough.
      const anchor=add(top,radial(a,-.36,.087));
      group(1,[0,top[1]+.09,0],p[1],a);
      rod(anchor,top,.008,.004,[.095,.19,.088],2,5);
      const lateral=radial(a+PI/2,.18);
      twig(anchor,radial(a,.43,-.084),lateral,i%3,.93);
      twig(anchor,radial(a,.425,-.068),[0,.147,0],i%2,.94);
      if(level>0){
        for(const side of [-1,1]){
          twig(add(anchor,radial(a,.17,.011)),radial(a+side*.61,.253,.01),lateral,(i+1)%3,.99);
        }
      }
      // A fan of narrow needles masks the straight attachment pin, including
      // its underside when viewed almost end-on at maximum magnification.
      room();
      const sprig=sub(top,anchor),along=norm(sprig),sideway=norm(lateral);
      for(let j=0;j<(level>0?46:21);j++){
        const f=.18+.77*detail(),theta=j*2.39996;
        const v=add(scale(sideway,sin(theta)),scale(up,cos(theta)));
        const tip=add(lerp(anchor,top,f),add(scale(v,.024+.046*detail()),scale(along,.025+.073*detail())));
        const root=lerp(anchor,top,f),side=scale(norm(cross(v,along)),.0037+.0016*detail());
        const k=vs.length/stride;
        put(sub(root,side),v,[.32,.44,.39],0,0,11);
        put(add(root,side),v,[.32,.44,.39],1,0,11);
        put(tip,v,[.8,1.,.9],.5,1,11);
        is.push(k,k+1,k+2);
      }
      group(2,top,p[1]+.06+.115*sin(a*2.3),a);
      rod(add(cap,[0,-s*.075,0]),add(cap,[0,.026,0]),s*.24,s*.19,gold,3,12);
      if(level>0){
        rod(add(cap,[0,.018,0]),add(cap,[0,.026,0]),s*.21,s*.215,pearl,3,12);
        let tail;
        for(let j=0;j<=9;j++){
          const t=j*TAU/9,q=add(cap,radial(a+PI*.5,.013*sin(t),.037+.013*cos(t)));
          if(j)rod(tail,q,.0029,.0029,gold,3,4);
          tail=q;
        }
      }else rod(cap,add(cap,[0,.046,0]),.004,.004,gold,3,4);
      const note=keepsakes.findIndex(item=>item.p===p),special=note>=0;
      // Four of the twelve sealed ornaments carry the deer miniature.
      const material=special?([1,6,8,9].includes(note)?6:13):i%5===3?7:i%6===2?6:i%4===0?18:4;
      const enamel=special?(i%2?cranberry:[.018,.31,.28]):material===6?
        [cranberry,[.029,.197,.37],red][Math.floor(i/6)%3]:color;
      // Keep the silhouette smooth even for a full-screen ornament.
      if(form==="bow"){
        rod(cap,add(p,radial(a,s*.12,s*.47)),.006,.006,gold,3,6);
        velvet(mount(add(p,[0,s*.4,0]),a,s,.15*sin(i*3.2)),a);
      }else if(form==="bell")chime(mount(p,a,s,.13*cos(a)));
      else if(form==="drop")prism(mount(p,a,s));
      else if(form==="snowflake")snowflake(mount(p,a,s),s);
      else ellipsoid(p,[s,sy,s],enamel,material,[18,32,44][level],[12,22,30][level],material===6?.125-a/TAU:0);
      if(special&&level>0){
        // Small gold ferrules and the beaded edge of a pressed metal cap.
        for(let j=0;j<10;j++){
          const bead=add(cap,radial(j*TAU/10,s*.20,.001));
          ellipsoid(bead,[s*.052,s*.075,s*.052],gold,3,6,4);
        }
      }
      if(elongated)ellipsoid(add(p,[0,-sy,0]),[s*.25,.045,s*.25],gold,3,7,5);
      if(i%3===1)dot(add(p,radial(a-.25,s*.89,s*.52)),.18,pearl,5,.88);
    };
    positions.forEach(({p,size,a},i)=>decorate(p,size,a,i));
    flush();
    // Small natural details, nestled in the gaps instead of sitting on
    // the hanging ornaments. Use a second seed to leave the recording in sync.
    const winterFruit=randomSource(833946);
    function pinecone(at,s){
      const bark=[.36,.149,.045],honey=[.74,.405,.149],ice=[.87,.899,.862];
      rod(at(0,.9),at(0,1.49,-1.02),s*.098,s*.076,bark,2);
      ellipsoid(at(0,-.054),[s*.439,s*.94,s*.439],bark,2,10,6);
      const rows=level?8:6,cols=level?8:6;
      const point=(a,r,y)=>at(r*sin(a),y,r*cos(a));
      for(let j=0;j<rows;j++){
        const u=(j+.5)/rows,y=.944-1.98*u;
        const width=.193+.53*pow(sin(PI*u),.62)*(1.-.44*u);
        for(let k=0;k<cols;k++){
          const a=TAU*(k+j*.48)/cols,w=PI/cols;
          const tint=scale(honey,.67+.39*winterFruit());
          const snowy=j<3&&winterFruit()<.7;
          // Curved woody scales, with frost restricted to the turned-up lip.
          const count=level?6:4;
          room();
          const root=vs.length/stride;
          for(let g=0;g<4;g++){
            const v=[0,.62,.87,1][g];
            for(let b=0;b<=count;b++){
              const u=b*2/count-1;
              const angle=a+w*u*(.54+.51*v),shift=cos(angle*3.2+j*1.5);
              const p=point(angle,width*(.49+.67*v-.10*v*v-.103*u*u),y+.201-.355*v+.119*v*u*u+.012*shift);
              const n=norm(sub(at(sin(angle),-.31+.82*v-.33*u*u,cos(angle)),at(0,0)));
              const rim=snowy&&g===3&&shift>-.59;
              const color=rim?scale(ice,.73+.2*shift):scale(tint,(.31+.87*v)*(.99-.24*u*u));
              put(p,n,color,b/count,v,2);
              if(g&&b){
                const index=root+g*(count+1)+b;
                is.push(index-count-2,index-count-1,index,index-count-2,index,index-1);
              }
            }
          }
        }
      }
    }
    function berries(at,s){
      for(const [x,y,z,r] of [[-.38,.17,.02,.44],[.353,.36,.105,.409],[.128,-.373,.288,.393]]){
        const p=at(x,y,z);
        rod(at(0,-.03,-1.57),p,s*.053,s*.045,[.22,.31,.09],2,4);
        ellipsoid(p,[s*r,s*r,s*r],x>0?red:cranberry,4,level?10:7,level?7:5);
        if(level)ellipsoid(at(x,y+.13,z+.92*r),[s*.07,s*.064,s*.052],[.205,.056,.013],2,6,4);
      }
    }
    const clusters=[];
    const outside=(p,q,min)=>{
      const x=p[0]-q[0],y=p[1]-q[1],z=p[2]-q[2];
      return x*x+y*y+z*z>=min*min;
    };
    const limit=[16,23,27][level];
    for(let i=0;i<1000&&clusters.length<limit;i++){
      const a=2.39996*i+.05*winterFruit(),y=.85+4.38*winterFruit();
      const cone=clusters.length%3===0;
      const s=(cone?.152:.112)*(1.-.36*y/5.3);
      const p=radial(a,profile(y)+.048,y);
      if(!reserved.every(q=>outside(p,q,.46))||!accents.every(q=>outside(p,q,.415)))continue;
      if(!clusters.every(q=>outside(p,q,.526)))continue;
      if(!positions.every(o=>outside(o.p,p,o.size+s+.106)))continue;
      clusters.push(p);
      const at=mount(p,a,s,.49*sin(a*1.83));
      const joint=at(0,cone?1.49:0,cone?-1.02:-1.57);
      group(1,[0,y,0],y+.05,a);
      for(const sign of [-1,1]){
        const spray=sub(at(sign*1.85,cone?1.88:1.06,.03),joint);
        twig(joint,spray,radial(a+sign*1.29,.048,.187),sign>0?3:2,.99);
      }
      if(cone)pinecone(at,s);
      else berries(at,s);
    }
    flush();
    // Wrapped boxes, inset edges and bent satin loops. The bow strips have
    // changing normals, so their highlights roll across the fabric as it turns.
    const contacts=[];
    function parcel(angle,dist,w,h,d,color,trim,spin){
      const center=radial(angle,dist,.002);
      const A=radial(spin+PI/2,1),B=radial(spin,1);
      const at=(x,y,z)=>add(center,add(add(scale(A,x),scale(B,z)),[0,y,0]));
      group(3,center,.19*sin(angle*3.7),angle);
      contacts.push({center,angle,corners:[at(-w,0,-d),at(w,0,-d),at(w,0,d),at(-w,0,d)]});
      function block(x,y,z,sx,sy,sz,c,k){
        room();
        let q=[];
        for(let j=0;j<8;j++)q.push(at(x+sx*((j&1)-.5),y+sy*(((j>>1)&1)-.5),z+sz*(((j>>2)&1)-.5)));
        for(const [a,b,e,f,n] of [[4,5,7,6,B],[1,0,2,3,scale(B,-1)],[0,4,6,2,scale(A,-1)],[5,1,3,7,A],[6,7,3,2,up],[0,1,5,4,[0,-1,0]]]){
          quad(q[a],q[b],q[e],q[f],n,c,k);
        }
      }
      block(0,h*.48,0,w,h*.945,d,color,9);
      block(0,h*.90,0,w*1.04,h*.203,d*1.04,scale(color,1.08),9);
      block(0,h*.51,0,w*.152,h*1.019,d*1.054,trim,5);
      block(0,h*.5,0,w*1.052,h*1.012,d*.142,trim,5);
      for(const sign of [-1,1]){
        let prev;
        for(let j=0;j<=20;j++){
          const t=j/20*TAU;
          const x=sign*w*.149*(1-cos(t)),y=h+.021+w*(.11*(1-cos(t))+.089*sin(t));
          const l=at(x,y,-d*.065), r=at(x,y,d*.065);
          if(prev)quad(prev[0],prev[1],r,l,norm(cross(B,sub(l,prev[0]))),trim,5);
          prev=[l,r];
        }
      }
      ellipsoid(at(0,h+.05,0),[w*.083,w*.078,w*.09],trim,3,8,6);
    }
    // A hexagonal lantern with a pressed copper roof, a rolled lip,
    // warm panes and a hinged wire handle. The pool of light follows it.
    function lantern(angle){
      const center=radial(angle,2.055,.002),at=mount(center,angle,1);
      const copper=[.48,.22,.081],enamel=[.096,.12,.135];
      const side=(i,y,r)=>at(r*sin(i*PI/3),y,r*cos(i*PI/3));
      group(3,center,.19*sin(angle*3.7),angle);
      contacts.push({center,angle,corners:[at(-.24,0,-.24),at(.24,0,-.24),at(.24,0,.24),at(-.24,0,.24)]});
      const rim=(h,r,y,s,paint,m)=>{
        room();
        for(let i=0;i<6;i++){
          const a=side(i,h,r),b=side(i+1,h,r),c=side(i+1,y,s),d=side(i,y,s);
          quad(a,b,c,d,norm(cross(sub(b,a),sub(c,b))),paint,m);
        }
      };
      rim(0,.156,.047,.156,enamel,3);
      rim(.047,.157,.061,.146,gold,3);
      rim(.061,.146,.093,.126,copper,3);
      rim(.092,.12,.368,.139,[1,.60,.19],17);
      rim(.092,.131,.109,.129,copper,3);
      for(let i=0;i<6;i++){
        rod(side(i,.078,.129),side(i,.37,.148),.012,.012,enamel,3,6);
        rod(side(i,.355,.15),side(i+1,.355,.15),.007,.007,gold,3,5);
      }
      rim(.366,.177,.386,.176,gold,3);
      rim(.386,.176,.465,.067,enamel,3);
      rim(.463,.068,.501,.057,copper,3);
      rim(.501,.069,.536,.008,gold,3);
      ellipsoid(at(0,.535),[.021,.021,.021],gold,3,8,5);
      let prev;
      for(let i=0;i<=14;i++){
        const t=TAU*i/14,p=at(.064*sin(t),.594-.064*cos(t));
        if(prev)rod(prev,p,.007,.007,copper,3,4);
        prev=p;
      }
      dot(at(0,.222),.84,[1,.412,.074],20,.86,angle);
    }
    const wrap=[cranberry,pearl,pine,red,[.72,.40,.17],pine,cranberry,pearl,red,pine];
    for(let j=0;j<10;j++){
      const a=.15+TAU*j/10, sz=rnd(.40,.63);
      parcel(a,rnd(1.40,1.72),sz,sz*rnd(.64,1.03),sz*rnd(.75,1),wrap[j],j%3===1?red:gold,a+rnd(-.52,.52));
      if(j===0||j===4||j===7)lantern(a+.29);
      else if(j%2===0)parcel(a+.26,1.95,.35,.25,.33,j%4?pearl:red,j%4?red:pearl,a+.25);
    }
    // A faceted gold topper with bevelled edges and shallow pyramids on both faces.
    const starY=6.04;
    group(4,[0,starY,0],starY,0);
    rod([0,5.48,0],[0,6.002,0],.026,.012,gold,3,10);
    const face=(a,b,c,col)=>{
      const normal=norm(cross(sub(b,a),sub(c,a))), start=vs.length/stride;
      for(const p of [a,b,c])put(p,normal,col,0,0,8);
      is.push(start,start+1,start+2);
    };
    // Eight long and short points echo the jewel on the case. Double
    // bevels and polished ribs let the gold and pearl catch light in turn.
    const edge=(i,z,sc=1)=>{
      const a=i*PI/8;
      const r=(i%2?.108:i%4?.268:i%8?.348:i%16?.33:.414)*sc;
      return [r*sin(a),starY+r*cos(a),z];
    };
    const whiteGold=[1,.891,.64],champagne=[1,.705,.288];
    for(const sign of [-1,1])for(let i=0;i<16;i++){
      const a=edge(i,sign*.024,.922),b=edge(i+1,sign*.024,.922);
      const p=edge(i,0),q=edge(i+1,0);
      const c=edge(i,sign*.058,.68),d=edge(i+1,sign*.058,.68);
      const gleam=i%2?whiteGold:champagne;
      face([0,starY,.15*sign],c,d,gleam);
      face(a,b,d,gleam);face(a,d,c,i%2?[1,.97,.8]:[.93,.57,.19]);
      face(a,b,p,pearl);face(p,b,q,gold);
    }
    // A gold bezel with a small faceted garnet recalls the clasp on the cover.
    for(let i=0;i<10;i++){
      const crown=(index,r,z)=>[r*sin(index*TAU/10),starY+r*cos(index*TAU/10),z];
      const a=crown(i,.082,.15),b=crown(i+1,.082,.15);
      const c=crown(i,.062,.178),d=crown(i+1,.062,.178);
      face(a,b,c,gold);face(c,d,b,pearl);
      const center=[0,starY,.211];
      const id=vs.length/stride;
      const n=norm(cross(sub(center,c),sub(d,c)));
      for(const p of [c,d,center])put(p,n,i%2?cranberry:red,0,0,12);
      is.push(id,id+1,id+2);
    }
    if(level>0){
      for(let i=0;i<16;i++){
        const a=edge(i,.029,.922),b=edge(i+1,.029,.922);
        rod(a,b,.0043,.0043,gold,3,6);
        if(i%2===0){
          rod(edge(i,.14,.18),edge(i,.059,.69),.0052,.0026,pearl,3,5);
          ellipsoid(edge(i,.066,.676),[.011,.011,.011],pearl,4,8,6);
        }
        const bead=[.075*sin(i*TAU/16),starY+.075*cos(i*TAU/16),.172];
        ellipsoid(bead,[.01,.01,.01],pearl,4,8,6);
      }
    }
    flush();
    for (const {center,angle,corners} of contacts){
      group(3,center,.19*sin(angle*3.7),angle);
      quad(...corners,up,[.02,.01,.007],10);
    }
    flush(true);send("tree");

    // A continuous spiral of fine sparks, loosely trailing its moving leading edge.
    const count=[8200,15500,23500][level];
    for(let i=0;i<count;i++){
      const u=rng(), width=chance(.74)?.033:.162;
      const offset=(rng()+rng()+rng()-1.5)*width;
      dot([u,offset,rnd(-1,1)],rnd(.006,.029),pick(lamps),3,rnd(.21,.86));
    }
    for(let i=0;i<1220;i++){
      const u=i/1220;
      dot([u,rnd(-.005,.005),rnd(-.09,.09)],i%12?.022:.054,[1,.79,.36],3,.85);
      if(i%11===0)dot([u,0,0],.20,[1,.51,.115],13,.21);
    }
    for(let i=0;i<330;i++)dot([rng(),rnd(-.08,.08),rnd(-.96,.96)],rnd(.045,.23),pick(lamps),14,.72);
    send("trail");

    for(let i=0;i<[4700,8600,12600][level];i++){
      const a=rng()*TAU, r=chance(.48)?rnd(1.81,3.7):rnd(2.2,12);
      const p=radial(a,r,.012+rng()*.024);
      const size=rnd(.004,.03);
      dot(p,size,chance(.63)?pick(lamps):[.32,.59,.6],4,rnd(.22,.95));
      if(i%70===0)dot(p,.19,gold,2,.3);
    }
    send("floor");
    for(let i=0;i<[2000,4200,7200][level];i++){
      const a=rng()*TAU;
      dot(radial(a,rnd(2.1,7.5),rnd(-.2,7.6)),rnd(.005,.038),chance(.62)?pick(lamps):[.61,.80,1],16,rnd(.15,.78));
    }
    for(let i=0;i<4;i++)dot([0,0,0],.01,pearl,12,i/4);
    // Distinct paths for the moving tip, the last shower from the star and
    // the narrow line of bright motes running the length of the light trail.
    for(let i=0;i<[1050,1980,2620][level];i++){
      dot([rng(),rng(),rng()],rnd(.008,.046),pick(lamps),17,rnd(.42,1.02));
    }
    for(let i=0;i<[550,1120,2030][level];i++){
      dot([rng(),rng(),rng()],i%23===0?.14:rnd(.008,.043),pick(lamps),18,rnd(.43,1.22));
    }
    for(let i=0;i<840;i++)dot([i/840,rng(),rng()],i%21?.026:.121,pick(lamps),19,.72);
    send("air");
    for(let i=0;i<[560,880,1250][level];i++){
      const far=rng(), s=rnd(.012,.054)*(1+far*far);
      dot([rnd(-1,1),rng(),far],s,chance(.65)?[.84,.92,1]:[1,.85,.59],7,rnd(.27,.94));
    }
    for(let i=0;i<95;i++)dot([rnd(-1,1),rng(),rng()],rnd(.07,.32),chance(.72)?gold:[.4,.67,.89],10,rnd(.07,.4));
    for(let i=0;i<360;i++)dot([rng(),rng(),rng()],rnd(.012,.06),pick(lamps),15,rng());
    send("weather");

    // Independent particle buffers. Distances follow the same units as
    // the branches. A separate pass leaves the existing bulbs and wires
    // intact, and lets slow GPUs reduce the moving dust first.
    const fire=[[1,.54,.12],[1,.72,.27],[1,.85,.5],[1,.96,.76],[1,.68,.23]];
    const ice=[[.52,.79,1],[.79,.92,1],[.93,.97,1]];
    function stream(name,kind,counts,scale,blue,flare){
      const n=counts[level];
      for(let i=0;i<n;i++){
        const mode=i%flare===0?1:i%43===6?2:0;
        const size=mode===1?rnd(.13,.37):mode===2?rnd(.093,.27):(.011+.042*pow(rng(),1.65))*scale;
        dot([rng(),rng(),rng()],size,pick(chance(blue)?ice:fire),kind,rnd(.28,1),mode);
      }
      send(name);
    }
    stream("orbit",0,[5200,10700,16200],.94,.17,56);
    stream("cascade",1,[2300,4850,7200],1.1,.34,31);
    stream("drift",2,[2850,5900,8900],.93,.14,51);
    stream("veil",3,[4200,6700,16200],.86,.31,73);
    for(let i=0;i<[205,375,660][level];i++){
      const flake=i%8===0;
      dot([rng(),rng(),rng()],flake?rnd(.115,.32):rnd(.085,.31),
        pick(chance(flake?.75:.45)?ice:fire),4,rnd(.41,1),flake?3:1);
    }
    send("crystals");
    return {sprays,ornaments:positions.length,clusters:clusters.length,particles:total};
  }
  window.FirModel={build,needles,cameos,recordedSpots};
})();
