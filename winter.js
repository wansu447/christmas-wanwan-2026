// The camera, mesh and particle shaders use the same metric projection and depth.
// No remote scripts, fonts, images or client-side rendering packages are required.
(function(){
"use strict";
const common = `
precision highp float;
uniform vec4 clock;   // seconds, height of reveal, orbit, star light
uniform vec4 frame;   // device width, height, pixels / unit, optical centre Y
uniform vec4 touch;   // optical centre X, last tap X / Y in clip space, age
uniform float zoom;
const float TAU=6.28318530718;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec4 project(vec3 p){
  p.y-=3.;
  p.yz=turn(-.112)*p.yz;
  float scale=15./max(4.,15.-p.z);
  vec2 pos=vec2(touch.x,frame.w)+vec2(p.x,-p.y)*scale*frame.z;
  return vec4((pos/frame.xy*2.-1.)*vec2(1.,-1.),-p.z*.068,1.);
}
float bell(float t){return exp(-t*t);}
// Spiral coordinate shared by the trail, travelling lights and leading sparks.
vec3 garland(float u){
  float t=clock.x;
  float w=sin(3.6*TAU*u-1.35*t);
  float angle=TAU*(3.86*u+.005*w)+clock.z+1.13+.088*sin(t*.45);
  float radius=.062+2.34*pow(max(0.,1.-u),.94)+.116*pow(max(0.,1.-u),3.)+.025*cos(u*17.+.7*t);
  return vec3(sin(angle)*radius,.28+5.63*u,cos(angle)*radius);
}
`;
const backgroundVert=`
attribute vec2 vert;
void main(){gl_Position=vec4(vert,.99,1.);}
`;
const backgroundFrag=common+`
uniform sampler2D forest;
uniform sampler2D town;
uniform vec2 valley; // portrait composition, texture ready
// A gently folding curtain above each range. The vertical rays are sampled
// in the same moving coordinate as the lower edge of the curtain.
vec3 polarLight(vec2 sky,float t){
  float u=sky.x;
  float run=u+.021*sin(6.*u+.24*t)+.007*sin(14.*u-.32*t);
  float wave=.257+.058*sin(6.7*run+.19*t)+.047*cos(12.*run-.235*t)+.009*cos(27.*run+.38*t);
  float q=wave-sky.y;
  float flicker=.53+.25*cos(34.*run-.32*t)+.18*sin(87.*run-.77*t)+.04*sin(258.*run-.98*t);
  float fold=.033*sin(11.*run-.33*t)+.012*cos(28.*run+.28*t);
  float high=exp(-abs(q)*8.);
  float silk=smoothstep(-.026,.017,q)*exp(-max(0.,q)*16.);
  float far=smoothstep(-.031,.02,q+.066+fold)*exp(-abs(q+.066+fold)*13.);
  vec3 hue=mix(vec3(.055,.64,.65),vec3(.095,.34,.78),.5+.5*sin(run*5.+t*.24));
  vec3 color=hue*(.17*high+silk*(.17+.42*flicker)+.11*bell(48.*q));
  color+=mix(vec3(.055,.49,.51),vec3(.31,.111,.44),.5+.5*sin(6.*run-t*.27))*far*(.21+.35*flicker);
  return color*smoothstep(.045,.32,abs(u-.5))*(1.-smoothstep(.32,.43,sky.y));
}
vec3 shootingStar(vec2 st,float t){
  float offset=mod(t+2.7,9.4);
  if(offset>1.84)return vec3(0.);
  float index=floor((t+2.7)/9.4);
  float side=mod(index,2.);
  float k=offset/1.84;
  vec2 tail=vec2(mix(st.x,1.-st.x,side),st.y);
  float y=.15+.042*sin(index*4.76);
  vec2 direction=vec2(.282,.132);
  vec2 p=tail-vec2(.025,y)-direction*k;
  float v=dot(p,normalize(direction));
  float u=dot(p,normalize(vec2(-direction.y,direction.x)));
  float bright=bell((k-.5)*3.3);
  float w=max(.00064,.62/frame.y);
  float streak=exp(-abs(u)/w-abs(v)*19.)*step(v,0.);
  float aura=exp(-length(p)*160.);
  return bright*(vec3(.77,.932,1.)*(streak+.6*aura)+vec3(1.,.76,.34)*exp(-length(p)*595.));
}

float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// Invert the camera projection on the ground plane. The sculpted snow,
// shadows and lanterns stay registered while the camera zooms or pans.
float snowGrain(vec2 p){
  vec2 a=floor(p),b=fract(p);
  b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),
             mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
}
float pool(vec2 p,float offset){
  float a=clock.z+.44+offset*TAU;
  vec2 d=p-2.055*vec2(sin(a),cos(a));
  return .83*exp(-6.4*dot(d,d))+.21*exp(-1.72*dot(d,d));
}
// Project each lantern onto the ice. Rear lanterns disappear behind
// the snow bank and oblique reflections break into short, fine streaks.
float glimmer(vec2 q,float offset){
  float a=clock.z+.44+offset*TAU;
  float z=2.055*cos(a);
  float x=2.055*sin(a)*15./(15.3353-.99373*z);
  float below=-q.y-3.79+.136*x*x;
  float lobe=smoothstep(-.15,1.8,z)*smoothstep(-.23,.15,below)*exp(-max(0.,below)*3.85);
  float w=abs(q.x-x+.023*sin(71.*q.y+5.*x+clock.x*.62));
  return lobe*(.89*bell(w*9.7)+.29*bell(w*3.65));
}
vec3 drift(vec2 q,vec3 color,float growth){
  float z=(15.3353*q.y+44.7181)/(.99373*q.y-1.6765);
  vec2 p=vec2(q.x*(15.3353-.99373*z)/15.,z);
  float d=length(p);
  if(q.y< -2.91&&q.y> -5.13&&d>2.4){
    float light=glimmer(q,0.)+glimmer(q,.4)+glimmer(q,.7);
    float ripple=hash(floor(vec2(q.x*5.+8.*q.y,q.y*110.)));
    color+=vec3(.72,.375,.089)*light*(.205+.87*ripple*ripple)*growth;
  }
  if(d>3.35)return color;
  float ridge=snowGrain(p*2.3);
  float clump=snowGrain(p*7.1);
  float edge=d-(2.48+.29*(ridge-.5)+.088*(clump-.5));
  float shadow=exp(-abs(edge)*3.2);
  color*=1.-.59*shadow*growth;
  if(edge>.21)return color;
  float fine=hash(floor(p*189.));
  float lit=smoothstep(1.47,2.73,d)*(.76+.28*ridge+.14*clump);
  float frost=bell((edge+.136-.061*clump)*9.);
  vec3 bank=mix(vec3(.035,.07,.116),vec3(.43,.62,.78),lit);
  bank+=vec3(.14,.155,.162)*frost;
  bank*=1.-.44*smoothstep(-.035,.086,edge);
  bank+=vec3(.19,.125,.082)*smoothstep(.36,1.71,d)*(1.-smoothstep(1.83,2.45,d));
  float amber=pool(p,0.)+pool(p,.4)+pool(p,.7);
  bank+=amber*vec3(.727,.354,.054)*(.93+.07*sin(clock.x*4.9));
  bank+=lit*(.104*(fine-.5)+.14*pow(fine,18.));
  float mask=1.-smoothstep(.008,.143,edge);
  return mix(color,bank,mask*growth);
}
void main(){
  vec2 uv=vec2(gl_FragCoord.x,frame.y-gl_FragCoord.y);
  vec2 q=(uv-vec2(touch.x,frame.w))/frame.z;
  q.y=-q.y;
  float x=q.x,y=q.y;
  float t=clock.x;
  float d=length(q*vec2(.61,.34));
  float l=exp(-abs(x)*.52);
  vec2 screen=uv/frame.xy;
  float edge=abs(2.*screen.x-1.);
  float width=clamp(.78*frame.x/frame.y,.54,1.);
  float side=step(.5,screen.x);
  vec2 st=vec2(side+(screen.x-side)*width,.022+screen.y*.946);
  vec3 nearPines=texture2D(forest,st).rgb;
  float detail=smoothstep(1.,2.15,zoom);
  float coast=mix(.727,.63,valley.x);
  float opening=smoothstep(.07,1.52,t);
  vec2 pos=screen;
  // Mountain parallax stays subtle, independently of manual tree rotation.
  pos=.5+(pos-.5)*(1.-.067*detail);
  pos.x+=.0027*detail*clamp(touch.x/frame.x-.5,-1.,1.);
  float water=smoothstep(coast+.002,coast+.136,pos.y)*(1.-smoothstep(.82,.99,pos.y));
  float ripple=sin(373.*pos.y+12.*pos.x+.87*t)+.54*sin(626.*pos.y-9.*pos.x-1.53*t);
  pos.x+=.00069*ripple*water;
  vec3 view=texture2D(town,pos).rgb;
  float light=max(0.,view.r-view.b);
  view*=.81+.33*light+.072*smoothstep(.53,.7,pos.y);
  view+=vec3(1.,.62,.19)*light*(.16+.14*sin(235.*pos.x+t*2.38)+water*.12*ripple);
  view*=1.-.19*smoothstep(.71,1.,edge);
  view*=1.-.34*smoothstep(.79,1.,screen.y);
  float focusWidth=mix(.31,.83,valley.x);
  float dim=.35+.65*smoothstep(.015,focusWidth,edge);
  // Moonlit haze drifts parallel to the distant shore. Keep the clock
  // and cottage windows warm as the mist passes in front of the trees.
  float mist=0.;
  if(abs(pos.y-coast)<.14){
    float u=pos.x*6.8+.026*t;
    float bank=sin(1.73*u)+.44*sin(4.13*u-.13*t);
    mist=bell((pos.y-coast+.023+.012*bank)*29.)*(.43+.27*bank);
    mist+=.38*bell((pos.y-coast+.055+.019*sin(u*2.+t*.066))*22.);
  }
  view+=vec3(.069,.101,.137)*mist*(1.-smoothstep(.025,.17,light));
  vec3 color=view*dim*opening*valley.y;
  color+=nearPines*(.25*smoothstep(.79,.995,edge)+.20*(1.-opening))*mix(.83,.37,valley.x);
  if(screen.y<.44)color+=opening*valley.y*(polarLight(screen,t)*(.31+.048*cos(t*.33))*(.46+.54*screen.x)+shootingStar(screen,t)*.8);
  color*=1.-.77*detail;
  color+=vec3(.003,.009,.032)+vec3(.005,.044,.080)*exp(-d*d*.68);
  color+=vec3(.009,.027,.051)*exp(-distance(q,vec2(1.1,1.38))*.65);
  float haze=exp(-abs(y+.58)*.7-x*x*.096);
  color+=vec3(.011,.023,.037)*haze;
  float crown=clock.w;
  float h=exp(-length(q-vec2(0.,3.19))*.86);
  color+=vec3(.16,.08,.014)*h*crown;
  float growth=smoothstep(-1.06,.84,clock.y);
  color+=vec3(.089,.045,.01)*exp(-.57*length(vec2(x,y+1.17)))*growth;
  color+=vec3(.037,.075,.122)*smoothstep(2.46,3.42,-y)*exp(-abs(y+3.55)*1.98)*(.36+.64*l);
  if(y< -2.02&&abs(x)<3.54&&growth>.0)color=drift(q,color,growth);
  // The first point of light expands into the crown.
  float z=length(q);
  float flare=exp(-z*2.3)*bell((t-.91)*5.7);
  color+=flare*vec3(1.,.7,.29);
  float rise=clamp(clock.y+1.,.17,6.02);
  float warmth=bell((y+3.-rise)*1.42)*bell(x*.82)*(1.-smoothstep(3.88,4.52,t));
  color+=vec3(.22,.123,.022)*warmth;
  color+=vec3(.07,.042,.013)*bell((y+2.74)*3.)*bell(x*.55)*(.75+.25*sin(t*.8))*growth;
  vec2 star=q-vec2(0.,3.165);
  float r=length(star);
  float ray=pow(max(0.,.5+.5*cos(14.*atan(star.y,star.x)+.32*t)),10.);
  color+=vec3(.7,.36,.052)*crown*(.74+.10*sin(2.75*t)+.88*bell((t-4.39)*6.))*(exp(-r*3.55)+.105*ray*exp(-r*1.7));
  color+=vec3(.19,.115,.044)*crown*pow(max(0.,cos(atan(star.y,star.x)*4.+.22*t)),16.)*exp(-1.95*r);
  color+=(hash(gl_FragCoord.xy)-.5)*.008;
  gl_FragColor=vec4(color,1.);
}
`;
const solidVert=common+`
attribute vec3 point,normal,paint,info;
attribute vec3 pivot,arrival;
varying vec3 vNormal,vPaint,vWorld,vInfo;
varying float vBright;
void main(){
  vec3 p=point,n=normal;
  float a=clock.z;
  float kind=arrival.x, wave=clock.y-arrival.y, phase=arrival.z;
  float born=1.;
  if(kind==0.){
    // The stem follows the highest open whorl.
    born=smoothstep(.24,.74,clock.y);
    p.xz*=born;
    p.y=min(p.y,max(.0,clock.y+1.04));
  }else if(kind==1.){
    born=smoothstep(-1.22,.23,wave);
    vec3 arm=p-pivot;
    float lift=sin(born*3.14159);
    arm.xz=turn((1.-born)*.84)*arm.xz;
    arm.y+=lift*(.09+.31*length(arm.xz));
    p=pivot+arm*(born+.047*lift*born);
    p.y*=.16+.84*smoothstep(-.52,.94,clock.y);
  }else if(kind==2.){
    // The thread stays attached while the ornament drops into place.
    born=smoothstep(-.16,.58,wave);
    vec3 local=point-pivot;
    float sway=sin(6.9*max(0.,wave))*.41*exp(-max(0.,wave)*1.72)
              +.024*sin(1.61*clock.x+phase*2.);
    local.xy=turn(sway)*local.xy;
    n.xy=turn(sway)*n.xy;
    p=pivot+local*(born+.073*sin(3.14159*born)*born);
  }else if(kind==3.){
    born=smoothstep(-.01,.94,wave);
    vec3 box=(point-pivot)*born;
    float arc=sin(born*3.14159),twist=.38*(1.-born);
    box.xz=turn(twist)*box.xz;n.xz=turn(twist)*n.xz;
    box.y+=abs(info.z-10.)<.5?0.:.118*arc;
    p=pivot*(.81+born*.19)+box;
  }else if(kind==4.){
    born=smoothstep(3.81,4.38,clock.x);
    float pop=.094*sin(3.14159*clamp((clock.x-4.15)/.47,0.,1.));
    p=pivot+(p-pivot)*(born+pop);
    a=.33*sin(a*2.2)+.12*sin(clock.x*.68)+(1.-born)*2.8;
  }else if(kind==5.){
    born=smoothstep(-.12,.46,clock.y-point.y);
    p.xz*=.86+.14*born;
  }
  p.xz=turn(a)*p.xz;
  n.xz=turn(a)*n.xz;
  vNormal=n;vPaint=paint;vInfo=info;
  vWorld=p;
  vBright=born;
  gl_Position=project(p);
}
`;
const solidFrag=common+`
uniform sampler2D needles;
uniform sampler2D cameo;
varying vec3 vNormal,vPaint,vWorld,vInfo;
varying float vBright;
vec3 lamp(vec3 r,vec3 d,vec3 color,float power){
  float x=max(0.,dot(r,normalize(d)));
  return color*(pow(x,power)+.18*pow(x,power*.036));
}
void main(){
  float m=vInfo.z;
  if(vBright<.008)discard;
  vec3 n=normalize(vNormal);
  vec3 p=vWorld;
  vec3 v=normalize(vec3(0.,4.68,14.906)-p);
  vec3 base=vPaint;
  vec3 lit;
  vec3 key=normalize(vec3(-.64,.84,.46));
  float coverage=1.;
  if(m>9.5&&m<10.5){
    vec2 q=abs(vInfo.xy*2.-1.);
    float d=length(max(q-vec2(.36),vec2(0.)));
    gl_FragColor=vec4(.024,.013,.005,(1.-smoothstep(.0,.6,d))*.91*vBright);
    return;
  }else if(m>11.5&&m<12.5){
    vec3 r=reflect(-v,n);
    float jewel=.5+.5*cos(5.6*r.x+4.1*r.y+clock.x*.76);
    lit=vec3(.14,.006,.028)+base*(.19+.57*jewel);
    lit+=vec3(1.,.75,.52)*pow(max(0.,dot(r,normalize(vec3(-.43,.72,.5)))),24.);
  }else if(m>16.5&&m<17.5){
    vec2 st=vInfo.xy;
    float f=.94+.041*sin(7.3*clock.x+p.z*4.)+.02*sin(13.3*clock.x+p.x*11.);
    float shade=pow(max(0.,sin(3.14159*st.x)*sin(3.14159*st.y)),.44);
    vec2 q=st-vec2(.5+.064*sin(clock.x*4.3),.443);
    float candle=exp(-q.x*q.x*39.-q.y*q.y*9.);
    lit=mix(vec3(.54,.141,.014),base,shade)*f+vec3(.42,.44,.41)*candle*f;
    lit+=vec3(.34,.197,.12)*smoothstep(.94,1.,cos(23.*st.x+4.*st.y))*shade;
  }else if(m>13.5&&m<17.5){
    if(dot(n,v)<0.)n=-n;
    vec3 r=reflect(-v,n);
    float nv=clamp(dot(n,v),0.,1.);
    float edge=pow(1.-nv,2.6);
    float keyLight=max(0.,dot(n,key));
    vec3 warm=vec3(1.,.754,.34),cool=vec3(.59,.84,1.);
    vec3 beam=lamp(r,vec3(-.64,.74,.53),vec3(1.,.945,.83),46.);
    beam+=lamp(r,vec3(.8,.23,-.31),warm,80.);
    beam+=lamp(r,vec3(-.18,.55,-.69),cool,28.);
    if(m<14.5){
      // Velvet absorbs light face on. The nap brightens on a fold and
      // two narrow threads of gold follow the bias of the ribbon.
      vec2 uv=vInfo.xy;
      float nap=pow(1.-nv,1.6);
      float glint=pow(max(0.,dot(n,normalize(key+v))),14.);
      float light=.44+.48*keyLight+.14*n.y+.39*glint;
      float napLight=.92+.065*cos(uv.x*18.+sin(uv.y*4.3));
      lit=base*light*napLight+vec3(.434,.089,.102)*nap+.058*beam;
      lit+=vec3(.22,.045,.045)*glint*(.3+.7*abs(n.y));
      float seam=abs(uv.x-.5);
      float thread=1.-smoothstep(.012,.034,abs(seam-.438));
      thread+=.55*smoothstep(.472,.49,seam);
      vec3 filigree=warm*(.53+.55*keyLight+.21*nap)+beam*.69;
      lit=mix(lit,filigree,thread*.86);
    }else if(m<15.5){
      // Spun gold curving from the domed shoulder to the engraved lip.
      float y=vInfo.y;
      float band=1.-smoothstep(.016,.033,min(abs(y-.267),abs(y+.355)));
      float inlay=1.-smoothstep(.022,.061,abs(y+.069+.146*cos(12.*TAU*vInfo.x)));
      float horizon=smoothstep(-.32,.09,r.y);
      float reflection=pow(.5+.5*sin(12.*r.x+5.*r.z+3.*p.y),4.);
      lit=base*(.22+.29*keyLight+.39*horizon+.48*reflection)+.73*beam+.15*warm*edge;
      lit=mix(lit,vec3(.33,.066,.014)+warm*(.3*reflection+.36*edge),.84*max(band,inlay));
      lit+=warm*(.47*exp(-abs(r.y+.36)*11.));
    }else{
      // Polished crystal, beveled silver edges, warm lamps reflected in
      // adjacent facets. Each face has an independent refracted direction.
      vec3 refraction=refract(-v,n,.66);
      float split=dot(vec3(7.,3.7,1.4),r)+dot(p,vec3(.9,3.,.73));
      float fire=pow(.5+.5*cos(3.7*split+clock.x*.35),6.);
      float glint=pow(.5+.5*sin(dot(refraction,vec3(9.,7.,3.))+split),5.);
      vec3 bary=vec3(vInfo.xy,1.-vInfo.x-vInfo.y);
      float polish=1.-smoothstep(.0,.036,min(bary.x,min(bary.y,bary.z)));
      float caustic=bell(7.*(bary.y+.54*bary.z-.33-.26*sin(split)));
      lit=base*(.235+.4*keyLight+.46*edge+.15*bary.z)+fire*warm*.8+cool*glint*.69+beam;
      lit+=mix(cool,warm,fire)*(.29*polish+.234*caustic);
      lit+=vec3(.11,.068,.13)*sin(vec3(0.,2.,4.)+split);
    }
  }else if(m<1.5||(m>10.5&&m<11.5)){
    vec4 tex=m>10.5?vec4(.23,.57,.39,1.):texture2D(needles,vInfo.xy);
    if(tex.a<.28)discard;
    coverage=smoothstep(.21,.72,tex.a);
    vec3 radial=normalize(vec3(p.x,.37,p.z));
    vec3 light=vec3(.311,.39,.428)+vec3(.34,.43,.446)*max(0.,dot(radial,key));
    light+=vec3(.19,.31,.36)*pow(1.-clamp(radial.z,0.,1.),2.);
    float axial=atan(p.z,p.x)+clock.z;
    float lightPool=pow(max(0.,.5+.5*cos(axial*5.+sin(5.4*p.y)*2.+1.2)*sin(p.y*13.+1.9)),3.);
    float occlusion=clamp(.38+.68*length(p.xz)/max(.12,2.23-.37*p.y),.43,1.1);
    float chased=.5+.5*sin(axial*2.+6.1*p.y-clock.x*1.76);
    light+=vec3(.81,.46,.15)*lightPool*(.76+.61*chased);
    light+=vec3(.16,.21,.23)*smoothstep(.15,.91,tex.g)*abs(n.z);
    lit=tex.rgb*base*light*occlusion*(.919+.23*abs(n.y));
    lit+=vec3(.134,.079,.026)*lightPool*base.r;
    // A cold rim on the exposed needles, warm speckles near the bulbs.
    float frost=max(0.,tex.b-.64*tex.g);
    float tip=smoothstep(.66,1.06,base.g)*(.27+.73*abs(n.y));
    lit+=vec3(.32,.55,.77)*tip*(.06+frost)*(.32+.68*(1.-abs(n.z)));
    lit+=vec3(.24,.15,.035)*lightPool*tip*pow(max(0.,abs(n.x)),4.);
    float powder=smoothstep(.39,.74,tex.r)*smoothstep(.52,.89,tex.b);
    vec3 snowLight=vec3(.56,.72,.89)+.37*key.z+lightPool*vec3(.39,.17,.05);
    lit=mix(lit,snowLight*(.51+.51*tip)*occlusion,powder*.87);
    if(m>10.5)lit+=vec3(.12,.17,.115)*pow(vInfo.y,3.);
  }else{
    if(m>4.5&&m<5.5&&dot(n,v)<0.)n=-n;
    if(m>7.5&&m<8.5&&dot(n,v)<0.)n=-n;
    // Twisted ribs on a few blown-glass baubles. The relief fades at
    // the poles and at a distance to avoid aliasing on small screens.
    if(m>17.5){
      float phase=10.*TAU*(vInfo.x+.184*vInfo.y);
      float depth=smoothstep(51.,240.,frame.z)*smoothstep(0.,.23,min(vInfo.y,1.-vInfo.y));
      vec3 tangent=normalize(vec3(n.z,.0001,-n.x));
      n=normalize(n+depth*.191*sin(phase)*(tangent+.25*cross(n,tangent)));
      base*=1.-depth*.18*pow(.5+.5*cos(phase),4.);
    }
    float nv=max(0.,dot(n,v)),sky=max(0.,n.y),lambert=max(dot(n,key),0.);
    float rim=pow(1.-clamp(nv,0.,1.),3.);
    float side=max(0.,dot(n,normalize(vec3(.9,.4,-.6))));
    vec3 r=reflect(-v,n);
    if(m>7.5&&m<8.5){
      float facet=.16+.56*lambert+.15*sin(clock.x*1.75+n.x*6.+n.y*5.);
      lit=vec3(1.,.32,.015)*.36+base*facet+vec3(1.,.75,.29)*(.08+.27*rim);
      lit+=vec3(1.,.94,.71)*pow(max(0.,dot(r,normalize(vec3(-.5,.8,.3)))),16.);
      lit+=vec3(.5,.34,.13)*pow(.5+.5*sin(r.x*13.+r.y*3.+clock.x*1.3),5.);
      lit*=.55+.5*clock.w;
    }else if(m<2.5||(m>8.5&&m<9.5)){
        float light=.37+.44*lambert+.16*sky+.19*side;
      lit=base*light+vec3(1.,.64,.23)*rim*.12;
      if(m>8.5){
        vec2 g=fract(vInfo.xy*5.);
        vec2 f=abs(g-.5);
        float diamonds=1.-smoothstep(.023,.044,f.x*f.y*6.+(f.x+f.y)*.132);
        float trim=1.-step(.018,min(min(vInfo.x,vInfo.y),min(1.-vInfo.x,1.-vInfo.y)));
        lit+=vec3(.56,.33,.11)*(diamonds*.79+trim*.57);
        lit+=vec3(.063,.05,.032)*pow(.5+.5*sin(dot(p,vec3(67.,82.,49.))),7.);
        lit*=.72+.28*smoothstep(0.,.21,p.y);
      }
    }else{
      float inlay=0.;
      if(m>6.5&&m<7.5){
        vec2 uv=vInfo.xy;
        float b=abs(uv.y-.5);
        float wave=.066+.018*cos(uv.x*TAU*12.);
        float edge=abs(b-wave);
        float band=1.-smoothstep(.008,.014,min(edge,abs(b-.118)));
        vec2 d=vec2(fract(uv.x*12.+.5)-.5,b*5.1);
        float spark=1.-smoothstep(.23,.285,abs(d.x)+d.y+abs(d.x*d.y)*10.);
        inlay=max(band,spark);
        base=mix(base,vec3(1.,.68,.22),inlay);
      }
      if(m>12.5&&m<13.5){
        // Cloisonné keepsakes. Wrap gold scallops, fine cords and six-point
        // snow crystals in the local UVs, so the engraving turns with the ball.
        vec2 uv=vInfo.xy;
        float lat=abs(uv.y-.5);
        float arc=cos(TAU*8.*uv.x);
        float cord=min(abs(lat-.182),abs(lat-.155));
        float scallop=abs(lat-.113-.025*arc);
        float aa=clamp(1.13/frame.z,.0016,.022);
        float wire=1.-smoothstep(.004,.006+aa,min(cord,scallop));
        vec2 d=vec2(fract(uv.x*8.+.5)-.5,(uv.y-.5)*4.);
        float angle=mod(atan(d.y,d.x+.00001)+.523599,1.047198)-.523599;
        vec2 ray=length(d)*vec2(cos(angle),abs(sin(angle)));
        float twig=max(abs(ray.x-ray.y-.124)*.71,ray.y-.078);
        float edge=min(max(ray.y,ray.x-.253),twig);
        float flake=(1.-smoothstep(.009,.022+aa*4.,edge))*(1.-smoothstep(.25,.295,ray.x));
        float pearl=1.-smoothstep(.027,.05+aa*3.,length(vec2(abs(d.x)-.417,abs(d.y)-.283)));
        inlay=max(wire,max(flake,pearl));
        base*=.84+.16*smoothstep(.181,.206,lat);
        base=mix(base,vec3(.98,.69,.295),inlay);
      }
      if(m>2.5&&m<3.5)base*=.86+.14*cos(vInfo.x*TAU*12.);
      bool satin=m>4.5&&m<5.5;
      bool matte=m>5.5&&m<6.5;
      float upper=smoothstep(-.25,.25,r.y+.16+.068*cos(r.x*12.));
      float aperture=.24+.44*upper+.28*sky+.21*lambert;
      float mirror=.21*exp(-14.*abs(r.y+.42+.074*cos(7.*r.x+2.*p.y)));
      // Reflected panes of warm light on lacquer, with a cool side softbox.
      vec2 pane=vec2(r.x+.56+r.y*.18,r.y-.42);
      vec2 windowEdge=abs(pane)-vec2(.215,.32);
      float panes=(1.-smoothstep(-.01,.057,max(windowEdge.x,windowEdge.y)))
         *smoothstep(.002,.03,min(abs(pane.x),abs(pane.y+.095)))*smoothstep(.12,.52,r.z);
      float strip=exp(-23.*abs(.78-r.x+.11*r.y))*smoothstep(-.48,.38,r.y);
      float lights=pow(.5+.5*sin(15.*r.x+6.*r.y+3.*r.z+1.5*p.y),8.)
        *pow(.5+.5*cos(r.y*23.+r.z*6.+sin(p.x*4.)),9.);
      vec3 glints=lamp(r,vec3(-.5,.72,.34),vec3(1.,.91,.71),44.);
      glints+=lamp(r,vec3(.85,.26,.22),vec3(1.,.66,.23),112.);
      glints+=lamp(r,vec3(-.41,-.39,.74),vec3(1.,.64,.29),230.);
      glints+=lamp(r,vec3(.26,.97,-.29),vec3(.81,.94,1.),78.);
      if(satin){
        lit=base*(.52+.52*lambert+.29*sky+.21*side);
        lit+=vec3(1.,.84,.6)*(.37*pow(max(0.,dot(n,normalize(vec3(.14,.89,.52)))),9.)+.17*rim)+.31*glints;
        lit+=.16*base*cos(vInfo.x*TAU);
        float selvedge=1.-smoothstep(.004,.034,abs(abs(vInfo.x-.5)-.432));
        lit+=vec3(.25,.18,.056)*selvedge;
      }else if(matte){
        lit=base*(.38+.37*sky+.49*lambert+.26*side)+rim*vec3(.42,.38,.3);
        vec2 motif=vec2(vInfo.x*4.,vInfo.y*2.-.5);
        float foil=texture2D(cameo,motif).a;
        vec3 goldLeaf=vec3(1.,.752,.327)*(.68+.37*sky+.31*lambert+.23*side);
        goldLeaf+=vec3(.34,.28,.19)*lights+vec3(.27,.18,.11)*rim;
        lit=mix(lit,goldLeaf,foil)+glints*(.18+.43*foil);
        vec2 grain=floor(vInfo.xy*vec2(310.,160.));
        float mica=fract(52.982*fract(dot(grain,vec2(.06711,.00584))));
        lit+=vec3(.24,.19,.11)*pow(mica,13.)*smoothstep(145.,480.,frame.z)*(.46+lambert);
      }else{
        lit=base*(aperture+mirror)+.14*base*side+(.46*rim+.085*sky)*vec3(.95,.71,.45);
        lit+=glints*(.77+.23*base)+vec3(1.,.79,.48)*lights*(.58+.24*sin(p.y*17.+clock.x*.87));
        float glaze=smoothstep(3.5,4.,m);
        lit+=glaze*(panes*vec3(.51,.39,.235)+strip*vec3(.25,.36,.53));
        lit+=vec3(.21,.33,.52)*pow(1.-clamp(nv,0.,1.),5.)*(.5+.5*n.x);
        lit+=inlay*vec3(.33,.215,.065)*(.8+.36*sky);
      }
    }
  }
  lit=lit*mix(.36,1.,vBright)+vec3(1.,.61,.15)*1.04*vBright*(1.-vBright);
  gl_FragColor=vec4(lit,coverage);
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
  if(k==3.||k==13.||k==14.||k==19.){
    float u=p.x;
    if(k==19.){
      u=fract(p.x+.083*t);
      p=garland(u)+.074*vec3(cos(57.*u+t),sin(57.*u+t),sin(41.*u+t));
      amp*=.18+.72*pow(.5+.5*cos(u*TAU*3.-t*2.16),12.);
      amp*=smoothstep(.0,.08,u)*(1.-smoothstep(.9,1.,u));
    }else{
      vec3 ribbon=garland(u);
      float scatter=p.y*(1.36-.73*u);
      p=ribbon+vec3(.049*p.z*sin(f+t*.85),scatter+.027*p.z*sin(u*54.+t),p.z*.05);
    }
    wave=clock.y-p.y;
    float chase=.5+.5*cos(TAU*(u*2.-t*.183));
    amp*=(.254+sh*.51+pow(chase,14.)*.67)*(1.-.44*smoothstep(1.06,2.6,zoom));
    if(k==14.)amp*=pow(sh,5.);
    if(k==3.)s*=(1.+.42*sh)/pow(zoom,.19);
    // Keep the initial flourish, then let the ornaments show through the
    // near side of the helix. Pins and their engraved faces stay legible.
    float front=smoothstep(-.12,.51,p.z);
    float close=smoothstep(1.,2.78,zoom);
    amp*=1.-smoothstep(4.52,6.45,t)*(.13+.32*front+.23*close);
    amp*=1.-.84*smoothstep(.64,.985,u);
    amp*=smoothstep(-.49,.29,wave);
    wave=4.;
  }else if(k==17.){
    // A comet leads the lights up each new tier, converging on the star.
    float head=(clock.y+.53)/6.03;
    float lag=p.x*p.x*.146;
    float u=clamp(head-lag,0.,1.);
    float spread=(.023+lag*1.21)*(.63+p.z);
    p=garland(u)+spread*vec3(cos(f*7.),(p.y-.45)*1.85,sin(f*7.));
    amp*=(1.-lag*6.)*(.7+.5*sh)*smoothstep(0.,.093,head)*(1.-smoothstep(.94,1.12,head));
    wave=4.;
  }else if(k==18.){
    float age=t-4.12-p.z*.27;
    float fly=1.-exp(-max(0.,age)*2.32);
    float phi=TAU*p.x;
    float reach=(.34+1.24*p.y)*fly;
    p=vec3(sin(phi)*reach,6.04+cos(phi)*reach*.77-.93*age*age,.18+.59*sin(f)*fly);
    amp*=smoothstep(0.,.13,age)*(1.-smoothstep(.19,1.38,age))*(.39+.83*sh);
    wave=4.;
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
    amp*=(.39+.42*sh)*(.28+.64*smoothstep(.27,.92,abs(p.x)));
    if(k==7.)s*=.32+.96*z*z;
    wave=2.;
  }else if(k==12.){
    float tilt=.33*sin(a*2.2)+.12*sin(t*.68);
    p=vec3(-.044,6.083,.221);p.xz=turn(tilt)*p.xz;
    s=1.1+amp*.92;
    amp=clock.w*(.106+.166*sh+.21*bell((t-4.39)*6.))/pow(zoom,.92);
  }else if(k==20.){
    float born=smoothstep(-.01,.94,clock.y-.19*sin(f*3.7));
    p.xz=turn(a)*p.xz*(.81+born*.19);
    p.y=p.y*born+.118*sin(3.14159*born)+.057;
    p.z+=.174;
    amp*=born*(.84+.12*sin(5.3*t+f)+.04*sin(13.7*t+7.*f));
    wave=4.;
  }else if(k==15.){
    weather=true;
    float age=touch.w;
    float u=1.-pow(max(0.,1.-age*.76),3.);
    float angle=p.x*TAU;
    vec2 offset=vec2(cos(angle),sin(angle))*(.13+p.y*1.19)*u;
    offset.y-=.37*age*age;
    p.xy=touch.yz+offset*frame.z*2./(frame.xy*zoom);
    amp*=(1.-smoothstep(.18,1.32,age))*1.45;
    wave=2.;
  }else{
    if(k==16.){
      a*=.14;wave=4.;
      p.y+=.17*sin(.47*t+f)+.04*sin(t+f*7.);
      p.x+=.136*cos(t*.31+f);
      amp*=.32+.68*sh;
    }else if(k==0.){
      // Light from the clasp unfurls into three strands, traces the rising
      // boughs and settles into their actual positions without a planar cut.
      float u=fract(f*6.87+datum.x*3.41), v=fract(f*14.73+datum.z*5.42);
      float inc=1.-smoothstep(-.88,.44,wave);
      if(inc>.0){
        float fall=smoothstep(.77,1.51,t+.51*(u-.56));
        float strand=TAU*floor(v*3.)/3.;
        float theta=strand+fall*7.8-2.95*t+sin(24.*f)*.31;
        float r=(.18+1.5*fall+.105*sin(f*9.))*(.75+.49*v);
        float drift=.16*sin(f*16.)+.18*sin(13.*datum.x)+.13*sin(8.*datum.y);
        vec3 swirl=vec3(r*sin(theta),3.15-2.77*fall+drift,r*cos(theta));
        float y=clamp(clock.y+1.04+(.85-u)*1.21+.42*sin(f*4.),.15,6.07);
        float phase=strand+y*2.42-t*5.+u*3.1+.27*cos(f*13.);
        float radius=(.07+2.2*max(0.,1.-y/6.09))*(.23+.83*v);
        vec3 arc=vec3(radius*sin(phase),y,radius*cos(phase));
        vec3 trace=mix(swirl,arc,smoothstep(1.14,1.93,t+.12*v));
        p=mix(p,trace,inc);
        c=mix(c,vec3(1.,.66+.25*v,.21+.31*v),inc);
        s*=1.+.24*inc;
      }
      amp*=.19+.9*sh+inc*(.32+.32*bell((t-1.02)*3.2));
      wave=5.;
    }
    p.xz=turn(a)*p.xz;
    if(k==1.||k==2.){
      float pulse=pow(.5+.5*sin(p.y*3.3-t*2.82),7.);
      amp*=.67+.21*sh+.39*pow(sh,6.)+.32*pulse;
      if(k==1.)s*=.925+.098*pulse;
      else s/=pow(zoom,.24);
    }
    if(k==5.)amp*=.12+.92*pow(sh,10.);
    if(k==11.)amp*=.55+.45*sh;
  }
  if(k!=12.)amp*=smoothstep(-.11,.66,wave);
  if(weather)gl_Position=vec4(p.xy,-.98,1.);
  else gl_Position=project(p);
  if(!weather&&touch.w<1.5){
    float dist=length((gl_Position.xy-touch.yz)*frame.xy)*.5*zoom/frame.z;
    float ripple=bell(4.3*(dist-2.17*touch.w))*(1.-smoothstep(.18,1.46,touch.w));
    amp*=1.+ripple*1.55;s*=1.+ripple*.54;
  }
  float px=s*frame.z/(weather?zoom:1.);
  float minSize=clamp(frame.z*.011/zoom,1.,2.);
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
    float core=1.-smoothstep(.01,.28,r);
    c=mix(vec3(1.,.54,.119),mix(c,vec3(1.,.96,.76),.69),1.-smoothstep(.05,.43,r));
    a=.9*core+.46*exp(-3.9*r);
  }else if(k==2.||k==13.||k==20.)a=pow((1.-r),3.)/(1.+r*10.);
  else if(k==5.||k==14.||((k==18.||k==19.)&&vKind.y<1.43)){
    vec2 l=abs(q);
    a=exp(-r*11.)*.47+(exp(-l.x*31.)+exp(-l.y*31.))*pow(1.-r,2.);
  }else if(k==7.){
    a=mix(exp(-r*6.),1.-smoothstep(.06,.76,r),.65);
  }else if(k==10.){
    a=(.42+.23*smoothstep(.21,.81,r))*(1.-smoothstep(.4,1.,r));
  }else if(k==12.){
    vec2 l=abs(q);
    a=.27*exp(-r*8.)+.42*exp(-r*36.)+.52*(exp(-l.x*65.)+exp(-l.y*73.))*pow(1.-r,2.);
    a+=.18*exp(-abs(l.x-l.y)*52.)*pow(1.-r,3.);
  }else if(k==11.)a=1.-smoothstep(.1,1.,r);
  else a=(1.-r)*(1.-.52*r);
  gl_FragColor=vec4(c*vColor.a*a,1.);
}
`;


// Moving stardust shares the fir's projection and depth buffer. Relative
// phases are based on elapsed time, so no particles have to be respawned.
const flightVert=common+`
attribute vec4 datum,hue;
attribute vec2 seed;
varying vec4 tint;
varying vec2 shape;
void main(){
  vec3 p=datum.xyz;
  float t=clock.x,k=hue.w,mode=seed.y;
  float base=frame.z/zoom;
  float size=datum.w*base;
  float detail=smoothstep(1.,2.36,zoom);
  float alpha=seed.x;
  float phase=TAU*fract(113.7*p.x+18.2*p.y+32.53*p.z);
  float flicker=.5+.5*sin(phase+t*(1.83+p.z*2.3));
  float pulse=.5+.5*sin(phase*4.+t*3.4);
  vec3 world=vec3(0.);
  if(k==0.){
    // Two filaments with a gauzy outer edge. Gold pulses run up the helix.
    float u=fract(p.x+t*.073);
    float strand=step(.67,p.y);
    float a=TAU*(2.16*u-.054*t)+.51+.27*sin(6.*u+t*.62)+clock.z*.21;
    float r=.18+2.66*pow(1.-u,.84)+.36*sin(3.14*u);
    float spread=(.018+.265*pow(p.z,3.))*(1.-.62*u);
    float sway=phase+t*.83;
    float line=strand*.115*sin(23.*u-t*1.2);
    float depth=r+spread*cos(sway)+line;
    float rise=.14+5.91*u+spread*1.34*sin(sway)+line+.09*sin(11.*u+1.21*t);
    world=vec3(depth*sin(a),rise,depth*cos(a));
    float crest=pow(.5+.5*cos(TAU*(u*3.-.21*t)),10.);
    float front=smoothstep(-.14,.6,cos(a));
    float visible=mix(1.,.22,front*(1.-smoothstep(.4,.93,abs(sin(a)))));
    alpha*=visible*(.353+.72*crest)*smoothstep(0.,.092,u)*(1.-smoothstep(.79,.982,u));
    alpha*=smoothstep(-.62,.33,clock.y-rise);
    size*=1.085+.41*crest;
  }else if(k==1.){
    // Small showers peel away from the star in changing directions.
    // A group of neighbours shares a release time, speed and azimuth.
    float id=floor(128.*p.y);
    float a=id*2.39996+.21*t;
    float head=fract(t*(.205+.057*fract(.418*id))+fract(id*.618));
    float tail=p.x*p.x*.203;
    float age=max(0.,head-tail);
    float r=(.11+age*(3.47-age*.78))*(.76+.46*fract(id*.284));
    float s=(.021+.28*tail+.14*age)*p.z;
    float fall=6.04+age*(.11+1.32*fract(id*.173)-7.41*age);
    a+=.51*age+.09*sin(t*.71+id);
    world=vec3(sin(a)*r+s*cos(phase),fall+s*sin(phase),cos(a)*r);
    alpha*=.76*smoothstep(4.12,4.94,t)*smoothstep(.085,.305,age)*(1.-smoothstep(.72,1.,head));
    alpha*=(1.-3.99*tail)*(.48+.68*abs(sin(a)));
    if(cos(a)>0.)alpha*=mix(.21,1.,smoothstep(.32,.81,abs(sin(a))));
    size*=1.15+.19*smoothstep(.14,.48,age)-tail*2.;
  }else if(k==2.){
    // Light reflected in the snow curls around the gifts at ground level.
    float a=TAU*(p.x+.037*t);
    float w=sin(2.*a-t*.59+.53*sin(2.1*t+a));
    float outward=fract(p.y+.054*t);
    float r=2.46+.34*w+outward*outward*2.04+.053*cos(phase+t);
    float lift=p.z*p.z*p.z*(.03+outward*.46)*(.5+.5*sin(a*3.+t+phase));
    world=vec3(sin(a)*r,.035+.087*(w+1.)+lift,cos(a)*r);
    alpha*=smoothstep(1.12,2.31,t)*(.25+.9*flicker)*(1.-smoothstep(.4,1.,outward));
    alpha*=.113+.48*smoothstep(.0,.1,outward);
    size*=1.09;
  }else if(k==3.){
    // Behind the branches, two long windblown banks cross the clearing.
    float x=fract(p.x+t*.027)*2.-1.;
    float width=frame.x/frame.y;
    float tall=smoothstep(.62,1.65,width);
    float side=step(.63,p.z);
    float drift=.09*sin(4.7*x+t*.45)+.064*sin(7.9*x-t*.44+side);
    float y=-.52+(.57+.18*side)*x*x+drift+.23*side;
    float spread=(p.y-.5)*(.06+.51*pow(fract(p.z*3.6),1.63));
    y+=spread+.049*sin(phase+t*.81);
    gl_Position=vec4(x,y,.74,1.);
    alpha*=smoothstep(1.41,3.16,t)*(.084+.142*tall)*smoothstep(.12,.7,abs(x));
    alpha*=.62+.93*pow(flicker,4.);
    size*=1.12;
  }else{
    // The nearest tumbling crystals fall at a constant screen scale.
    float v=fract(p.y-t*(.018+.047*p.z));
    float x=2.*p.x-1.+.077*sin(t*.63+phase+v*3.);
    gl_Position=vec4(x,v*2.-1.,-.97,1.);
    alpha*=smoothstep(0.,.13,v)*(1.-smoothstep(.88,1.,v));
    alpha*=mix(.21,1.,smoothstep(.27,.92,abs(x)))*smoothstep(.45,1.85,t);
    if(mode==3.)alpha*=.59;
  }
  if(k<3.)gl_Position=project(world);
  vec2 clip=gl_Position.xy;
  float heading=smoothstep(.57,.75,clip.y)*(1.-smoothstep(.27,.65,abs(clip.x)));
  alpha*=1.-.94*heading;
  alpha*=1.-.69*smoothstep(.69,.91,-clip.y);
  alpha*=1.-(k==4.?.67:.89)*detail;
  if(mode==1.)alpha*=.045+1.18*pow(pulse,10.);
  else if(mode==2.)alpha*=.22+.32*flicker;
  else alpha*=.3+.91*flicker;
  if(touch.w<1.5){
    float dist=length((clip-touch.yz)*frame.xy)*.5/base;
    float wave=bell(3.66*(dist-2.17*touch.w))*(1.-smoothstep(.21,1.46,touch.w));
    alpha*=1.+1.8*wave;
    size*=1.+.62*wave;
  }
  float diameter=max(1.24,size);
  gl_PointSize=min(136.,diameter);
  tint=vec4(hue.rgb,alpha*min(1.,size/diameter));
  shape=vec2(mode,phase+t*(.18+p.z*.42));
  if(alpha<.012){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;}
}
`;
const flightFrag=`
precision mediump float;
varying vec4 tint;
varying vec2 shape;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float r=dot(q,q);
  if(r>1.)discard;
  float a;
  if(shape.x<.5){
    a=(1.-r)*(1.-r*.86);
  }else if(shape.x<1.5){
    vec2 v=abs(q);
    float ray=exp(-v.x*34.)+exp(-v.y*39.);
    a=.46*exp(-r*12.)+ray*pow(1.-r,2.5)+.25*exp(-39.*abs(v.x-v.y)-5.*r);
  }else if(shape.x<2.5){
    a=pow(1.-r,3.)/(1.+r*7.);
  }else{
    // Six-fold symmetry, with forked tips and an ice-blue core.
    float theta=mod(atan(q.y,q.x)+shape.y+.523599,1.047198)-.523599;
    vec2 v=sqrt(r)*vec2(cos(theta),abs(sin(theta)));
    float forks=min(abs(v.x-v.y-.47),abs(v.x-v.y-.24));
    float d=min(v.y,max(forks*.71,v.y-.21));
    a=(1.-smoothstep(.027,.103,d))*(1.-smoothstep(.65,.96,r))+.42*exp(-r*9.);
  }
  gl_FragColor=vec4(tint.rgb*(tint.a*a),1.);
}
`;

function createRenderer(canvas,zone,placeWishes,invalidate){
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
    return {program,clock:loc("clock"),frame:loc("frame"),touch:loc("touch"),zoom:loc("zoom")};
  }
  const bg=compile(backgroundVert,backgroundFrag,["vert"]);
  const tree=compile(solidVert,solidFrag,["point","normal","paint","info","pivot","arrival"]);
  const dust=compile(spriteVert,spriteFrag,["datum","hue","seed"]);
  const flight=compile(flightVert,flightFrag,["datum","hue","seed"]);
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
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,FirModel.needles(level));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,FirModel.cameos());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE0);
  const maxTexture=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  // Asynchronous textures use a complete one-pixel placeholder so the
  // first frame and offline fallback can render even on a slow connection.
  gl.useProgram(bg.program);
  function skyTexture(slot,name){
    const texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+slot);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
    gl.uniform1i(gl.getUniformLocation(bg.program,name),slot);
    gl.activeTexture(gl.TEXTURE0);
    let current;
    return (source,ready)=>{
      const img=current=new Image();
      img.onload=()=>{
        if(current!==img||gl.isContextLost())return;
        let bitmap=img;
        const scale=Math.min(1,maxTexture/Math.max(img.width,img.height));
        if(scale<1){
          bitmap=document.createElement("canvas");
          bitmap.width=Math.floor(img.width*scale);bitmap.height=Math.floor(img.height*scale);
          bitmap.getContext("2d").drawImage(img,0,0,bitmap.width,bitmap.height);
        }
        gl.activeTexture(gl.TEXTURE0+slot);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
        gl.activeTexture(gl.TEXTURE0);
        current=null;
        if(ready)ready();
        if(invalidate)invalidate();
      };
      img.src=source;
    };
  }
  skyTexture(1,"forest")("alpine.webp");
  const changeLandscape=skyTexture(2,"town");
  const valley=gl.getUniformLocation(bg.program,"valley");
  let layout,portrait=false,loadedAt=-1;
  const blocks=[],shadows=[],layers={};
  let ornaments;
  const stats=FirModel.build({
    anchors:spots=>{ornaments=spots},
    mesh:(v,i,contact)=>(contact?shadows:blocks).push({v:buffer(v),i:buffer(i,gl.ELEMENT_ARRAY_BUFFER),count:i.length}),
    points:(layer,items)=>{layers[layer]={buffer:buffer(items),count:items.length/10}}
  },level);
  gl.useProgram(tree.program);
  gl.uniform1i(gl.getUniformLocation(tree.program,"needles"),0);
  gl.uniform1i(gl.getUniformLocation(tree.program,"cameo"),3);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFunc(gl.ONE,gl.ONE);
  const multisample=gl.getContextAttributes().antialias;
  // Physical output pixels, independently of CSS scaling. A 4K screen at
  // 100%, 150% or 200% scaling can use its full 3840 × 2160 drawing buffer.
  const maxSide=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
  const pixelBudget=[1536000,3686400,3840*2160][level];
  const matchReduced=matchMedia("(prefers-reduced-motion: reduce)");
  let aspect=[],xMid=0,scale=1,frameTimes=[],last=0,view;
  function resize(){
    const rect=zone.getBoundingClientRect(), client=canvas.getBoundingClientRect();
    const w=client.width,h=client.height;
    if(!w || !h) return;
    const tall=w/h<.98;
    if(layout!==tall){
      layout=tall;
      changeLandscape(tall?"selene-tall.webp":"selene-wide.webp",()=>{
        portrait=tall;
        if(loadedAt<0)loadedAt=performance.now();
      });
    }
    const ratio=Math.min(window.devicePixelRatio||1,3.5,maxSide/Math.max(w,h),Math.sqrt(pixelBudget/(w*h)))*scale;
    const pixelW=Math.round(w*ratio),pixelH=Math.round(h*ratio);
    if(canvas.width!==pixelW)canvas.width=pixelW;
    if(canvas.height!==pixelH)canvas.height=pixelH;
    const pixels=ratio*Math.min(rect.height/7.34,rect.width/5.10);
    const midY=(rect.top+rect.height*.5-client.top)*ratio-.08*pixels;
    xMid=(rect.left+rect.width*.5-client.left)*ratio;
    aspect=[canvas.width,canvas.height,pixels,midY];
    view={cx:xMid/ratio,cy:midY/ratio,unit:pixels/ratio,w,h};
    gl.viewport(0,0,canvas.width,canvas.height);
  }
  resize();
  let camera;
  function bind(program,t,angle,hit){
    gl.useProgram(program.program);
    const growth=Math.min(7.3,(t-1.26)*2.25);
    const star=Math.min(1,Math.max(0,(t-4.04)*2.85));
    gl.uniform4f(program.clock,t,growth,angle,star);
    const [width,height,pixels,mid]=aspect;
    gl.uniform1f(program.zoom,camera.zoom);
    gl.uniform4f(program.frame,width,height,pixels*camera.zoom,mid+pixels*camera.y);
    gl.uniform4f(program.touch,xMid+pixels*camera.x,hit.x,hit.y,Math.min(5,hit.age));
  }
  function attribute(i,n,stride,off){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,off*4);
  }
  function drawLayer(name,fraction=1){
    const layer=layers[name];
    gl.bindBuffer(gl.ARRAY_BUFFER,layer.buffer);
    attribute(0,4,10,0);attribute(1,4,10,4);attribute(2,2,10,8);
    gl.drawArrays(gl.POINTS,0,Math.ceil(layer.count*fraction));
  }
  function render(t,angle,hit,now,manual,lens){
    camera=lens||{zoom:1,x:0,y:0};
    // Resize before clearing: resizing after a draw discards that frame.
    if(now && t>2 && scale>.64 && !matchReduced.matches){
      const dt=now-last;
      if(dt>4&&dt<500) frameTimes.push(dt);
      last=now;
      if(frameTimes.length>40){
        frameTimes.sort((a,b)=>a-b);
        if(frameTimes[20]>47){scale*=.8;resize()}
        frameTimes=[];
      }
    }
    if(!aspect.length)resize();
    gl.depthMask(true); gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    bind(bg,t,angle,hit);
    const sceneMix=loadedAt<0?0:matchReduced.matches?1:Math.max(0,Math.min(1,(now-loadedAt)/670));
    gl.uniform2f(valley,portrait?1:0,sceneMix);
    gl.bindBuffer(gl.ARRAY_BUFFER,quad); attribute(0,2,2,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
    bind(tree,t,angle,hit);
    gl.depthMask(false);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.BLEND);
    for(const b of shadows){
      gl.bindBuffer(gl.ARRAY_BUFFER,b.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i);
      for(let n=0;n<6;n++)attribute(n,3,18,n*3);
      gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_SHORT,0);
    }
    gl.depthMask(true);gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    if(multisample)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    for(const b of blocks){
      gl.bindBuffer(gl.ARRAY_BUFFER,b.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i);
      for(let n=0;n<6;n++)attribute(n,3,18,n*3);
      gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_SHORT,0);
    }
    if(multisample)gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    for(let n=3;n<6;n++)gl.disableVertexAttribArray(n);
    gl.enable(gl.BLEND); gl.depthMask(false);
    bind(dust,t,angle,hit);
    // Screen blending preserves colour in dense star trails.
    gl.blendFunc(gl.ONE_MINUS_DST_COLOR,gl.ONE);
    drawLayer("floor");drawLayer("air");drawLayer("tree");drawLayer("trail");
    bind(flight,t,angle,hit);
    if(t>1.12){
      drawLayer("drift",scale);
      drawLayer("orbit",scale);
      drawLayer("veil",scale);
    }
    if(t>4.12)drawLayer("cascade",scale);
    gl.disable(gl.DEPTH_TEST);
    if(t>.45)drawLayer("crystals",scale);
    bind(dust,t,angle,hit);
    drawLayer("weather");
    gl.disableVertexAttribArray(2);gl.disableVertexAttribArray(1);
    if(placeWishes && camera.zoom>1 && t>=4.7)placeWishes(ornaments,view,camera,t,angle);
  }
  return {render,resize,stats};
}
window.WinterRenderer=createRenderer;
})();
