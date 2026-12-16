(() => {
  "use strict";
  const replay = document.getElementById("replay");

  const stage = document.getElementById("stage");
  const intro = document.getElementById("intro");
  const scene = document.getElementById("scene");
  const openGift = document.getElementById("open-gift");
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
        // A short bell at the clasp, followed by the existing music box.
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
  const present=document.getElementById("present");
  const letter=document.getElementById("letter");
  let begin=0,litAt=null,pausedAt=0,loop=0,last=0;
  let manual=0,velocity=0,drag=null,renderer=null,still=false;
  const hit={x:0,y:0,time:-100,age:100};
  let liveCanvas=canvas;
  const makeFallback=()=>{
    const replacement=canvas.cloneNode(false);
    liveCanvas.replaceWith(replacement);
    liveCanvas=replacement;
    renderer=window.WinterFallback(replacement,zone);
    if(opened&&!document.hidden)renderer.play();
    still=false;
  };
  function ready(){
    try{
      renderer=window.WinterRenderer(canvas,zone);
      canvas.addEventListener("webglcontextlost",ev=>{
        ev.preventDefault();
        if(liveCanvas===canvas)makeFallback();
      });
    }catch(error){
      console.warn("Using light display",error.message);
      makeFallback();
    }
    openGift.disabled=false;
    hint.textContent="轻触星星开启";
  }
  function frame(now){
    if(!opened||document.hidden)return;
    loop=requestAnimationFrame(frame);
    const elapsed=Math.max(0,(now-begin)/1000);
    const reduced=reduceMotion.matches;
    const t=reduced?8:elapsed;
    if(litAt===null&&t>=4.7)litAt=now;
    if(litAt!==null&&present.hidden&&now-litAt>=3000)present.hidden=false;
    if(letter.hasAttribute("open")||(reduced&&still&&!drag))return;
    if(!reduced && now-last<1000/62)return;
    const delta=Math.min(.08,(now-last)/1000);
    last=now;
    if(!drag&&!reduced){manual+=velocity*delta;velocity*=Math.exp(-3.25*delta)}
    const orbit=reduced?.25:.229*t+1.73*(1-Math.exp(-t*.77));
    hit.age=elapsed-hit.time;
    renderer.render(t,orbit+manual,hit,now,manual);
    still=reduced;
    if(!reduced)still=false;
  }
  function resize(){
    if(renderer)renderer.resize();
    still=false;
  }
  addEventListener("resize",resize);
  if(window.visualViewport)visualViewport.addEventListener("resize",resize);
  scene.addEventListener("pointerdown",e=>{
    if(e.target!==liveCanvas||!e.isPrimary||e.button!==0)return;
    liveCanvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,last:e.timeStamp,y:e.clientY,moved:0};
    velocity=0;
  });
  scene.addEventListener("pointermove",e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x;
    const da=dx*5/Math.min(780,innerWidth);
    const dt=Math.max(e.timeStamp-drag.last,8);
    manual+=da;
    drag.moved+=Math.abs(dx);
    velocity=Math.max(-5,Math.min(5,da*1000/dt))*.65+velocity*.35;
    drag.x=e.clientX;drag.last=e.timeStamp;
    still=false;
  });
  function release(e){
    if(!drag||e.pointerId!==drag.id)return;
    if(e.type==="pointerup"&&drag.moved<7&&Math.abs(e.clientY-drag.y)<9&&!reduceMotion.matches){
      const r=liveCanvas.getBoundingClientRect();
      hit.x=(e.clientX-r.left)/r.width*2-1;
      hit.y=1-(e.clientY-r.top)/r.height*2;
      hit.time=(performance.now()-begin)/1000;
    }
    if(drag.moved<7||e.timeStamp-drag.last>110)velocity=0;
    drag=null;
    still=false;
  }
  for(const event of ["pointerup","pointercancel","lostpointercapture"])scene.addEventListener(event,release);
  present.addEventListener("click",()=>{
    if(!present.hasAttribute("data-ready"))document.getElementById("present-text").textContent="请刷新后再试";
  });
  openGift.addEventListener("click",()=>{
    if(openGift.disabled||opened)return;
    opened=true;
    if(renderer.play)renderer.play();
    manual=0;velocity=0;hit.time=-100;litAt=null;last=0;still=false;
    present.hidden=true;
    stage.classList.add("open");
    scene.removeAttribute("aria-hidden");
    openGift.tabIndex=-1;
    replay.focus({preventScroll:true});
    intro.setAttribute("aria-hidden","true");
    if(musicEnabled)startMusic(true);
    begin=performance.now();
    cancelAnimationFrame(loop);
    loop=requestAnimationFrame(frame);
  });
  replay.addEventListener("click",()=>{
    opened=false;
    if(renderer.pause)renderer.pause();
    cancelAnimationFrame(loop);
    pauseMusic();
    litAt=null;present.hidden=true;
    stage.classList.remove("open");
    intro.removeAttribute("aria-hidden");
    openGift.tabIndex=0;
    openGift.focus({preventScroll:true});
    scene.setAttribute("aria-hidden","true");
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){
      pausedAt=performance.now();
      if(renderer&&renderer.pause)renderer.pause();
      cancelAnimationFrame(loop);
      pauseMusic();
    }else if(opened){
      const hiddenTime=performance.now()-pausedAt;
      if(renderer.play)renderer.play();
      begin+=hiddenTime;
      if(litAt!==null)litAt+=hiddenTime;
      if(musicEnabled&&musicStarted)startMusic();
      cancelAnimationFrame(loop);
      loop=requestAnimationFrame(frame);
    }
  });
  ready();

})();
