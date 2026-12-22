window.WinterCard = function () {
  "use strict";
  const replay = document.getElementById("replay");

  const stage = document.getElementById("stage");
  const intro = document.getElementById("intro");
  const scene = document.getElementById("scene");
  const openGlobe = document.getElementById("open-globe");
  const musicToggle = document.getElementById("music-toggle");
  const hint = document.getElementById("intro-hint");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let opened = false;

  // 雪落时，给万万 · A 48-bar waltz. The opening bells are in the recording,
  // so a slow download cannot separate them from the first piano phrase.
  const score = document.getElementById("score");
  const listeningLevel = () => modalOpen() ? .43 : .84;
  let musicEnabled = true, musicRun = 0, fadeFrame = 0, level = 0;
  let context = null, scoreGain = null, bells = null, fixedVolume = false;

  function updateMusicButton(retry = false) {
    const action = retry ? "重试播放" : musicEnabled ? "关闭" : "开启";
    musicToggle.title = action + "音乐 · 雪落时，给万万";
    musicToggle.setAttribute("aria-pressed", String(musicEnabled));
    musicToggle.setAttribute("aria-label", action + "背景音乐《雪落时，给万万》");
  }

  function soundContext(onReady) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    try {
      if (!context) context = new Audio();
      const unlocked = context.state === "running" ? Promise.resolve() : context.resume();
      unlocked.then(() => onReady?.(context)).catch(() => {});
      return context;
    } catch { return null; }
  }

  function setLevel(value) {
    level = value;
    if (scoreGain) scoreGain.gain.value = level;
    else if (!fixedVolume) {
      try {
        score.volume = level;
        fixedVolume = Math.abs(score.volume - level) > .01;
      } catch { fixedVolume = true; }
    }
  }

  function fadeTo(target, duration, done) {
    cancelAnimationFrame(fadeFrame);
    const start = performance.now(), from = level;
    function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      setLevel(from + (target - from) * t * t * (3 - 2 * t));
      if (t < 1) fadeFrame = requestAnimationFrame(step);
      else if (done) done();
    }
    fadeFrame = requestAnimationFrame(step);
  }

  function quietBells() {
    if (!bells) return;
    bells.gain.setTargetAtTime(0, context.currentTime, .015);
    bells = null;
  }

  function pauseMusic(reset = false) {
    ++musicRun;
    cancelAnimationFrame(fadeFrame);
    quietBells();
    score.pause();
    setLevel(0);
    if (reset && score.currentTime) score.currentTime = 0;
  }

  function playbackFailed() {
    musicEnabled = false;
    pauseMusic();
    updateMusicButton(true);
  }

  function startMusic() {
    if (!opened || !musicEnabled || document.hidden) return;
    const run = ++musicRun;
    cancelAnimationFrame(fadeFrame);
    const target = listeningLevel(), fresh = score.currentTime < .05;
    if (score.error) score.load();
    setLevel(fresh ? target : level);
    // Some phones keep HTML media at system volume. Attach a gain node only
    // once the audio context has actually unlocked on a user gesture.
    if (!scoreGain && fixedVolume) {
      soundContext(audio => {
        if (run !== musicRun || scoreGain || audio.state !== "running") return;
        const gain = audio.createGain();
        gain.gain.value = level;
        gain.connect(audio.destination);
        audio.createMediaElementSource(score).connect(gain);
        scoreGain = gain;
      });
    } else if (scoreGain) soundContext();
    // Keep play() in the tap handler for mobile browsers.
    try {
      score.play()?.catch(() => {
        if (run === musicRun) playbackFailed();
      });
    } catch { playbackFailed(); return; }
    if (!fresh) fadeTo(target, 380);
    updateMusicButton();
  }

  score.addEventListener("play", () => {
    if (!opened || !musicEnabled || document.hidden) score.pause();
  });
  // WebKit can rewind a looping MP3 and leave it paused at zero.
  // startMusic also checks that the card is open, visible and unmuted.
  score.addEventListener("seeked", () => {
    if (score.loop && score.paused && score.currentTime < .05 && !score.error) startMusic();
  });
  score.addEventListener("error", () => {
    if (opened && musicEnabled && score.error) playbackFailed();
  });
  musicToggle.addEventListener("click", () => {
    musicEnabled = !musicEnabled;
    if (musicEnabled) startMusic();
    else {
      ++musicRun;
      quietBells();
      updateMusicButton();
      fadeTo(0, 170, () => score.pause());
    }
  });

  // Bar starts in the recording, with a high voicing for each harmony.
  // Choose the notes individually in case the box opens across a bar line.
  const voicings = {
    D: [74,81,86], A: [76,81,88], B: [71,78,83], G: [74,79,86],
    E: [71,76,83], F: [73,78,85]
  };
  const changes = [
    [0,"D"],[2.17,"A"],[4.35,"D"],[6.54,"A"],[8.70,"B"],[10.88,"G"],
    [13.18,"D"],[15.35,"E"],[17.52,"A"],[19.73,"D"],[24.24,"A"],
    [26.37,"B"],[28.56,"G"],[30.79,"F"],[32.92,"B"],[35.08,"E"],
    [37.32,"A"],[39.71,"B"],[41.94,"G"],[44.14,"D"],[46.33,"A"],
    [48.52,"B"],[50.69,"E"],[52.88,"G"],[55.13,"A"],[57.45,"G"],
    [59.54,"A"],[61.64,"F"],[63.77,"B"],[65.97,"E"],[68.09,"G"],
    [70.28,"D"],[72.48,"A"],[74.95,"D"],[77.19,"A"],[79.40,"B"],
    [81.59,"G"],[83.84,"D"],[86.02,"E"],[88.25,"A"],[90.55,"D"],
    [93.01,"G"],[97.67,"D"],[99.98,"A"],[102.55,"D"]
  ];

  function giftChime(again) {
    if (!musicEnabled || document.hidden || score.paused) return;
    const audio = soundContext();
    if (!audio) return;
    quietBells();
    const bus = bells = audio.createGain();
    bus.connect(audio.destination);
    const pattern = again || reduceMotion.matches ? [[1,0,.023]] :
      [[0,0,.028],[1,.49,.032],[2,.91,.025]];
    const start = audio.currentTime + .012;
    for (const [index, delay, strength] of pattern) {
      const when = start + delay;
      const time = (score.currentTime + delay) % (score.duration || Infinity);
      let chord = "D";
      for (const [at, name] of changes) {
        if (at > time) break;
        chord = name;
      }
      const hz = 440 * 2 ** ((voicings[chord][index] - 69) / 12);
      for (const [ratio, amplitude, duration] of [[1,1,1.32],[2.008,.17,.42]]) {
        const tone = audio.createOscillator(), gain = audio.createGain();
        tone.frequency.value = hz * ratio;
        gain.gain.setValueAtTime(.00001, when);
        gain.gain.exponentialRampToValueAtTime(strength * amplitude, when + .013);
        gain.gain.exponentialRampToValueAtTime(.00001, when + duration);
        tone.connect(gain).connect(bus);
        tone.start(when);
        tone.stop(when + duration + .01);
      }
    }
  }

  const canvas=document.getElementById("tree");
  const zone=document.getElementById("tree-frame");
  const wishes=window.WinterWishes(scene);
  const parcel=window.WinterParcel(scene,giftChime);
  const modalOpen=()=>wishes.dialog.hasAttribute("open")||parcel.dialog.hasAttribute("open");
  let begin=0,pausedAt=0,loop=0,last=0;
  let manual=0,velocity=0,drag=null,renderer=null,still=false;
  const hit={x:0,y:0,time:-100,age:100};
  let liveCanvas=canvas,redrawBehindDialog=false;
  const makeFallback=()=>{
    const replacement=canvas.cloneNode(false);
    liveCanvas.replaceWith(replacement);
    liveCanvas=replacement;
    wishes.hide();
    renderer=window.WinterFallback(replacement,zone,wishes.project);
    if(opened&&!document.hidden&&!modalOpen())renderer.play();
    still=false;
  };
  function ready(){
    try{
      renderer=window.WinterRenderer(canvas,zone,wishes.project,invalidate);
      canvas.addEventListener("webglcontextlost",ev=>{
        ev.preventDefault();
        if(liveCanvas===canvas)makeFallback();
      });
    }catch(error){
      console.warn("Using light display",error.message);
      makeFallback();
    }
    openGlobe.disabled=false;
    hint.textContent="轻触水晶球，点亮圣诞";
  }
  // Pan is measured in world units at 1x. The projection scales about the
  // visual centre of the fir, leaving snow, text and all controls screen-fixed.
  const lens={zoom:1,x:0,y:0,spinning:true}, goal={zoom:1,x:0,y:0};
  const spinButton=document.getElementById("spin");
  const zoomIn=document.getElementById("zoom-in");
  const zoomOut=document.getElementById("zoom-out");
  const zoomReset=document.getElementById("zoom-reset");
  const zoomValue=document.getElementById("zoom-value");
  const instruction=scene.querySelector(".drag-note span");
  const touchDevice=matchMedia("(pointer:coarse)");
  instruction.textContent=touchDevice.matches?"双指放大，轻触挂球读祝福":"滚轮放大，轻点挂球读祝福";
  const points=new Map(), limit=3.2;
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  let bounds,pinch=null,lastTap=null,auto=true;
  let wishTimer;
  function stopPendingWish(){clearTimeout(wishTimer)}
  let theta=0,rate=0,prevTime=0,hold=0,dirty=true;
  function measure(){
    const rect=zone.getBoundingClientRect();
    const unit=Math.min(rect.height/7.34,rect.width/5.1);
    bounds={x:rect.left+rect.width/2,y:rect.top+rect.height/2-unit*.08,unit:unit||1};
    bounds.shift=(scene.clientWidth/2-bounds.x)/bounds.unit;
  }
  // The landscape overview shares the canvas with a right-hand greeting.
  // Button zooms reclaim that space, while pinch and wheel keep their pivot.
  function reframe(z){return bounds.shift*clamp((z-1)/1.36,0,1)}
  function controls(){
    const close=lens.zoom>1||goal.zoom>1;
    const spinning=!close&&auto;
    lens.spinning=spinning;
    if(lens.zoom<1.08)wishes.hide();
    const entering=close&&!scene.classList.contains("closeup");
    scene.classList.toggle("closeup",close);
    if(entering)wishes.measure();
    const level=String(Number(lens.zoom.toFixed(3)));
    if(scene.dataset.zoom!==level){
      scene.dataset.zoom=level;
      zoomValue.textContent=(lens.zoom>1&&lens.zoom<1.05?Math.max(1.01,lens.zoom).toFixed(2):lens.zoom.toFixed(1))+"×";
      scene.style.setProperty("--detail",String(clamp((lens.zoom-1)*5.5,0,1)));
    }
    const disabled=String(goal.zoom>=limit);
    if(zoomIn.getAttribute("aria-disabled")!==disabled)zoomIn.setAttribute("aria-disabled",disabled);
    if(spinButton.getAttribute("aria-pressed")!==String(spinning)){
      spinButton.setAttribute("aria-pressed",String(spinning));
      spinButton.title=spinning?"暂停旋转":"开始旋转";
      spinButton.setAttribute("aria-label",spinButton.title);
    }
    if(close&&document.activeElement===spinButton){
      zoomReset.focus({preventScroll:true});
    }else if(!close&&(document.activeElement===zoomReset||document.activeElement===zoomOut)){
      zoomIn.focus({preventScroll:true});
    }
  }
  function invalidate(){
    dirty=true;still=false;
    if(opened&&modalOpen())redrawBehindDialog=true;
  }
  function resetCamera(){
    stopPendingWish();
    points.clear();pinch=null;drag=null;lastTap=null;
    auto=!reduceMotion.matches;
    theta=reduceMotion.matches?.25:0;prevTime=0;rate=0;hold=0;manual=velocity=0;
    Object.assign(goal,{zoom:1,x:0,y:0});Object.assign(lens,goal);
    scene.classList.remove("view-ready");
    parcel.reset();
    measure();controls();invalidate();
  }
  function aim(z,x,y,instant=false){
    stopPendingWish();
    if(z<1.004)z=1;
    // Hand off at the current angle. A close-up never inherits a flick or
    // the residual angular speed of the automatic overview.
    if(z>1){rate=0;velocity=0}
    else if(goal.zoom>1){auto=!reduceMotion.matches;hold=0}
    goal.zoom=z;
    goal.y=clamp(y,-4.08*(z-1),4.15*(z-1));
    // Narrower at the crown so a drag cannot lose the tree in a corner.
    const span=Math.max(0,2.53*(z-1)-.402*Math.max(0,goal.y));
    goal.x=clamp(x,-span,span+reframe(z));
    if(instant||points.size||reduceMotion.matches)Object.assign(lens,goal);
    controls();invalidate();
  }
  function zoomBy(ratio,x,y){
    const z=clamp(goal.zoom*ratio,1,limit),k=z/goal.zoom;
    if(x===undefined){
      aim(z,(goal.x-reframe(goal.zoom))*k+reframe(z),goal.y*k);
      return;
    }
    aim(z,goal.x*k+(1-k)*(x-bounds.x)/bounds.unit,
          goal.y*k+(1-k)*(y-bounds.y)/bounds.unit);
  }
  function resetZoom(){aim(1,0,0)}
  function toggleSpin(){
    stopPendingWish();
    auto=!auto;
    hold=0;velocity=0;controls();invalidate();
  }
  zoomIn.addEventListener("click",()=>zoomBy(1.48));
  zoomOut.addEventListener("click",()=>zoomBy(1/1.48));
  zoomReset.addEventListener("click",resetZoom);
  spinButton.addEventListener("click",toggleSpin);
  scene.addEventListener("wheel",e=>{
    if(!opened||modalOpen()||!e.deltaY)return;
    e.preventDefault();
    const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
    const factor=Math.exp(-clamp(dy*(e.ctrlKey?.009:.00175),-.7,.7));
    if(e.target===liveCanvas)zoomBy(factor,e.clientX,e.clientY);
    else zoomBy(factor);
  },{passive:false});
  window.addEventListener("keydown",e=>{
    if(!opened||modalOpen()||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==="+"||e.key==="=")zoomBy(1.48);
    else if(e.key==="-"||e.key==="_")zoomBy(1/1.48);
    else if(e.key==="0"||e.key==="Escape")resetZoom();
    else if(["ArrowLeft","ArrowRight","ArrowDown","ArrowUp"].includes(e.key)){
      const dx=Number(e.key==="ArrowLeft")-Number(e.key==="ArrowRight");
      const dy=Number(e.key==="ArrowUp")-Number(e.key==="ArrowDown");
      if(dx){manual-=dx*.125;hold=.83;invalidate()}
      else if(goal.zoom>1)aim(goal.zoom,goal.x,goal.y+dy*.39);
      else return;
    }else return;
    e.preventDefault();
  });
  function pair(){
    const [a,b]=points.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,Math.hypot(b.x-a.x,b.y-a.y))};
  }
  function startGesture(now,multi=false) {
    pinch=null;drag=null;velocity=0;hold=.65;
    if(points.size===2){
      lastTap=null;
      const mid=pair();
      pinch={...goal,d:mid.d,cx:mid.x,cy:mid.y};
    }else if(points.size===1){
      const [p]=points.values();
      drag={...p,last:now,startX:p.x,startY:p.y,moved:0,multi};
    }
    invalidate();
  }
  scene.addEventListener("pointerdown",e=>{
    if(!opened||modalOpen()||e.target!==liveCanvas||e.button!==0||points.size>=2)return;
    stopPendingWish();
    if(!points.size){measure(); Object.assign(goal,{zoom:lens.zoom,x:lens.x,y:lens.y})}
    points.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.shiftKey});
    liveCanvas.setPointerCapture(e.pointerId);
    startGesture(e.timeStamp);
  });
  scene.addEventListener("pointermove",e=>{
    const p=points.get(e.pointerId);
    if(!p){
      if(e.pointerType==="mouse"&&lens.zoom>1){
        scene.classList.toggle("over-wish",e.target===liveCanvas&&!!wishes.pick(e.clientX,e.clientY));
      }
      return;
    }
    p.x=e.clientX;p.y=e.clientY;
    if(pinch){
      const m=pair();
      const z=clamp(pinch.zoom*m.d/pinch.d,1,limit),k=z/pinch.zoom;
      aim(z,pinch.x*k+(m.x-bounds.x-k*(pinch.cx-bounds.x))/bounds.unit,
            pinch.y*k+(m.y-bounds.y-k*(pinch.cy-bounds.y))/bounds.unit,true);
      return;
    }
    if(!drag)return;
    const dx=p.x-drag.x,dy=p.y-drag.y;
    drag.moved=Math.max(drag.moved,Math.hypot(p.x-drag.startX,p.y-drag.startY));
    if(drag.moved<7)return;
    const da=dx*4.48/Math.min(810,bounds.unit*5.1)/lens.zoom;
    if(lens.zoom>1){
      // One finger turns the tree while travelling up/down its branches.
      // Two fingers or Shift-drag can also move the frame horizontally.
      if(!drag.pan)manual+=da;
      if(dy||drag.pan){
        aim(lens.zoom,lens.x+(drag.pan?dx/bounds.unit:0),lens.y+dy/bounds.unit,true);
      }
    }else{
      const dt=Math.max(e.timeStamp-drag.last,8);
      manual+=da;
      velocity=clamp(da*1000/dt,-4.6,4.6)*.48+velocity*.52;
    }
    drag.x=p.x;drag.y=p.y;drag.last=e.timeStamp;
    invalidate();
  });
  function release(e){
    if(!points.delete(e.pointerId))return;
    if(points.size){startGesture(e.timeStamp,true);return}
    if(drag&&e.type==="pointerup"&&!drag.multi&&drag.moved<7){
      const r=liveCanvas.getBoundingClientRect();
      if(lastTap&&e.timeStamp-lastTap.at<335&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<34){
        if(goal.zoom>1)resetZoom();else zoomBy(2.22,e.clientX,e.clientY);
        lastTap=null;hit.time=-100;
      }else{
        lastTap={at:e.timeStamp,x:e.clientX,y:e.clientY};
        const pin=wishes.pick(e.clientX,e.clientY);
        if(pin){
          // Wait out the double tap, so a zoom reset never opens a letter.
          wishTimer=setTimeout(()=>{
            if(opened&&!modalOpen()&&!document.hidden&&!points.size)wishes.open(pin);
          },335);
        }else if(!reduceMotion.matches){
          hit.x=(e.clientX-r.left)/r.width*2-1;
          hit.y=1-(e.clientY-r.top)/r.height*2;
          hit.time=(performance.now()-begin)/1000;
        }
      }
    }else lastTap=null;
    if(lens.zoom>1||!drag||drag.multi||drag.moved<7||e.timeStamp-drag.last>105||reduceMotion.matches||e.type!=="pointerup")velocity=0;
    drag=null;pinch=null;hold=.54;
    invalidate();
  }
  for(const event of ["pointerup","pointercancel","lostpointercapture"])scene.addEventListener(event,release);
  function cancelGesture(){
    stopPendingWish();
    points.clear();drag=null;pinch=null;lastTap=null;velocity=0;
  }
  const reducedChange=()=>{
    auto=!reduceMotion.matches;
    rate=0;velocity=0;controls();invalidate();
  };
  reduceMotion.addEventListener?.("change",reducedChange);
  function updateCamera(t,delta){
    const k=reduceMotion.matches?1:1-Math.exp(-delta*17);
    for(const key of ["zoom","x","y"]){
      const dif=goal[key]-lens[key];
      if(dif)dirty=true;
      lens[key]+=Math.abs(dif)<.001?dif:dif*k;
    }
    if(dirty){controls();dirty=false}
    const active=lens.spinning&&!points.size;
    hold=Math.max(0,hold-delta);
    const speed=active&&hold<=0 ? .213 : 0;
    rate+=(speed-rate)*(1-Math.exp(-delta*4.4));
    if(!points.size){
      if(Math.abs(velocity)>.001){
        manual+=velocity*(1-Math.exp(-delta*3.56))/3.56;
        velocity*=Math.exp(-delta*3.56);
      }
      theta+=rate*delta;
      if(active&&!reduceMotion.matches&&prevTime<4.65){
        const ease=s=>{const v=clamp((s-.66)/3.99,0,1);return v*v*(3-2*v)};
        theta+=1.88*(ease(t)-ease(prevTime));
      }
    }
    prevTime=t;
    lens.moving=!!(active&&hold<=0);
  }
  function frame(now){
    if(!opened||document.hidden)return;
    loop=requestAnimationFrame(frame);
    const elapsed=Math.max(0,(now-begin)/1000);
    const reduced=reduceMotion.matches;
    const t=reduced?8:elapsed;
    if(t>=4.7&&!scene.classList.contains("view-ready"))scene.classList.add("view-ready");
    if(t>=7.8)parcel.reveal();
    if(modalOpen()){
      // Keep a paused backdrop in proportion if the phone turns mid-letter.
      if(redrawBehindDialog){
        redrawBehindDialog=false;
        renderer.render(t,theta+manual,hit,now,manual,lens);
      }
      return;
    }
    if(reduced&&still&&!drag&&!lens.spinning)return;
    if(!reduced&&now-last<1000/72-1)return;
    const delta=Math.min(.09,Math.max(0,(now-last)/1000));
    last=now;
    updateCamera(t,delta);
    hit.age=elapsed-hit.time;
    renderer.render(t,theta+manual,hit,now,manual,lens);
    still=reduced;
  }
  function resize(){
    const oldShift=bounds?reframe(goal.zoom):0;
    measure();
    if(goal.zoom>1&&Math.abs(oldShift-reframe(goal.zoom))>.002){
      aim(goal.zoom,goal.x-oldShift+reframe(goal.zoom),goal.y,true);
    }
    if(scene.classList.contains("closeup"))wishes.measure();
    if(renderer)renderer.resize();
    redrawBehindDialog=opened&&modalOpen();
    still=false;
  }
  addEventListener("resize",resize);
  if(window.visualViewport)visualViewport.addEventListener("resize",resize);
  openGlobe.addEventListener("click",()=>{
    if(openGlobe.disabled||opened)return;
    opened=true;
    resetCamera();
    if(renderer.reset)renderer.reset();
    if(renderer.play)renderer.play();
    manual=0;velocity=0;hit.time=-100;last=0;still=false;
    stage.classList.add("open");
    scene.removeAttribute("aria-hidden");
    openGlobe.tabIndex=-1;
    replay.focus({preventScroll:true});
    intro.setAttribute("aria-hidden","true");
    if(musicEnabled)startMusic();
    begin=performance.now();
    cancelAnimationFrame(loop);
    loop=requestAnimationFrame(frame);
  });
  replay.addEventListener("click",()=>{
    opened=false;
    resetCamera();
    if(renderer.pause)renderer.pause();
    cancelAnimationFrame(loop);
    pauseMusic(true);
    stage.classList.remove("open");
    intro.removeAttribute("aria-hidden");
    openGlobe.tabIndex=0;
    openGlobe.focus({preventScroll:true});
    scene.setAttribute("aria-hidden","true");
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){
      cancelGesture();
      pausedAt=performance.now();
      if(renderer&&renderer.pause)renderer.pause();
      cancelAnimationFrame(loop);
      pauseMusic();
    }else if(opened){
      const hiddenTime=performance.now()-pausedAt;
      if(renderer.play&&!modalOpen())renderer.play();
      begin+=hiddenTime;
      if(musicEnabled)startMusic();
      cancelAnimationFrame(loop);
      loop=requestAnimationFrame(frame);
    }
  });
  const modalObserver=new MutationObserver(()=>{
    if(opened&&musicEnabled&&!document.hidden&&!score.paused){
      fadeTo(listeningLevel(),modalOpen()?540:920);
    }
    if(!modalOpen())quietBells();
    if(modalOpen()){
      cancelGesture();
      if(renderer.pause)renderer.pause();
    }else if(opened){
      if(renderer.play&&!document.hidden)renderer.play();
      resize();last=performance.now();
    }
  });
  modalObserver.observe(parcel.dialog,{attributes:true,attributeFilter:["open"]});
  modalObserver.observe(wishes.dialog,{attributes:true,attributeFilter:["open"]});
  ready();
  resetCamera();

};
