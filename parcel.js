// The secret is in the personal URL fragment only. An ordinary visit does
// not request the sealed note or disclose the recipient's collection status.
window.WinterParcel=function(scene,chime){
  "use strict";
  const $=id=>document.getElementById(id);
  const trigger=$("unwrap"),dialog=$("parcel"),close=$("parcel-close");
  const title=$("parcel-title"),body=$("parcel-message"),post=$("parcel-postscript");
  const slip=dialog.querySelector(".pickup-slip"),place=$("pickup-place"),code=$("pickup-code");
  const copy=$("copy-code"),status=$("copy-status"),retry=$("parcel-retry");
  const label=$("unwrap-label"),caption=$("code-caption"),sync=$("parcel-sync");
  const sheet=dialog.querySelector(".parcel-sheet"),back=$("back-to-fir");
  sheet.addEventListener("scroll",()=>close.classList.toggle("scrolled",sheet.scrollTop>8),{passive:true});
  const native=typeof dialog.showModal==="function";
  const dust=dialog.querySelector(".parcel-stars");
  for(let i=1;i<=28;i++){
    const light=document.createElement("i");
    const a=i*2.399963,r=.79+.21*Math.sin(i*9.2);
    light.style.left=(50+47*r*Math.cos(a))+"%";
    light.style.top=(51+44*r*Math.sin(a))+"%";
    light.style.animationDelay=(-i*.436)+"s";
    dust.append(light);
  }
  // Short, staggered arcs of light follow the lid, then fall away from the seal.
  const sparks=dialog.querySelector(".parcel-sparks");
  for(let i=1;i<=36;i++){
    const point=document.createElement("i"),a=i*2.399963;
    const reach=.76+.24*Math.sin(6.7*i);
    point.style.setProperty("--x",Math.cos(a)*7.9*reach+"em");
    point.style.setProperty("--rise",(-3.6+Math.sin(a)*2.5)*reach+"em");
    point.style.setProperty("--wait",(.51+(i%8)*.043)+"s");
    sparks.append(point);
  }
  let sequence=0,refetch=0,feedback=0,lastCheck=0,active=false;
  let seen=false,payload="",fetching,copyRun=0;
  function resetCopy(){
    copyRun++;
    clearTimeout(feedback);
    caption.textContent="取件码";status.textContent="";
    copy.textContent="复制";copy.classList.remove("copied");
  }
  const unbase=value=>{
    const s=value.replace(/-/g,"+").replace(/_/g,"/");
    return Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  };
  function record(){
    return new Promise((resolve,reject)=>{
      // Keep connect-src closed. Only a fixed local script containing a
      // base64url envelope is loaded, independently of the private fragment.
      const script=document.createElement("script");
      script.src="arrival.js?read="+Date.now();
      const finish=ok=>{
        script.onload=script.onerror=null;
        clearTimeout(timer);
        const value=window.WanwanDelivery;
        delete window.WanwanDelivery;
        script.remove();
        if(ok&&typeof value==="string"&&/^[A-Za-z0-9_-]{40,1600}$/.test(value))resolve(value);
        else reject(Error("unavailable"));
      };
      const timer=setTimeout(()=>finish(false),11000);
      script.onload=()=>finish(true);
      script.onerror=()=>finish(false);
      document.head.append(script);
    });
  }
  async function read(raw){
    if(!fetching)fetching=record().finally(()=>{fetching=null});
    const encoded=await fetching,bytes=unbase(encoded);
    const key=await crypto.subtle.importKey("raw",unbase(raw),"AES-GCM",false,["decrypt"]);
    const plain=await crypto.subtle.decrypt({
      name:"AES-GCM",iv:bytes.subarray(0,12),
      additionalData:new TextEncoder().encode("wanwan/christmas/2026/parcel/1")
    },key,bytes.subarray(12));
    return {data:JSON.parse(new TextDecoder().decode(plain)),encoded};
  }
  function clearNote(){
    active=false;payload="";
    clearTimeout(refetch);resetCopy();
    slip.hidden=retry.hidden=sync.hidden=true;
    place.textContent=code.textContent=post.textContent=sync.textContent="";
    dialog.classList.remove("arrived");
  }
  function say(headline,text,pencil=""){
    title.textContent=headline;
    body.textContent=text;
    post.textContent=pencil;
  }
  function memory(claimed){
    clearNote();
    const kind=claimed?"claimed":"souvenir";
    trigger.dataset.memory=dialog.dataset.memory=kind;
    label.textContent=claimed?"礼物已领取":"圣诞留念";
    trigger.title="查看圣诞纪念卡";
    sheet.setAttribute("aria-label","圣诞纪念卡");
    back.hidden=false;
    if(claimed){
      say("礼物领取成功","万万，愿拆开礼物时的那份欢喜，\n陪你走进新的一年。");
    }else{
      say("圣诞快乐，万万","想再看雪的时候，\n就回来摇一摇这只金铃吧。");
    }
  }
  // Check the personal link while the scene is growing. Only the completed
  // state may be shown in advance. A pickup ticket still requires a tap.
  async function prepare(){
    const id=++sequence;
    clearNote();
    delete trigger.dataset.memory;
    trigger.removeAttribute("title");
    delete dialog.dataset.memory;
    sheet.setAttribute("aria-label","圣诞礼物小笺");
    back.hidden=true;
    label.textContent="圣诞礼物";
    say("万万的圣诞礼物","");
    const secret=location.hash.match(/^#noel-([A-Za-z0-9_-]{43})$/);
    if(!secret)return memory(false);
    if(dialog.hasAttribute("open"))return load();
    if(!window.crypto?.subtle)return;
    try{
      const {data}=await read(secret[1]);
      if(id!==sequence)return;
      if(data.status==="claimed")memory(true);
      else label.textContent="拆开圣诞礼物";
    }catch{
      // A tap can retry on a slow connection.
    }
  }
  function recheck(){
    clearTimeout(refetch);
    if(!document.hidden&&dialog.hasAttribute("open"))refetch=setTimeout(()=>load(true),60000);
  }
  async function load(quiet=false){
    const id=++sequence;
    if(!quiet)clearNote();
    const secret=location.hash.match(/^#noel-([A-Za-z0-9_-]{43})$/);
    if(!secret){
      return memory(false);
    }
    if(!window.crypto?.subtle){
      say("这封小笺还没打开","请用手机自带的浏览器打开完整链接。");
      return;
    }
    lastCheck=Date.now();
    if(!quiet)say("万万的圣诞礼物","正在打开…");
    try{
      const {data,encoded}=await read(secret[1]);
      if(id!==sequence)return;
      if(data.status==="claimed")return memory(true);
      retry.hidden=sync.hidden=true;
      if(active&&encoded===payload){recheck();return}
      const changed=active;
      if(data.pending===true){
        if(active)clearNote();
        label.textContent="再读圣诞小笺";
        say("万万，有份礼物在等你","这棵树可以隔着屏幕送给你。\n还有一份，想让你亲手拆开。",Date.now()<Date.parse("2026-12-24T00:00:00+08:00")?
          "等到平安夜，再来这里看看呀。":"等礼物到了，取件笺就会出现在这里。");
        recheck();return;
      }
      if(!data.place||!data.code||typeof data.note!=="string")throw Error("invalid");
      resetCopy();
      label.textContent="查看取件码";
      payload=encoded;
      say("你的圣诞好礼已送达","万万，凭取件码去这里领礼物吧。",data.note||"拆开的时候，记得替我笑一下呀。");
      place.textContent=data.place;code.textContent=data.code;
      code.classList.toggle("long",data.code.length>10);
      code.parentElement.classList.toggle("expanded",data.code.length>14);
      active=true;slip.hidden=false;
      if(changed){
        sync.textContent="取件笺刚刚更新了，请以这张为准。";
        sync.hidden=false;
      }
      recheck();
      dialog.classList.add("arrived");
    }catch(e){
      if(id!==sequence)return;
      if(active){
        sync.textContent="暂时无法核对更新，当前显示上次的取件笺。";
        sync.hidden=retry.hidden=false;recheck();return;
      }
      if(e.name==="OperationError"){
        say("这封小笺还没打开","请从我发给你的完整链接再进来一次。");
      }else{
        say("小笺暂时没能打开","检查一下网络，再试一次吧。");
        retry.hidden=false;recheck();
      }
    }
  }
  function dismiss(){
    if(!dialog.hasAttribute("open"))return;
    if(native)dialog.close();
    else{dialog.removeAttribute("open");scene.removeAttribute("inert")}
    ++sequence;
    if(!dialog.dataset.memory)clearNote();
    if(!trigger.hidden)trigger.focus({preventScroll:true});
  }
  trigger.addEventListener("click",()=>{
    if(dialog.hasAttribute("open")||scene.classList.contains("closeup"))return;
    dialog.classList.toggle("returning",seen);
    if(native)dialog.showModal();
    else{
      scene.setAttribute("inert","");
      dialog.setAttribute("open","");
      close.focus({preventScroll:true});
    }
    sheet.scrollTop=0;
    if(!dialog.dataset.memory)load();
    chime(seen||!!dialog.dataset.memory);seen=true;
  });
  dialog.addEventListener("cancel",e=>{e.preventDefault();dismiss()});
  if(!native)document.addEventListener("keydown",e=>{if(e.key==="Escape")dismiss()});
  dialog.addEventListener("click",e=>{if(e.target===dialog)dismiss()});
  close.addEventListener("click",dismiss);
  back.addEventListener("click",dismiss);
  retry.addEventListener("click",()=>load(active));
  function refresh(){
    if(document.hidden||dialog.dataset.memory||!location.hash.startsWith("#noel-"))return;
    if(dialog.hasAttribute("open"))load(true);
    else prepare();
  }
  addEventListener("online",refresh);
  addEventListener("pageshow",e=>{if(e.persisted)refresh()});
  addEventListener("hashchange",()=>{
    seen=false;sheet.scrollTop=0;prepare();
  });
  document.addEventListener("visibilitychange",()=>{
    if(dialog.dataset.memory)return;
    if(document.hidden)clearTimeout(refetch);
    else if(dialog.hasAttribute("open")&&location.hash.startsWith("#noel-")){
      if(Date.now()-lastCheck>2500)refresh();else recheck();
    }
  });
  copy.addEventListener("click",async()=>{
    if(!active)return;
    resetCopy();
    const attempt=copyRun;
    try{
      await navigator.clipboard.writeText(code.textContent);
      if(attempt!==copyRun)return;
      copy.classList.add("copied");
      copy.textContent="已复制";status.textContent="取件码已复制";
    }catch{
      if(attempt!==copyRun)return;
      const select=getSelection(),range=document.createRange();
      range.selectNodeContents(code);select.removeAllRanges();select.addRange(range);
      caption.textContent=status.textContent="请长按取件码复制";
    }
    feedback=setTimeout(resetCopy,3200);
  });
  prepare();
  return {dialog,
    reveal(){
      if(!trigger.hidden)return;
      trigger.hidden=false;
    },
    reset(){
      trigger.hidden=true;seen=false;
      dismiss();
    }
  };
};
