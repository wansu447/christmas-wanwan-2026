// The camera, mesh and particle shaders use the same metric projection and depth.
// No remote scripts, fonts, images or client-side rendering packages are required.
(function(){
"use strict";
const common = `
precision highp float;
uniform vec4 clock;   // seconds, height of reveal, orbit, star light
uniform vec4 frame;   // device width, height, pixels / unit, optical centre Y
uniform vec4 touch;   // optical centre X, last tap X / Y in clip space, age
const float TAU=6.28318530718;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec4 project(vec3 p){
  p.y-=3.;
  p.yz=turn(-.112)*p.yz;
  float scale=15./max(4.,15.-p.z);
  vec2 pos=vec2(touch.x,frame.w)+vec2(p.x,-p.y)*scale*frame.z;
  return vec4((pos/frame.xy*2.-1.)*vec2(1.,-1.),-p.z*.068,1.);
}
`;
const backgroundVert=`
attribute vec2 vert;
void main(){gl_Position=vec4(vert,.99,1.);}
`;
const backgroundFrag=common+`
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec2 uv=vec2(gl_FragCoord.x,frame.y-gl_FragCoord.y);
  vec2 q=(uv-vec2(touch.x,frame.w))/frame.z;
  q.y=-q.y;
  float x=q.x,y=q.y;
  float t=clock.x;
  float d=length(q*vec2(.61,.34));
  float l=exp(-abs(x)*.52);
  vec3 color=vec3(.007,.024,.037)+vec3(.018,.086,.108)*exp(-d*d*.68);
  color+=vec3(.019,.035,.047)*exp(-distance(q,vec2(1.1,1.38))*.65);
  float haze=exp(-abs(y+.58)*.7-x*x*.096);
  color+=vec3(.025,.047,.043)*haze;
  float crown=clock.w;
  float h=exp(-length(q-vec2(0.,3.19))*.86);
  color+=vec3(.16,.08,.014)*h*crown;
  float growth=smoothstep(-1.,2.,clock.y);
  color+=vec3(.125,.057,.013)*exp(-.57*length(vec2(x,y+1.17)))*growth;
  // Reflected fairy lights on a dark sweep with a feathered contact shadow.
  float floorD=length(vec2(x,(y+2.92)*5.4));
  float floorMask=exp(-floorD*floorD*.087);
  float halo=exp(-pow(abs(floorD-2.36),2.)*.94);
  color+=vec3(.305,.256,.17)*floorMask*growth;
  color+=vec3(.25,.117,.033)*halo*floorMask*growth;
  color+=vec3(.035,.07,.086)*smoothstep(2.46,3.42,-y)*exp(-abs(y+3.55)*1.98)*l;
  float shadow=1.-.91*exp(-floorD*floorD*.67);
  color*=mix(1.,shadow,growth);
  // The first point of light expands into the crown.
  float z=length(q);
  float flare=exp(-z*2.3)*exp(-pow(abs(t-.5)*2.2,2.));
  color+=flare*vec3(1.,.7,.29);
  vec2 star=q-vec2(0.,3.165);
  float r=length(star);
  float ray=pow(max(0.,.5+.5*cos(14.*atan(star.y,star.x)+.32*t)),10.);
  color+=vec3(.7,.36,.052)*crown*(.84+.10*sin(2.75*t))*(exp(-r*3.55)+.105*ray*exp(-r*1.7));
  color+=(hash(gl_FragCoord.xy)-.5)*.008;
  gl_FragColor=vec4(color,1.);
}
`;
const solidVert=common+`
attribute vec3 point,normal,paint,info;
varying vec3 vNormal,vPaint,vWorld,vInfo;
varying float vBright;
void main(){
  vec3 p=point,n=normal;
  float a=clock.z;
  if (info.z>7.5&&info.z<8.5) a=.33*sin(a*2.2)+.16*sin(clock.x*.68);
  p.xz=turn(a)*p.xz;
  n.xz=turn(a)*n.xz;
  vNormal=n;vPaint=paint;vInfo=info;
  vWorld=p;
  float born=smoothstep(-.25,.48,clock.y-point.y);
  vBright=born;
  if(info.z<1.5)p.xz*=.83+.17*born;
  gl_Position=project(p);
}
`;
const solidFrag=common+`
uniform sampler2D needles;
varying vec3 vNormal,vPaint,vWorld,vInfo;
varying float vBright;
vec3 lamp(vec3 r,vec3 d,vec3 color,float power){
  float x=max(0.,dot(r,normalize(d)));
  return color*(pow(x,power)+.18*pow(x,power*.036));
}
void main(){
  float m=vInfo.z;
  if(vWorld.y>clock.y+.17 || vBright<.018)discard;
  vec3 n=normalize(vNormal);
  vec3 p=vWorld;
  vec3 v=normalize(vec3(0.,4.68,14.906)-p);
  vec3 base=vPaint;
  vec3 lit;
  vec3 key=normalize(vec3(-.64,.84,.46));
  float glow=0.;
  if(m>9.5){
    vec2 q=abs(vInfo.xy*2.-1.);
    float d=length(max(q-vec2(.36),vec2(0.)));
    gl_FragColor=vec4(.024,.013,.005,(1.-smoothstep(.0,.6,d))*.91*vBright);
    return;
  }else if(m<1.5){
    vec4 tex=texture2D(needles,vInfo.xy);
    if(tex.a<.34)discard;
    vec3 radial=normalize(vec3(p.x,.37,p.z));
    vec3 light=vec3(.34,.45,.50)+vec3(.32,.38,.39)*max(0.,dot(radial,key));
    light+=vec3(.19,.31,.36)*pow(1.-clamp(radial.z,0.,1.),2.);
    float axial=atan(p.z,p.x)+clock.z;
    float lightPool=pow(.5+.5*cos(axial*5.+sin(5.4*p.y)*2.+1.2)*sin(p.y*13.+1.9),3.);
    float occlusion=clamp(.38+.68*length(p.xz)/max(.12,2.23-.37*p.y),.43,1.1);
    light+=vec3(.75,.38,.12)*lightPool;
    lit=tex.rgb*base*light*occlusion*(.88+.21*abs(n.y));
    lit+=vec3(.12,.054,.006)*lightPool*base.r;
  }else{
    if(m>4.5&&m<5.5&&dot(n,v)<0.)n=-n;
    if(m>7.5&&m<8.5&&dot(n,v)<0.)n=-n;
    float nv=max(0.,dot(n,v)),sky=max(0.,n.y),lambert=max(dot(n,key),0.);
    float rim=pow(1.-clamp(nv,0.,1.),3.);
    float side=max(0.,dot(n,normalize(vec3(.9,.4,-.6))));
    vec3 r=reflect(-v,n);
    if(m>7.5&&m<8.5){
      float facet=.32+.49*lambert+.22*sin(clock.x*1.75+n.x*6.+n.y*5.);
      lit=vec3(1.,.32,.015)*.46+base*facet+vec3(1.,.75,.29)*(.11+.17*rim);
      lit+=vec3(1.,.94,.71)*pow(max(0.,dot(r,normalize(vec3(-.5,.8,.3)))),12.);
      lit*=.55+.5*clock.w;
    }else if(m<2.5||m>8.5){
        float light=.37+.44*lambert+.16*sky+.19*side;
      lit=base*light+vec3(1.,.64,.23)*rim*.12;
      if(m>8.5){
        vec2 g=fract(vInfo.xy*6.);
        vec2 f=abs(g-.5);
        float diamonds=1.-smoothstep(.018,.038,f.x*f.y*6.+(f.x+f.y)*.064);
        float trim=1.-step(.018,min(min(vInfo.x,vInfo.y),min(1.-vInfo.x,1.-vInfo.y)));
        lit+=vec3(.56,.33,.11)*(diamonds*.84+trim*.74);
        lit*=.72+.28*smoothstep(0.,.21,p.y);
      }
    }else{
      if(m>6.5&&m<7.5){
        float b=abs(vInfo.y-.5-.026*sin(vInfo.x*TAU*8.));
        if(b<.039 || abs(b-.087)<.009)base=vec3(1.,.68,.22);
      }
      bool satin=m>4.5&&m<5.5;
      bool matte=m>5.5&&m<6.5;
      float upper=smoothstep(-.25,.25,r.y+.16+.068*cos(r.x*12.));
      float aperture=.24+.44*upper+.28*sky+.21*lambert;
      float mirror=(1.-smoothstep(.0,.12,abs(r.y+.35)))*.48;
      float lights=pow(.5+.5*sin(21.*r.x+5.*r.y+3.*r.z),7.)*pow(.5+.5*cos(r.y*29.+r.z*7.),8.);
      vec3 glints=lamp(r,vec3(-.5,.72,.34),vec3(1.,.91,.71),44.);
      glints+=lamp(r,vec3(.85,.26,.22),vec3(1.,.66,.23),112.);
      glints+=lamp(r,vec3(-.41,-.39,.74),vec3(1.,.64,.29),230.);
      glints+=lamp(r,vec3(.26,.97,-.29),vec3(.81,.94,1.),78.);
      if(satin){
        lit=base*(.52+.52*lambert+.29*sky+.21*side);
        lit+=vec3(1.,.84,.6)*(.37*pow(max(0.,dot(n,normalize(vec3(.14,.89,.52)))),9.)+.17*rim)+.31*glints;
        lit+=.16*base*cos(vInfo.x*TAU);
      }else if(matte){
        lit=base*(.38+.37*sky+.49*lambert+.26*side)+rim*vec3(.42,.38,.3);
        lit+=glints*.23;
      }else{
        lit=base*(aperture+mirror)+.14*base*side+(.38*rim+.10*sky)*vec3(.95,.71,.45);
        lit+=glints*(.77+.23*base)+vec3(1.,.79,.48)*lights*.89;
      }
    }
  }
  lit=lit*mix(.28,1.,vBright)+vec3(1.,.65,.17)*4.*vBright*(1.-vBright);
  gl_FragColor=vec4(lit,1.);
}
`;
const spriteVert=common+`
attribute vec4 datum,hue;
attribute vec2 seed;
varying vec4 vColor;
varying vec2 vKind;
void main(){
  vec3 p=datum.xyz,c=hue.rgb;
  float amp=seed.x,f=seed.y,k=hue.w;
  float t=clock.x,a=clock.z;
  float s=datum.w;
  float sh=.5+.5*sin(t*(1.36+f*.19)+f*19.+p.y*2.);
  float wave=clock.y-p.y;
  bool weather=false;
  if(k==3.||k==13.||k==14.){
    float u=p.x;
    float h=.28+5.51*u;
    float w=sin(3.6*TAU*u-1.35*t);
    float spiral=TAU*(3.92*u+.006*w)+a*1.19-.39*t+1.91;
    float radius=.139+2.31*pow(1.-u,.94)+.151*pow(1.-u,3.)+.054*cos(u*17.+.7*t)+p.z*.062;
    float scatter=p.y*(1.45-.73*u);
    p=vec3(sin(spiral)*radius,h+scatter+.041*p.z*sin(spiral*1.9+t),cos(spiral)*radius);
    wave=clock.y-p.y;
    float chase=.5+.5*cos(TAU*(u*2.-t*.19));
    amp*=.25+sh*.64+pow(chase,14.)*.88;
    if(k==14.)amp*=pow(sh,5.);
    if(k==3.)s*=1.+.42*sh;
    amp*=1.-.72*smoothstep(.70,1.,u);
    if(wave<.2&&t<4.65){
      float burst=clamp(.28-wave*.21,0.,1.);
      p.xz=turn(burst*2.88)*p.xz;
      p.xz*=1.+burst*(.89+sin(f)*.52);
      p.y+=sin(f*3.+t*2.)*burst*.86;
    }
  }else if(k==4.){
    p.xz=turn(sin(t*.15)*.021)*p.xz;
    amp*=.31+.68*sh;
    amp*=1.-smoothstep(2.3,6.2,p.z);
  }else if(k==7.||k==10.){
    weather=true;
    float z=p.z;
    float fall=fract(p.y-t*(.009+.027*z)+.006*sin(f+t*.64));
    p.x+=.035*sin(f*5.+t*(.24+z*.29))+.029*sin(f+t*.62);
    p.y=fall*2.-1.;
    amp*=smoothstep(0.,.12,fall)*(1.-smoothstep(.85,1.,fall));
    amp*=(.45+.49*sh)*(.33+.67*smoothstep(.24,.92,abs(p.x)));
    if(k==7.)s*=.32+.96*z*z;
    wave=2.;
  }else if(k==12.){
    p=vec3(0.,6.04,.23);
    s=1.1+amp*.92;
    amp=clock.w*(.12+.24*sh);
  }else if(k==15.){
    weather=true;
    float age=touch.w;
    float u=1.-pow(max(0.,1.-age*.76),3.);
    float angle=p.x*TAU;
    vec2 offset=vec2(cos(angle),sin(angle))*(.13+p.y*1.19)*u;
    offset.y-=.37*age*age;
    p.xy=touch.yz+offset*frame.z*2./frame.xy;
    amp*=(1.-smoothstep(.18,1.32,age))*1.45;
    wave=2.;
  }else{
    if(k==0. && length(p.xz)>2.13){
      a*=.14;wave=4.;
      p.y+=.17*sin(.47*t+f)+.04*sin(t+f*7.);
      p.x+=.136*cos(t*.31+f);
      amp*=.32+.68*sh;
    }else if(k==0.){
      float scatter=1.-smoothstep(-2.5,.8,wave);
      float inc=1.-smoothstep(.58,3.53,t);
      vec3 former=p;
      float u=fract(f*6.87);
      float v=(u-.5)*2.;
      float angle=datum.y*12.+f*3.-t*2.05;
      float r=(.94+.21*sin(f*2.))*sqrt(1.-v*v);
      vec3 globe=vec3(sin(angle)*r,3.+v*1.07,cos(angle)*r);
      float disperse=smoothstep(.5,2.27,t)*(1.-smoothstep(2.27,4.45,t));
      p=mix(former,globe,inc);
      p.xz=turn(-scatter*1.75)*p.xz*(1.+disperse*(.36+.65*cos(f)));
      p.y+=disperse*(.18+.55*sin(angle));
      amp*=.17+.94*sh+1.14*inc;
      c=mix(c,vec3(1.,.64,.22),inc);
      s*=1.+.58*inc;
      wave=5.;
    }
    p.xz=turn(a)*p.xz;
    if(k==1.||k==2.)amp*=.75+.25*sh+.38*pow(sh,6.);
    if(k==5.)amp*=.12+.92*pow(sh,10.);
    if(k==11.)amp*=.55+.45*sh;
  }
  if(k==3.||k==13.||k==14.)amp*=smoothstep(-1.34,.11,wave);
  else if(k!=12.)amp*=smoothstep(-.11,.66,wave);
  if(weather)gl_Position=vec4(p.xy,-.98,1.);
  else gl_Position=project(p);
  float px=s*frame.z;
  float minSize=clamp(frame.z*.011,1.,2.);
  float sz=max(px,minSize);
  vColor=vec4(c,amp*min(1.,px/sz));
  vKind=vec2(k,f);
  gl_PointSize=min(392.,sz);
  if(amp<.003||gl_Position.z< -1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;}
}
`;
const spriteFrag=`
precision mediump float;
varying vec4 vColor;
varying vec2 vKind;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float r=dot(q,q);
  if(r>1.)discard;
  float k=vKind.x;
  float a=1.;
  vec3 c=vColor.rgb;
  if(k==1.){
    float v=1.-smoothstep(.08,.59,r);
    c=mix(c,vec3(1.,.98,.81),v);
    a=v+.4*exp(-3.*r);
  }else if(k==2.||k==13.)a=pow((1.-r),3.)/(1.+r*10.);
  else if(k==5.||k==14.){
    vec2 l=abs(q);
    a=exp(-r*11.)*.47+(exp(-l.x*31.)+exp(-l.y*31.))*pow(1.-r,2.);
  }else if(k==7.){
    a=mix(exp(-r*6.),1.-smoothstep(.06,.76,r),.65);
  }else if(k==10.){
    a=(.42+.23*smoothstep(.21,.81,r))*(1.-smoothstep(.4,1.,r));
  }else if(k==12.){
    vec2 l=abs(q);
    a=.27*exp(-r*8.)+.54*exp(-r*36.)+.52*(exp(-l.x*65.)+exp(-l.y*73.))*pow(1.-r,2.);
    a+=.18*exp(-abs(l.x-l.y)*52.)*pow(1.-r,3.);
  }else if(k==11.)a=1.-smoothstep(.1,1.,r);
  else a=(1.-r)*(1.-.52*r);
  gl_FragColor=vec4(c*vColor.a*a,1.);
}
`;


function createRenderer(canvas,zone){
  const narrow=Math.min(innerHeight,innerWidth)<650;
  const cores=navigator.hardwareConcurrency||6;
  const level=cores<=4||navigator.deviceMemory<=2?0:narrow?1:2;
  const gl=canvas.getContext("webgl",{alpha:false,antialias:level>0,depth:true,powerPreference:"high-performance",stencil:false,preserveDrawingBuffer:false});
  if(!gl||!window.FirModel)throw Error("3D graphics unavailable");
  function compile(vert,frag,attrs){
    const program=gl.createProgram();
    for(const [kind,code] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    attrs.forEach((a,i)=>gl.bindAttribLocation(program,i,a));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const loc=name=>gl.getUniformLocation(program,name);
    return {program,clock:loc("clock"),frame:loc("frame"),touch:loc("touch")};
  }
  const bg=compile(backgroundVert,backgroundFrag,["vert"]);
  const tree=compile(solidVert,solidFrag,["point","normal","paint","info"]);
  const dust=compile(spriteVert,spriteFrag,["datum","hue","seed"]);
  function buffer(data,type=gl.ARRAY_BUFFER){
    const b=gl.createBuffer();
    gl.bindBuffer(type,b);gl.bufferData(type,data,gl.STATIC_DRAW);
    return b;
  }
  const quad=buffer(new Float32Array([-1,-1,3,-1,-1,3]));
  const tex=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,FirModel.needles());
  gl.generateMipmap(gl.TEXTURE_2D);
  const blocks=[],shadows=[],layers={};
  const stats=FirModel.build({
    mesh:(v,i,contact)=>(contact?shadows:blocks).push({v:buffer(v),i:buffer(i,gl.ELEMENT_ARRAY_BUFFER),count:i.length}),
    points:(layer,items)=>{layers[layer]={buffer:buffer(items),count:items.length/10}}
  },level);
  gl.useProgram(tree.program);
  gl.uniform1i(gl.getUniformLocation(tree.program,"needles"),0);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFunc(gl.ONE,gl.ONE);
  let aspect=[],xMid=0,scale=1,sample=0,frameTimes=[],last=0;
  function resize(){
    const rect=zone.getBoundingClientRect(), client=canvas.getBoundingClientRect();
    const w=client.width,h=client.height;
    if(!w || !h) return;
    const ratio=Math.min(window.devicePixelRatio||1,2.4,Math.sqrt([690000,1260000,2320000][level]/(w*h)))*scale;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    const pixels=ratio*Math.min(rect.height/7.34,rect.width/5.10);
    const midY=(rect.top+rect.height*.5-client.top)*ratio-.08*pixels;
    xMid=(rect.left+rect.width*.5-client.left)*ratio;
    aspect=[canvas.width,canvas.height,pixels,midY];
    gl.viewport(0,0,canvas.width,canvas.height);
  }
  resize();
  function bind(program,t,angle,hit){
    gl.useProgram(program.program);
    const growth=Math.min(7.3,(t-1.28)*2.21);
    const star=Math.min(1,Math.max(0,(t-3.94)*2.5));
    gl.uniform4f(program.clock,t,growth,angle,star);
    gl.uniform4fv(program.frame,aspect);
    gl.uniform4f(program.touch,xMid,hit.x,hit.y,Math.min(5,hit.age));
  }
  function attribute(i,n,stride,off){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,off*4);
  }
  function drawLayer(name){
    const layer=layers[name];
    gl.bindBuffer(gl.ARRAY_BUFFER,layer.buffer);
    attribute(0,4,10,0);attribute(1,4,10,4);attribute(2,2,10,8);
    gl.drawArrays(gl.POINTS,0,layer.count);
  }
  function render(t,angle,hit,now){
    if(!aspect.length)resize();
    gl.depthMask(true); gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    bind(bg,t,angle,hit);
    gl.bindBuffer(gl.ARRAY_BUFFER,quad); attribute(0,2,2,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
    bind(tree,t,angle,hit);
    gl.depthMask(false);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.BLEND);
    for(const b of shadows){
      gl.bindBuffer(gl.ARRAY_BUFFER,b.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i);
      for(let n=0;n<4;n++)attribute(n,3,12,n*3);
      gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_SHORT,0);
    }
    gl.depthMask(true);gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    for(const b of blocks){
      gl.bindBuffer(gl.ARRAY_BUFFER,b.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i);
      for(let n=0;n<4;n++)attribute(n,3,12,n*3);
      gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_SHORT,0);
    }
    gl.disableVertexAttribArray(3);
    gl.enable(gl.BLEND); gl.depthMask(false);
    bind(dust,t,angle,hit);
    drawLayer("floor");drawLayer("air");drawLayer("tree");drawLayer("trail");
    gl.disable(gl.DEPTH_TEST);
    drawLayer("weather");
    gl.disableVertexAttribArray(2);gl.disableVertexAttribArray(1);
    if(now && t>2 && scale>.62){
      const dt=now-last;
      if(dt>4&&dt<500) frameTimes.push(dt);
      last=now;
      if(frameTimes.length>40){
        frameTimes.sort((a,b)=>a-b);
        if(frameTimes[20]>43){scale*=.78;resize()}
        frameTimes=[];
      }
    }
  }
  return {render,resize,stats};
}
window.WinterRenderer=createRenderer;
})();
