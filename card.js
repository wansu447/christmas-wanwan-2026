(() => {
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

  // The traditional "Jingle Bells" chorus, arranged for synthesized music box.
  // Durations are measured in eighth notes; null slots sustain the preceding note.
  const melodyNotes = [
    [76,2],[76,2],[76,4], [76,2],[76,2],[76,4],
    [76,2],[79,2],[72,2],[74,2], [76,8],
    [77,2],[77,2],[77,2],[77,2], [77,2],[76,2],[76,2],[76,2],
    [76,2],[74,2],[74,2],[76,2], [74,4],[79,4],
    [76,2],[76,2],[76,4], [76,2],[76,2],[76,4],
    [76,2],[79,2],[72,2],[74,2], [76,8],
    [77,2],[77,2],[77,2],[77,2], [77,2],[76,2],[76,2],[76,2],
    [79,2],[79,2],[77,2],[74,2], [72,8]
  ];
  const melody = melodyNotes.flatMap(([pitch, ticks]) =>
    [{ pitch, ticks }, ...Array(ticks - 1).fill(null)]
  );
  const chordShapes = {
    C: [48,52,55], F: [41,45,48], G: [43,47,50]
  };
  const chords = ["C","C","C","C","F","C","G","G",
                  "C","C","C","C","F","C","G","C"];
  const beatSeconds = 60 / 112 / 2;
  let audioContext = null, masterGain = null, musicTimer = null, musicStartTimer = null;
  let musicEnabled = true, musicStarted = false, musicRun = 0, beat = 0;
  const activeNotes = new Set();

  function updateMusicButton(message) {
    musicToggle.title = message || (musicEnabled ? "关闭音乐" : "打开音乐");
    musicToggle.setAttribute("aria-pressed", String(musicEnabled));
    musicToggle.setAttribute("aria-label", musicEnabled ? "关闭背景音乐" : "开启背景音乐");
  }

  function note(midi, time, length, volume, tone) {
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    oscillator.type = tone;
    oscillator.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + .025);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + length);
    oscillator.connect(envelope);
    envelope.connect(masterGain);
    activeNotes.add(oscillator);
    oscillator.start(time);
    oscillator.stop(time + length + .03);
    oscillator.onended = () => {
      activeNotes.delete(oscillator);
      oscillator.disconnect();
      envelope.disconnect();
    };
  }

  function playBeat(run) {
    if (run !== musicRun || !opened || !musicEnabled || document.hidden || !audioContext) return;
    if (audioContext.state !== "running") {
      musicEnabled = false;
      updateMusicButton("♪ 点按开启音乐");
      return;
    }
    const time = audioContext.currentTime + .02;
    const currentNote = melody[beat % melody.length];
    if (currentNote !== null) {
      const length = Math.max(.32, currentNote.ticks * beatSeconds * .85);
      note(currentNote.pitch, time, length, .18, "sine");
      note(currentNote.pitch + 12, time, Math.min(length, .38), .035, "sine");
    }
    if (beat % 8 === 0) {
      for (const pitch of chordShapes[chords[Math.floor(beat / 8) % chords.length]]) {
        note(pitch, time, 1.85, .045, "triangle");
      }
    }
    beat++;
    musicTimer = window.setTimeout(() => playBeat(run), beatSeconds * 1000);
  }

  function pauseMusic() {
    musicRun++;
    if (musicTimer !== null) window.clearTimeout(musicTimer);
    if (musicStartTimer !== null) window.clearTimeout(musicStartTimer);
    musicTimer = musicStartTimer = null;
    if (masterGain && audioContext) {
      masterGain.gain.cancelScheduledValues(0);
      masterGain.gain.value = 0;
    }
    for (const oscillator of activeNotes) oscillator.stop();
    activeNotes.clear();
    if (audioContext && audioContext.state === "running") {
      audioContext.suspend().catch(() => {});
    }
  }

  function startMusic(unlock = false) {
    if (!opened || !musicEnabled || document.hidden || musicTimer !== null || musicStartTimer !== null) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) {
      musicEnabled = false;
      musicToggle.disabled = true;
      updateMusicButton("♪ 浏览器不支持音乐");
      return;
    }
    try {
      if (!audioContext) {
        audioContext = new Audio();
        masterGain = audioContext.createGain();
        masterGain.gain.value = 0;
        masterGain.connect(audioContext.destination);
      }
      musicStarted = true;
      const run = ++musicRun;
      audioContext.resume().then(() => {
        if (run !== musicRun || !opened || !musicEnabled || document.hidden) return;
        if (audioContext.state !== "running") throw new Error("Audio is blocked");
        updateMusicButton();
        // A short bell on the glass, followed by the music box.
        if (unlock && !reduceMotion.matches) {
          const at = audioContext.currentTime + .015;
          masterGain.gain.setValueAtTime(.27, at);
          for (const [pitch, delay, strength] of [[83,0,.13],[90,.139,.074],[95,.307,.054]]) {
            note(pitch, at + delay, 1.24, strength, "sine");
            note(pitch+12, at + delay, .54, strength*.22, "sine");
          }
        }
        const startWhenReady = () => {
          musicStartTimer = null;
          if (run !== musicRun || !opened || !musicEnabled || document.hidden) return;
          if (getComputedStyle(intro).visibility !== "hidden") {
            musicStartTimer = window.setTimeout(startWhenReady, 50);
            return;
          }
          masterGain.gain.setValueAtTime(.35, audioContext.currentTime);
          playBeat(run);
        };
        startWhenReady();
      }).catch(() => {
        if (run !== musicRun) return;
        musicEnabled = false;
        updateMusicButton("♪ 点按开启音乐");
      });
    } catch (error) {
      musicEnabled = false;
      updateMusicButton("♪ 点按开启音乐");
    }
  }

  musicToggle.addEventListener("click", () => {
    musicEnabled = !musicEnabled;
    updateMusicButton();
    if (musicEnabled) startMusic(); else pauseMusic();
  });

  const canvas=document.getElementById("tree");
  const zone=document.getElementById("tree-frame");
  const wishes=window.WinterWishes(scene);
  const parcel=window.WinterParcel(scene,again=>{
    if(!musicEnabled||!masterGain||audioContext?.state!=="running")return;
    const t=audioContext.currentTime;
    if(again||reduceMotion.matches){note(83,t,.69,.029);return}
    // Two tones for the bow, then a high overtone as the envelope rises.
    for(const [pitch,delay,gain] of [[76,0,.024],[83,.49,.028],[88,.62,.036],[95,.91,.016]]){
      note(pitch,t+delay,1.13,gain);
    }
  });
  const modalOpen=()=>wishes.dialog.hasAttribute("open")||parcel.dialog.hasAttribute("open");
  let begin=0,pausedAt=0,loop=0,last=0;
  let manual=0,velocity=0,drag=null,renderer=null,still=false;
  const hit={x:0,y:0,time:-100,age:100};
  let liveCanvas=canvas;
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
    scene.classList.toggle("closeup",close);
    const level=String(Number(lens.zoom.toFixed(3)));
    if(scene.dataset.zoom!==level){
      scene.dataset.zoom=level;
      zoomValue.textContent=lens.zoom.toFixed(1)+"×";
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
    if(modalOpen()||(reduced&&still&&!drag&&!lens.spinning))return;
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
    if(renderer&&!modalOpen())renderer.resize();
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
    if(musicEnabled)startMusic(true);
    begin=performance.now();
    cancelAnimationFrame(loop);
    loop=requestAnimationFrame(frame);
  });
  replay.addEventListener("click",()=>{
    opened=false;
    resetCamera();
    if(renderer.pause)renderer.pause();
    cancelAnimationFrame(loop);
    pauseMusic();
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
      if(musicEnabled&&musicStarted)startMusic();
      cancelAnimationFrame(loop);
      loop=requestAnimationFrame(frame);
    }
  });
  const modalObserver=new MutationObserver(()=>{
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

})();
