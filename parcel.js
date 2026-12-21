// The secret is in the personal URL fragment only. An ordinary visit does
// not request the sealed note. Reopen the same link to see a later delivery.
window.WinterParcel=function(scene,chime){
  "use strict";
  const $=id=>document.getElementById(id);
  const trigger=$("unwrap"),dialog=$("parcel"),close=$("parcel-close");
  const title=$("parcel-title"),body=$("parcel-message"),post=$("parcel-postscript");
  const slip=dialog.querySelector(".pickup-slip"),place=$("pickup-place"),code=$("pickup-code");
  const copy=$("copy-code"),status=$("copy-status"),retry=$("parcel-retry");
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
  let sequence=0,refetch=0,feedback=0,lastCheck=0,active=false;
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
    const encoded=await record(),bytes=unbase(encoded);
    const key=await crypto.subtle.importKey("raw",unbase(raw),"AES-GCM",false,["decrypt"]);
    const plain=await crypto.subtle.decrypt({
      name:"AES-GCM",iv:bytes.subarray(0,12),
      additionalData:new TextEncoder().encode("wanwan/christmas/2026/parcel/1")
    },key,bytes.subarray(12));
    return JSON.parse(new TextDecoder().decode(plain));
  }
  function clearNote(){
    active=false;
    clearTimeout(refetch);clearTimeout(feedback);
    slip.hidden=retry.hidden=true;
    status.textContent=place.textContent=code.textContent=post.textContent="";
    copy.textContent="复制";
    dialog.classList.remove("arrived");
  }
  function say(headline,text,pencil=""){
    title.textContent=headline;
    body.textContent=text;
    post.textContent=pencil;
  }
  function recheck(){
    clearTimeout(refetch);
    if(!document.hidden&&dialog.hasAttribute("open")&&!active)refetch=setTimeout(()=>load(true),60000);
  }
  async function load(quiet=false){
    const id=++sequence;
    if(!quiet)clearNote();
    const secret=location.hash.match(/^#noel-([A-Za-z0-9_-]{43})$/);
    if(!secret){
      say("万万，有份礼物在等你","我把它藏进了一条只发给你的链接里。","从那条链接进来，就能读到我留的小笺。");
      return;
    }
    if(!window.crypto?.subtle){
      say("这封小笺还没打开","请用手机自带的浏览器打开完整链接。");
      return;
    }
    lastCheck=Date.now();
    if(!quiet)say("万万，有份礼物在等你","正在打开你的小笺…");
    try{
      const data=await read(secret[1]);
      if(id!==sequence)return;
      retry.hidden=true;
      if(data.pending===true){
        say("万万，有份礼物在等你","这棵树可以隔着屏幕送给你。\n还有一份，想让你亲手拆开。",Date.now()<Date.parse("2026-12-24T00:00:00+08:00")?
          "等到平安夜，再来这里看看呀。":"等礼物到了，取件笺就会出现在这里。");
        recheck();return;
      }
      if(!data.place||!data.code||typeof data.note!=="string")throw Error("invalid");
      say("你的圣诞好礼已送达","万万，凭取件码去这里领礼物吧。",data.note||"拆开的时候，记得替我笑一下呀。");
      place.textContent=data.place;code.textContent=data.code;
      code.classList.toggle("long",data.code.length>10);
      active=true;slip.hidden=false;
      dialog.classList.add("arrived");
    }catch(e){
      if(id!==sequence)return;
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
    ++sequence;clearNote();
    if(!trigger.hidden)trigger.focus({preventScroll:true});
  }
  trigger.addEventListener("click",()=>{
    if(dialog.hasAttribute("open")||scene.classList.contains("closeup"))return;
    if(native)dialog.showModal();
    else{
      scene.setAttribute("inert","");
      dialog.setAttribute("open","");
      close.focus({preventScroll:true});
    }
    dialog.scrollTop=0;load();chime();
  });
  dialog.addEventListener("cancel",e=>{e.preventDefault();dismiss()});
  if(!native)document.addEventListener("keydown",e=>{if(e.key==="Escape")dismiss()});
  dialog.addEventListener("click",e=>{if(e.target===dialog)dismiss()});
  close.addEventListener("click",dismiss);
  retry.addEventListener("click",()=>load());
  addEventListener("hashchange",()=>{if(dialog.hasAttribute("open"))load()});
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)clearTimeout(refetch);
    else if(dialog.hasAttribute("open")&&!active&&location.hash.startsWith("#noel-")){
      if(Date.now()-lastCheck>5000)load(true);else recheck();
    }
  });
  copy.addEventListener("click",async()=>{
    if(!active)return;
    const id=sequence;
    clearTimeout(feedback);
    try{
      await navigator.clipboard.writeText(code.textContent);
      if(id!==sequence)return;
      copy.textContent="已复制";status.textContent="取件码已复制";
    }catch{
      if(id!==sequence)return;
      const select=getSelection(),range=document.createRange();
      range.selectNodeContents(code);select.removeAllRanges();select.addRange(range);
      status.textContent="请长按取件码复制";
    }
    feedback=setTimeout(()=>{copy.textContent="复制";status.textContent=""},3200);
  });
  return {dialog,
    reveal(){
      if(!trigger.hidden)return;
      scene.classList.add("with-parcel");
      trigger.hidden=false;
    },
    reset(){
      trigger.hidden=true;
      dismiss();scene.classList.remove("with-parcel");
    }
  };
};
