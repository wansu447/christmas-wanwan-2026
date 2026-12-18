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
    c.lineCap="round";
    for(let k=0;k<4;k++){
      c.save();c.translate((k%2)*512,Math.floor(k/2)*512);
      c.beginPath();c.rect(2,2,508,508);c.clip();
      const frost=[0,.045,.14,.295][k], tilt=(rng()-.5)*44;
      stroke(256,494,256+tilt,53,8,"#40301d");
      for(let i=0;i<22;i++){
        const u=i/23, sign=i%2?-1:1;
        const x=256+tilt*u,y=471-346*u;
        const w=(1-u*.7)*(133+rng()*82);
        const h=(.72+.34*rng())*(118+64*(1-u));
        sprout(x,y,x+w*sign,y-h,29+14*rng(),.84+.3*rng(),frost*(rng()*1.4),true);
      }
      sprout(256,482,256+tilt,58,58,1.05,frost,false);
      c.restore();
    }
    return canvas;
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
    // RNG state immediately before the ornaments in the 616 x 880 film.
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
    function ellipsoid(p,s,color,mat=4,slices=18,stacks=12){
      room();
      const start=vs.length/stride;
      for(let j=0;j<=stacks;j++){
        const b=j/stacks*PI, r=sin(b),y=cos(b);
        for(let i=0;i<=slices;i++){
          const a=i/slices*TAU,x=r*sin(a),z=r*cos(a);
          const pos=add(p,[s[0]*x,s[1]*y,s[2]*z]);
          put(pos,norm([x/s[0],y/s[1],z/s[2]]),color,i/slices,j/stacks,mat);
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
        const h=.7+4.85*f, v=Math.abs(sin(a*3));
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
    const decorate=(p,s,a,i)=>{
      const color=pick([red,red,cranberry,gold,gold,pearl,pearl,[1,.37,.13]]);
      const elongated=i%8===1,sy=s*(elongated?1.52:1);
      const cap=add(p,[0,sy,0]);
      const top=add(cap,[0,.115+s*.36,0]);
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
      const special=keepsakes.some(note=>note.p===p);
      const enamel=special?(i%2?cranberry:[.018,.31,.28]):color;
      const material=special?13:i%5===3?7:i%6===2?6:4;
      // Keep the silhouette smooth even for a full-screen ornament.
      ellipsoid(p,[s,sy,s],enamel,material,[18,32,44][level],[12,22,30][level]);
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
    const wrap=[cranberry,pearl,pine,red,[.72,.40,.17],pine,cranberry,pearl,red,pine];
    for(let j=0;j<10;j++){
      const a=.15+TAU*j/10, sz=rnd(.40,.63);
      parcel(a,rnd(1.40,1.72),sz,sz*rnd(.64,1.03),sz*rnd(.75,1),wrap[j],j%3===1?red:gold,a+rnd(-.52,.52));
      if(j%2===0)parcel(a+.26,1.95,.35,.25,.33,j%4?pearl:red,j%4?red:pearl,a+.25);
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
    const edge=(i,z,sc=1)=>{
      const a=i*PI/5, r=(i%2?.162:.377)*sc;
      return [r*sin(a),starY+r*cos(a),z];
    };
    for(const sign of [-1,1])for(let i=0;i<10;i++){
      const a=edge(i,sign*.036,.92), b=edge(i+1,sign*.036,.92), p=edge(i,0),q=edge(i+1,0);
      face([0,starY,.152*sign],a,b,i%2?[1,.72,.22]:[1,.91,.52]);
      face(a,b,p,pearl);face(p,b,q,pearl);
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
    // Raised rolled cord and tiny granules follow the outline of the star.
    if(level>0){
      for(let i=0;i<10;i++){
        const a=edge(i,.042,.918),b=edge(i+1,.042,.918);
        rod(a,b,.0045,.0045,gold,3,6);
        ellipsoid(a,[.009,.009,.009],pearl,3,8,6);
        const bead=[.071*sin(i*TAU/10),starY+.071*cos(i*TAU/10),.177];
        ellipsoid(bead,[.012,.012,.012],gold,3,8,6);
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
    return {sprays,ornaments:positions.length,particles:total};
  }
  window.FirModel={build,needles,recordedSpots};
})();
