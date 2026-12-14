(() => {
  "use strict";
  const endpoint = "https://snowpost-ww26-d7f3.vqg5p4g8dh.chatgpt.site/api/snowpost";
  const get = id => document.getElementById(id);
  const btn = get("present"), label = get("present-text"), dialog = get("letter");
  const form = get("address-form"), name = get("recipient"), phone = get("mobile"), address = get("address");
  const claim = get("claim"), retry = get("retry"), error = get("form-error");
  const title = get("letter-title"), note = get("letter-note");
  const receiptKey = "xmas.ww26.receipt";
  const fields = [name,phone,address];
  const fallback = typeof dialog.showModal !== "function";
  let envelope = "", receipt = "", busy = false;
  try {
    const previous = sessionStorage.getItem(receiptKey);
    if (/^[A-F0-9]{10}$/.test(previous || "")) receipt = previous;
  } catch {}
  const normal = s=>s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g," ").trim().replace(/\s+/g," ");
  const copy = async input => {
    try {
      await navigator.clipboard.writeText(input.value);
      return true;
    } catch {
      input.focus(); input.select(); input.setSelectionRange(0,input.value.length);
      try { return document.execCommand("copy"); } catch { return false; }
    }
  };
  const contextBytes = new TextEncoder().encode("ChristmasPost/WW26/1");
  const curve = {name:"ECDH", namedCurve:"P-256"};
  const url64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const bytes64 = s => Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")), c=>c.charCodeAt(0));
  async function letterKey(secret, remotePoint, iv, usage) {
    const api = crypto.subtle;
    const other = await api.importKey("raw",remotePoint,curve,false,[]);
    const shared = await api.deriveBits({name:curve.name, public:other},secret,256);
    const seed = await api.importKey("raw",shared,"HKDF",false,["deriveKey"]);
    return api.deriveKey({name:"HKDF",hash:"SHA-256",salt:iv,info:contextBytes},
      seed,{name:"AES-GCM",length:256},false,[usage]);
  }
  async function fingerprint(envelope) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(envelope));
    return Array.from(new Uint8Array(digest), v=>v.toString(16).padStart(2,"0")).join("");
  }
  async function sealLetter(payload) {
    const api = crypto.subtle;
    const to = bytes64("BPIj2hzhCnU9DU953PpCvtvUs4m0GEhYJPvcuIb68SJRLMW7CBtG3_IQz36VGV9f6I2T-4B1t9PwYenQljVRU8A");
    const pair = await api.generateKey(curve,false,["deriveBits"]);
    const point = new Uint8Array(await api.exportKey("raw",pair.publicKey));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await letterKey(pair.privateKey,to,iv,"encrypt");
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    const padded = new Uint8Array(Math.max(128,Math.ceil(bytes.length/64)*64));
    if (padded.length > 1024) throw Error("too_long");
    padded.fill(32);
    padded.set(bytes);
    const body = await api.encrypt({name:"AES-GCM",iv,additionalData:contextBytes},key,padded);
    return "WW26."+url64(new Uint8Array([...point,...iv,...new Uint8Array(body)]));
  }
  function stage(view) {
    const done = view === "done", failed = view === "failed";
    dialog.dataset.stage = view;
    form.hidden = done || failed;
    get("received").hidden = !done;
    get("undelivered").hidden = !failed;
    title.textContent = done ? "地址已送达" : failed ? "还没收到回执" : "万万，圣诞快乐！";
    note.textContent = done ? "我会把这份礼物寄给你。\n愿你拆开时，和今天一样开心！" :
      failed ? "暂时无法确认地址是否送达，可以重试。" : "树下有份礼物，想寄到你手里。";
    label.textContent = done ? "查看礼物回执" : failed ? "继续领取礼物" : "拆开圣诞礼物";
    get("receipt").textContent = receipt;
    get("receipt-hint").textContent="礼物回执";
    get("code").value = failed ? envelope : "";
    get("copy-result").textContent = "";
    dialog.scrollTop = 0;
    if (dialog.hasAttribute("open")) title.focus({preventScroll:true});
  }
  function show() {
    if (dialog.hasAttribute("open")) return;
    if (fallback) {
      dialog.setAttribute("open","");
      dialog.setAttribute("role","dialog");
      dialog.setAttribute("aria-modal","true");
      document.body.classList.add("letter-fallback");
      get("stage").inert=true;
    } else dialog.showModal();
    dialog.scrollTop=0;
    title.focus({preventScroll:true});
    fitKeyboard();
  }
  function hide() {
    if (fallback) {
      get("stage").inert=false;
      dialog.removeAttribute("open");
      document.body.classList.remove("letter-fallback");
    } else dialog.close();
    btn.focus({preventScroll:true});
  }
  function fitKeyboard() {
    const v = window.visualViewport;
    if (!v || !dialog.hasAttribute("open")) return;
    if (v.height < innerHeight - 80 && v.scale <= 1.1) {
      dialog.style.maxHeight = Math.max(134, v.height - 16)+"px";
      dialog.style.top = (v.offsetTop + 8)+"px";
      dialog.style.bottom = "auto";
      dialog.style.marginBlock = "0";
      if (fields.includes(document.activeElement)) document.activeElement.scrollIntoView({block:"nearest"});
    } else {
      for (const p of ["max-height","top","bottom","margin-block"]) dialog.style.removeProperty(p);
    }
  }
  if(window.visualViewport) {
    window.visualViewport.addEventListener("resize",fitKeyboard);
    window.visualViewport.addEventListener("scroll",fitKeyboard);
  }
  btn.addEventListener("click",show);
  get("close-letter").addEventListener("click",hide);
  get("back-tree").addEventListener("click",hide);
  if(fallback) document.addEventListener("keydown",e=>{
    if (dialog.hasAttribute("open") && e.key==="Escape") hide();
  });
  function warn(control,message) {
    error.hidden = false;
    error.textContent = message;
    if (control) {
      control.after(error);
      control.setAttribute("aria-invalid","true");
      control.setAttribute("aria-describedby","form-error");
      control.focus();
    } else claim.before(error);
  }
  function clearError() {
    error.hidden=true;
    error.textContent="";
    fields.forEach(el=>{
      el.removeAttribute("aria-invalid");
      el.removeAttribute("aria-describedby");
    });
  }
  form.addEventListener("input",()=>{clearError();envelope=""});
  function resetForm() {
    form.reset();
    fields.forEach(el=>{ el.value=""; });
    clearError();
    envelope="";
  }
  get("another").addEventListener("click",()=>{
    resetForm();
    stage("form");
    note.textContent="新地址会另发一条回执。\n请把最新的编号告诉我。";
  });
  get("correct").addEventListener("click",()=>{if (!busy) {envelope="";stage("form")}});
  get("copy-receipt").addEventListener("click",async()=>{
    const hint=get("receipt-hint");
    try {
      await navigator.clipboard.writeText(receipt);
      hint.textContent="已复制";
    } catch {
      const range=document.createRange();
      range.selectNodeContents(get("receipt"));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      hint.textContent="请复制";
    }
    setTimeout(()=>{hint.textContent="礼物回执"},2500);
  });
  get("copy-code").addEventListener("click",async()=>{
    get("copy-result").textContent = (await copy(get("code"))) ?
      "口令已复制，请私发给送礼人。仅复制还没有送达。" :
      "请长按口令，选择全选并复制，再私发给送礼人。";
  });
  function lock(on) {
    busy=on;
    fields.forEach(el=>el.readOnly=on);
    retry.disabled=claim.disabled=get("correct").disabled=get("copy-code").disabled=on;
    claim.textContent=on ? "正在加密投递…" : "确认领取礼物";
    retry.textContent=on ? "正在重新投递…" : "重新投递";
    dialog.setAttribute("aria-busy",String(on));
  }
  async function deliver(data) {
    if(busy) return;
    lock(true);
    try {
      if (!envelope) envelope=await sealLetter(data);
      const expected=(await fingerprint(envelope)).slice(0,10).toUpperCase();
      const ctrl=new AbortController();
      const cancel=setTimeout(()=>ctrl.abort(),10000);
      try {
        const r=await fetch(endpoint, {
          method:"POST", body:envelope, headers:{"Content-Type":"text/plain;charset=UTF-8"},
          credentials:"omit", redirect:"error", referrerPolicy:"no-referrer", cache:"no-store", signal:ctrl.signal
        });
        if (!r.ok) throw Error("unconfirmed");
        const result=await r.json();
        if (result.ok!==true || result.receipt!==expected) throw Error("unconfirmed");
        receipt=expected;
        try{sessionStorage.setItem(receiptKey,receipt)}catch{}
        resetForm();
        stage("done");
      } finally { clearTimeout(cancel); }
    } catch(e) {
      if(!envelope) {
        warn(null,e.message==="too_long" ? "地址有些长，请精简后再试。" :
          "当前浏览器无法加密，信息没有发送。请用手机自带浏览器打开链接后重试。");
      } else {
        stage("failed");
      }
    } finally { lock(false); }
  }
  retry.addEventListener("click",()=>{if(envelope) deliver()});
  form.addEventListener("submit",e=>{
    e.preventDefault();
    if(busy) return;
    clearError();
    const fullName=normal(name.value);
    const mobile=normal(phone.value).normalize("NFKC").replace(/[\s()\-]/g,"").replace(/^0086/,"+86");
    const where=normal(address.value);
    if (!fullName || !/[^0-9\s.,，。!！?？*_\-]/.test(fullName))
      return warn(name,"请填写收件人姓名。");
    if (!/^(?:\+?86)?1[3-9]\d{9}$/.test(mobile) && !/^\+(?!86)[1-9]\d{7,14}$/.test(mobile))
      return warn(phone,"请填写 11 位手机号，境外号码请加国家或地区代码。");
    if (where.replace(/\s/g,"").length<6 || /^[\d\s]+$/.test(where))
      return warn(address,"请填写省市、区县和详细的街道门牌号。");
    deliver({name:fullName,phone:mobile,address:where});
  });
  stage(receipt ? "done" : "form");
  btn.setAttribute("data-ready","");
  if (!window.isSecureContext || !window.crypto || !crypto.subtle) {
    fields.forEach(el=>el.disabled=true);
    claim.disabled=true;
    warn(null,"请用手机自带浏览器打开原链接，才能加密提交地址。");
  }
})();
