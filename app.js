{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('pend:'+k))??d}catch{return d}},keep=(k,v)=>{try{localStorage.setItem('pend:'+k,JSON.stringify(v));return true}catch{toast('This browser is out of space, so that change is not saved. Export a copy, then free some space.');return false}};
const iso=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,day=(s,n=0)=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d+n)};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6),money=n=>'$'+(+n||0).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
const F=c=>Math.round(c*9/5+32),deg=c=>`${F(c)}°F / ${Math.round(c)}°C`,cap=s=>s?s[0].toUpperCase()+s.slice(1):'';
const ui=Object.assign({theme:'noir',layout:'rail',season:'',occ:'',show:'',color:'',brand:''},load('ui',{}),{season:'',occ:'',show:'',color:'',brand:''}); // a season or filter is not remembered, so every visit starts with the whole closet
let cat='',sub='',q='';
const saved={items:new Map(),looks:new Map(),trips:new Map(),bags:new Map(),prefs:new Map()};let loaded=false;const calm=matchMedia('(prefers-reduced-motion:reduce)');

/* ---------- storage: photos in IndexedDB, everything else in localStorage ---------- */
const keepAll=k=>{const ok=keep(k,[...saved[k].values()]);if(skey){keep('syncbase',sbase);nudge()}return ok};
let shelf=null;const urls=new Map(); // photo id -> object URL
const ask=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const photos=mode=>shelf.transaction('photos',mode).objectStore('photos');
async function openPhotos(){try{const r=indexedDB.open('penderie',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');shelf=await ask(r);
  const [ks,vs]=await Promise.all([ask(photos('readonly').getAllKeys()),ask(photos('readonly').getAll())]);ks.forEach((k,n)=>urls.set(k,URL.createObjectURL(vs[n])))}catch{shelf=null}}
async function savePhoto(id,blob){await ask(photos('readwrite').put(blob,id));if(urls.has(id))URL.revokeObjectURL(urls.get(id));urls.set(id,URL.createObjectURL(blob));return'idb:'+id}
const FIRST45='oak-funnel oak-square oak-ribbed oak-vest oak-polo oak-jersey oak-hoodie burberry-scarf armani-balm tower-gloss rhode-tanline rare-neutral judydoll-all toofaced ct-dreams nars-narsissist nars-duo-1 nars-duo-2 pt-winter pt-matte tf-leopard mascara-jp mascara-lilac mascara-judydoll caliray ooo-contour fenty-amber tcfs-01 tcfs-09 ct-powder laneige-powder nars-powder saie-spray penhaligon bvlgari tamburins jomalone dior tower-spray torriden-pads torriden-serum centella numbuzin laneige-cream ouai-hand'.split(' ');
const MINE=new Set(MY_ITEMS.map(o=>o.id));
const dead=new Set(load('dead',[]));let notice=null; // ids deleted for good, which never come back
// The same brand, name and shade twice: the copy I added goes to Removed pieces, and what only it knew moves to the one that stays.
const plain=s=>String(s||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
// The newest list, brought in once per STEP. It decides everything below except what I typed myself in size, price, shade or notes.
// Wears, favorites, my own photos and removed pieces are left as they are, and so are pieces I added.
// LATER: the few pieces changed again in 171. A browser that already had 170 gets only those.
const STEP='171',LATER=['givenchy-11','lilybyred','hamming-03','tf-leopard','tcfs-09','mufe-y225','jm-honeysuckle','tamburins','ouai-hand','diptyque-ilio','abh-brow'],TAKEN=['img','cat','sub','shape','brand','name','color','fabric','seasons','occ','warm','via','todo'];
function takeStep(m,known,had){const used=new Set(),same=(a,b)=>plain(a.name)===plain(b.name)&&plain(a.brand)===plain(b.brand);
  for(const n of MY_ITEMS){if(+had>=170&&!LATER.includes(n.id))continue;let c=m.get(n.id);
    if(!c){if(known.has(n.id)||dead.has(n.id))continue; // not in this browser yet: maybe I already added it by hand
      const l=[...m.values()].filter(x=>!MINE.has(x.id)&&!used.has(x.id)&&!x.wish&&same(x,n));c=MY_ITEMS.filter(x=>same(x,n)).length>1?l.find(x=>plain(x.shade)===plain(n.shade)):l[0];
      if(!c)continue;used.add(c.id);known.add(n.id)}
    const o={...c};for(const k of TAKEN)o[k]=n[k]??'';
    for(const k of['size','price','shade','notes']){const v=c[k],typed=v&&v!==n[k]&&!WAS[n.id]?.[k]?.includes(v)&&!(k==='notes'&&n.notes.includes(v));o[k]=typed?v:n[k]}
    if(o.size&&o.todo==='Size to add'||o.photo&&o.todo==='Photo to add')o.todo='';m.set(c.id,o)}}
// The 14 beauty pieces, brought in once (key pend:beauty14). One I already have by id, or by brand and name, is updated; one I removed stays removed.
const BEAUTY14='numbuzin-mask night-mask ilso-nose comfy-mask mario-drying paula-toner noscarna aclean acnon ordinary-lash virtue-booster kiehls-balm babi-concealer tonymoly-421'.split(' ');
function takeBeauty(m,known){for(const n of MY_ITEMS){if(!BEAUTY14.includes(n.id)||dead.has(n.id))continue;const same=x=>plain(x.name)===plain(n.name)&&plain(x.brand)===plain(n.brand),l=[...m.values()].filter(x=>same(x)&&!x.wish),c=m.get(n.id)||l.find(x=>!x.gone)||l[0];
    if(!c){if(!known.has(n.id))m.set(n.id,{...n});continue}
    known.add(n.id);if(c.gone)continue;const o={...c};for(const k of TAKEN)o[k]=n[k]??'';for(const k of['size','price','shade','notes'])o[k]=c[k]||n[k];m.set(c.id,o)}}
// The real pictures, img/<id>-real.webp, brought in once (key pend:real42). Four pieces get their new details too, the others only the picture.
// A piece with my own photo keeps it, and a removed piece stays removed.
const REAL4=['fog-sweat','ur-shorts','doffsept-bomber','tb-swim-navy'];
function takeReal(m,known){for(const n of MY_ITEMS){if(!/-real$/.test(n.img))continue;const four=REAL4.includes(n.id);let c=m.get(n.id);
    if(!c){const l=[...m.values()].filter(four?x=>!x.wish&&plain(x.name)&&plain(x.brand)===plain(n.brand)&&plain(n.name).startsWith(plain(x.name)):x=>x.img===n.id);c=l.find(x=>!x.gone)||l[0]}
    if(!c){if(n.id==='tb-swim-navy'&&!known.has(n.id)&&!dead.has(n.id))m.set(n.id,{...n});continue}
    const o={...c};if(four){known.add(n.id);if(!c.gone){for(const k of TAKEN)if(k!=='img'&&k!=='todo')o[k]=n[k]??'';for(const k of['size','price','shade','notes'])o[k]=c[k]||n[k];if(c.todo)o.todo=n.todo}}
    if(!c.photo)o.img=n.img;m.set(c.id,o)}}
// 15 pieces from my photos and every real picture, brought in once (key pend:real53). Same rules: my own photo and what I typed stay, a removed piece stays removed.
const REAL15='fog-sweat givenchy-11 fragonard ur-shorts doffsept-bomber tb-swim-navy argyle-vest nike-tee oat-halfzip stripe-cardigan olive-peacoat cream-scarf gold-hoops-small gold-hoops-big taupe-bag'.split(' ');
function takeReal15(m,known){for(const n of MY_ITEMS){const full=REAL15.includes(n.id);if(!full&&!/-real$/.test(n.img))continue;let c=m.get(n.id);
    if(!c&&full){const l=[...m.values()].filter(x=>!x.wish&&plain(x.name)===plain(n.name)&&plain(x.brand)===plain(n.brand));c=l.find(x=>!x.gone)||l[0]}
    if(!c){if(full&&!known.has(n.id)&&!dead.has(n.id)){known.add(n.id);m.set(n.id,{...n})}continue}
    const o={...c};if(full){known.add(n.id);if(!c.gone){for(const k of TAKEN)if(k!=='img')o[k]=n[k]??'';for(const k of['size','price','shade','notes'])o[k]=c[k]||n[k];if(REAL4.includes(n.id)&&!c.todo)o.todo=''}}
    if(!c.photo)o.img=n.img;m.set(c.id,o)}}
// Sharper shoe pictures, and pieces on my list that this browser lost come back, once (key pend:back1). What I put in Removed pieces stays there, except the boots I asked for.
const CLEAR=['af1','converse','bozeman'];
function takeClear(m){for(const id of CLEAR){const c=m.get(id);if(c&&!c.photo)m.set(id,{...c,img:id+'-clear'})}}
function takeBack(m){if(dead.delete('bozeman'))keep('dead',[...dead]);let n=0;const b=m.get('bozeman');if(b?.gone){const o={...b};delete o.gone;delete o.goneAt;m.set('bozeman',o);n++}
  const has=n=>[...m.values()].some(x=>plain(x.name)===plain(n.name)&&plain(x.brand)===plain(n.brand)&&plain(x.shade)===plain(n.shade));
  for(const i of MY_ITEMS)if(!m.has(i.id)&&!dead.has(i.id)&&!has(i)){m.set(i.id,{...i});n++}takeClear(m);return n}
// Moose Knuckles, every Oak + Fort piece and the Bozeman boots come back once, wherever they went (key pend:back2).
const RETURN=MY_ITEMS.filter(i=>/^(oak-|moose-jacket$|bozeman$)/.test(i.id));
// Larger pictures for four pieces, once (key pend:hd1). A piece with my own photo keeps it.
const HD=['af1','converse','joocyee-c33','mac-solstice'];
function takeHd(m){for(const n of MY_ITEMS){const c=HD.includes(n.id)&&m.get(n.id);if(!c)continue;const o={...c};if(!c.photo)o.img=n.img;if(n.id==='mac-solstice'){o.shape=n.shape;if(/^Picture is NARS/.test(c.todo||''))o.todo=n.todo}m.set(c.id,o)}}
// Two pieces I also wear as formal, once (key pend:formal1)
const FORMAL=['oak-suitvest','uniqlo-blouse'];
function takeFormal(m){for(const id of FORMAL){const c=m.get(id);if(c&&!(c.occ||[]).includes('formal'))m.set(id,{...c,occ:[...(c.occ||[]),'formal']})}}
function takeReturn(m){let n=0;for(const i of RETURN){const c=m.get(i.id);if(c&&!c.gone)continue;if([...m.values()].some(x=>!x.gone&&!x.wish&&plain(x.name)===plain(i.name)&&plain(x.brand)===plain(i.brand)&&plain(x.shade)===plain(i.shade)))continue;
    const o={...(c||i)};delete o.gone;delete o.goneAt;m.set(i.id,o);n++}
  if(RETURN.filter(i=>dead.delete(i.id)).length)keep('dead',[...dead]);return n}
function dropDoubles(m){const kept=new Map(),swap=[];
  for(const i of [...m.values()].sort((a,b)=>MINE.has(b.id)-MINE.has(a.id)||(a.added||0)-(b.added||0))){if(i.gone||!plain(i.brand)||!plain(i.name))continue;
    const key=[i.brand,i.name,i.shade,!!i.wish].map(plain).join('|'),l=kept.get(key)||[],id=l.find(x=>{const s=plain(m.get(x).size),t=plain(i.size);return!s||!t||s===t});
    if(!id||MINE.has(i.id)){kept.set(key,[...l,i.id]);continue}
    const n={...m.get(id)};for(const k of['wears','last','log','fav','notes','opened','pao','size','price','fabric','via'])if(!n[k]||n[k].length===0)if(i[k])n[k]=i[k];if(n.left==null&&i.left!=null)n.left=i.left;
    if(i.photo&&!n.photo&&!DIMS[id]){n.photo=i.photo;n.ar=i.ar}m.set(id,n);m.set(i.id,{...i,gone:true,goneAt:new Date().toISOString()});swap.push([i.id,id])}
  return swap}
function localLoad(){for(const k in saved)for(const o of load(k,[]))saved[k].set(o.id,o);
  // a piece that was waiting for a photo is finished once its picture is in img/
  let got=0;for(const[id,o]of saved.items)if(DIMS[o.img||id]&&/Photo to add/.test(o.todo||'')){got++;saved.items.set(id,{...o,todo:o.todo.replace(/(\. )?Photo to add/,'').trim()})}
  if(got)keepAll('items');
  // Every new STEP is merged once. After that only ids this browser has never seen are added, so my edits and removals stay.
  const known=new Set(load('known',load('seeded',false)?FIRST45:[]));
  const addNew=()=>{const l=MY_ITEMS.filter(o=>!known.has(o.id)&&!dead.has(o.id)&&!saved.items.has(o.id));for(const o of l)saved.items.set(o.id,{...o});return l.length};
  if(!load('beauty14',false)){takeBeauty(saved.items,known);if(!keepAll('items'))return;keep('beauty14',true)}
  if(!load('real42',false)){takeReal(saved.items,known);if(!keepAll('items'))return;keep('real42',true)}
  if(!load('real53',false)){takeReal15(saved.items,known);if(!keepAll('items'))return;keep('real53',true)}
  if(load('step','')!==STEP){if(load('list','')!==LIST_DATE)for(const id of LIST_OUT)saved.items.delete(id);takeStep(saved.items,known,load('step',''));addNew();
    const swap=+load('step','')>=148?[]:dropDoubles(saved.items);if(!keepAll('items'))return;
    if(swap.length){for(const k of['bags','looks','trips']){for(const[id,o]of saved[k]){let t=JSON.stringify(o);for(const[a,b]of swap)t=t.split(JSON.stringify(a)).join(JSON.stringify(b));const n=JSON.parse(t);if(k==='bags')n.items=n.items.filter((x,j)=>n.items.findIndex(y=>y.id===x.id)===j);saved[k].set(id,n)}keepAll(k)}
      notice=`${swap.length} ${swap.length===1?'duplicate':'duplicates'} moved to Removed pieces`}
    keep('list',LIST_DATE);keep('step',STEP)}
  else if(addNew()&&!keepAll('items'))return;
  if(!load('back1',false)){const n=takeBack(saved.items);if(!keepAll('items'))return;keep('back1',true);if(n)notice=`${n} ${n===1?'piece is':'pieces are'} back in your closet`}
  if(!load('back2',false)){const n=takeReturn(saved.items);if(!keepAll('items'))return;keep('back2',true);if(n)notice=`${n} ${n===1?'piece is':'pieces are'} back in your closet`}
  if(!load('hd1',false)){takeHd(saved.items);if(!keepAll('items'))return;keep('hd1',true)}
  if(!load('formal1',false)){takeFormal(saved.items);if(!keepAll('items'))return;keep('formal1',true)}
  const outs=load('outs',[]),out=LIST_OUT.filter(id=>!outs.includes(id));if(out.length){if(out.filter(id=>saved.items.delete(id)).length&&!keepAll('items'))return;keep('outs',LIST_OUT)}
  keep('known',[...new Set([...known,...MINE])]);keep('seeded',true)}
function put(k,o){saved[k].set(o.id,o);keepAll(k);render()}
function del(k,id){saved[k].delete(id);keepAll(k);render()}
async function connect(){localLoad();await openPhotos();loaded=true;render();syncNow();if(notice)/back in/.test(notice)?toast(notice):toast(notice,'Show',openGone,9000);
  // a photo no piece uses any more is cleared out on the next visit
  if(shelf){const used=new Set([...saved.items.values()].map(i=>i.photo));for(const id of urls.keys())if(!used.has('idb:'+id)){photos('readwrite').delete(id);URL.revokeObjectURL(urls.get(id));urls.delete(id)}}}

/* ---------- sync: one private file on my GitHub that every computer reads and writes ---------- */
// base remembers what this browser and the file last agreed on, so a change or a removal on either side is told apart from a piece the other never had.
const SYNC={api:'https://api.github.com/repos/vincyh07-dev/vinclo-data/contents/',site:'https://vincyh07-dev.github.io/vinclo/',file:'closet.json'};
let skey=load('synckey',''),sbase=load('syncbase',null),syncT=0,syncing=false,syncAgain=false,syncMsg='',syncBad=false,syncAt=0;
const nudge=(ms=2000)=>{if(!skey)return;clearTimeout(syncT);syncT=setTimeout(syncNow,ms)};
const stamp=s=>{s=JSON.stringify(s);let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}return(a>>>0).toString(36)+(b>>>0).toString(36)};
const to64=async b=>(await asData(b)).split(',')[1]||'',textOf=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const gh=(path,o={},raw)=>fetch(SYNC.api+path,{...o,cache:'no-store',headers:{Authorization:'Bearer '+skey,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json'}});
const syncFail=r=>{const e=new Error(r.status);e.said=r.status===401?'The key has expired or is not right. Make a new one and paste it here.':r.status===403||r.status===404?'This key cannot open vinclo-data. Check that the key includes that repository, with Contents set to read and write.':'GitHub did not answer. Vinclo will try again.';e.bad=[401,403,404].includes(r.status);return e};
function flat(){const m=new Map();for(const k in saved)for(const[id,o]of saved[k])m.set(k+'/'+id,o);for(const id of dead)m.set('dead/'+id,1);return m}
async function pullFile(){const r=await gh(SYNC.file);if(r.status===404)return{sha:null,rec:null};if(!r.ok)throw syncFail(r);const j=await r.json();let t;
  if(j.encoding==='base64')t=textOf(j.content);else{const f=await gh(SYNC.file,{},true);if(!f.ok)throw syncFail(f);t=await f.text()}
  const o=JSON.parse(t);return{sha:j.sha,rec:new Map(Object.entries(o.rec||{})),known:o.known||[],photos:o.photos||{}}}
// both changed the same thing: what is on this computer wins, unless the other side removed the piece
function mergeRec(mine,theirs,base,known){const out=new Map();for(const k of new Set([...theirs.keys(),...mine.keys()])){const a=mine.get(k),b=theirs.get(k),A=a===undefined?0:stamp(a),B=b===undefined?0:stamp(b),O=base?.[k]||0;let v;
    if(A===B)v=a;else if(!base)v=b!==undefined?b:k.startsWith('items/')&&known.has(k.slice(6))?undefined:a;else if(B===O)v=a;else if(A===O)v=b;else v=b===undefined||b.gone&&!a?.gone?b:a;
    if(v!==undefined)out.set(k,v)}
  for(const k of[...out.keys()])if(k.startsWith('items/')&&out.has('dead/'+k.slice(6)))out.delete(k);return out}
function takeRec(rec){const same=(a,b)=>a.size===b.size&&[...a].every(([k,v])=>b.has(k)&&stamp(v)===stamp(b.get(k)));if(same(rec,flat()))return;
  const bagWas=stamp([...saved.bags]);for(const k in saved)saved[k]=new Map([...rec].filter(([n])=>n.startsWith(k+'/')).map(([n,v])=>[n.slice(k.length+1),v]));
  dead.clear();for(const n of rec.keys())if(n.startsWith('dead/'))dead.add(n.slice(5));keep('dead',[...dead]);for(const k in saved)keep(k,[...saved[k].values()]);if(stamp([...saved.bags])!==bagWas)bagLive=null;
  const at=$$('#v-closet .grab').map(g=>g.scrollLeft);render();$$('#v-closet .grab').forEach((g,i)=>g.scrollLeft=at[i]||0)}
const midway=()=>!!(moving||drag||bagDrag||bagT||busy||picking||$('dialog[open]:not(#d-sync)'));
async function syncNow(){clearTimeout(syncT);if(!skey||!loaded)return;if(syncing){syncAgain=true;return}if(midway())return nudge(3000);
  syncing=true;const k0=skey;syncSay('Syncing');
  try{for(let n=0;;n++){const f=await pullFile();if(skey!==k0)return;if(midway())return nudge(3000);
      const rec=f.rec?mergeRec(flat(),f.rec,sbase,new Set(f.known)):flat(),photo={...f.photos};takeRec(rec);
      // photos I added travel as files of their own
      for(const o of rec.values()){const id=typeof o?.photo==='string'&&o.photo.startsWith('idb:')&&o.photo.slice(4);if(!id||!shelf)continue;
        if(!urls.has(id)&&photo[id]){const r=await gh('photos/'+id,{},true);if(r.ok){await savePhoto(id,new Blob([await r.arrayBuffer()],{type:photo[id]}));sceneKey='';if(!midway())render()}}
        else if(urls.has(id)&&!photo[id]){const b=await ask(photos('readonly').get(id)),r=await gh('photos/'+id,{method:'PUT',body:JSON.stringify({message:'Add a photo',content:await to64(b)})});if(!r.ok&&r.status!==422)throw syncFail(r);photo[id]=b.type||'image/webp'}}
      const body={app:'Vinclo',version:1,known:[...new Set([...(f.known||[]),...load('known',[])])].sort(),photos:photo,rec:Object.fromEntries([...rec].sort((a,b)=>a[0]<b[0]?-1:1))};
      const was=f.rec&&{app:'Vinclo',version:1,known:f.known,photos:f.photos,rec:Object.fromEntries([...f.rec].sort((a,b)=>a[0]<b[0]?-1:1))};
      if(!was||stamp(was)!==stamp(body)){const r=await gh(SYNC.file,{method:'PUT',body:JSON.stringify({message:'Update closet',content:await to64(new Blob([JSON.stringify(body)])),...(f.sha?{sha:f.sha}:{})})});
        if((r.status===409||r.status===422)&&n<5){await new Promise(r=>setTimeout(r,300+Math.random()*900));continue}if(!r.ok)throw syncFail(r)}
      if(skey!==k0)return;sbase=Object.fromEntries([...rec].map(([k,v])=>[k,stamp(v)]));keep('syncbase',sbase);syncAt=Date.now();syncBad=false;syncSay('');break}
  }catch(e){if(skey===k0){syncBad=!!e.bad;syncSay(e.said||(navigator.onLine?'GitHub did not answer. Vinclo will try again.':'You are offline. Changes will sync when you are back.'))}}
  finally{syncing=false;if(syncAgain){syncAgain=false;nudge(500)}}}
function syncSay(m){syncMsg=m;footSync();if($('#d-sync').open)drawSync()}
const syncLine=()=>!skey?'Saved in this browser only.':syncMsg&&syncMsg!=='Syncing'?'Not synced: '+syncMsg:syncAt?'Synced with your other computers.':'Syncing.';
function footSync(){const e=$('#foot');if(e.dataset.n)e.textContent=e.dataset.n+' '+syncLine();$('#x-sync').textContent=!skey?'Sync':syncBad?'Fix sync':'Sync is on'}
function drawSync(){const made='https://github.com/settings/personal-access-tokens/new?name=Vinclo&description=Keeps+my+closet+the+same+on+every+computer&target_name=vincyh07-dev&expires_in=366&contents=write',on=skey&&!syncBad,typed=$('#s-key')?.value||'';
  $('#syncbody').innerHTML=on?`<p role="status">${esc(syncLine())}</p><p>Open this link once on another computer or phone to connect it. Keep the link to yourself, because it can change your closet.</p><div class="btns"><button class="pill solid" id="s-copy">Copy my private link</button><button class="pill" id="s-now">Sync now</button><button class="pill" id="s-off">Turn off here</button></div>`
  :`${skey?`<p role="status">${esc(syncMsg)}</p>`:'<p>Keep your closet the same on every computer. Start on the one that has it the way you want.</p>'}<ol><li><a href="${made}" target="_blank" rel="noopener">Make a key on GitHub</a>. Under Repository access, choose Only select repositories, then vinclo-data. Then press Generate token and copy it.</li><li>Paste the key here.</li></ol><form id="s-form"><label class="f">Key<input id="s-key" type="password" autocomplete="off" required></label><button class="pill solid">Connect</button></form>`;if($('#s-key'))$('#s-key').value=typed}
$('#x-sync').onclick=()=>{drawSync();$('#d-sync').showModal()};
function connectKey(k){skey=k.trim();sbase=null;syncBad=false;syncAt=0;syncMsg='';keep('synckey',skey);keep('syncbase',null);return syncNow()}
$('#syncbody').onsubmit=e=>{e.preventDefault();const k=$('#s-key').value.trim();if(!k)return;$('#s-key').value='';if(skey){skey=k;keep('synckey',k);syncBad=false;syncNow()}else connectKey(k)};
$('#syncbody').onclick=async e=>{const id=e.target.id;if(id==='s-now')syncNow();if(id==='s-off'){skey='';sbase=null;syncMsg='';keep('synckey','');keep('syncbase',null);footSync();drawSync()}
  if(id==='s-copy')try{await navigator.clipboard.writeText(SYNC.site+'#sync='+encodeURIComponent(skey));e.target.textContent='Copied'}catch{e.target.textContent='Could not copy'}};
// my private link connects this browser once, and the key leaves the address bar straight away
function linkKey(){const m=location.hash.match(/^#sync=(.+)$/);if(!m)return;history.replaceState(null,'',location.pathname+location.search);let k='';try{k=decodeURIComponent(m[1])}catch{}if(!k||k===skey)return;if(skey&&!confirm('Sync is already on here. Use the key from this link instead?'))return;skey=k;sbase=null;keep('synckey',k);keep('syncbase',null)}
document.addEventListener('visibilitychange',()=>{if(skey&&!syncBad)syncNow()});addEventListener('focus',()=>{if(skey&&!syncBad&&Date.now()-syncAt>5000)syncNow()});addEventListener('online',()=>nudge(200));setInterval(()=>{if(!document.hidden&&skey&&!syncBad)syncNow()},30000);

/* ---------- export and import ---------- */
const asData=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
async function backup(){const o={app:'Vinclo',version:1,saved:new Date().toISOString()};for(const k in saved)o[k]=[...saved[k].values()];o.dead=[...dead];o.list=LIST_DATE;o.outs=LIST_OUT;o.step=STEP;o.beauty14=o.real42=o.back1=o.back2=o.hd1=o.real53=o.formal1=true;o.photos={};
  if(shelf)for(const i of o.items)if(i.photo?.startsWith('idb:')){const id=i.photo.slice(4),b=await ask(photos('readonly').get(id));if(b)o.photos[id]=await asData(b)}return o}
$('#x-out').onclick=async()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(await backup(),null,1)],{type:'application/json'}));a.download=`vinclo-${iso()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast('Exported everything, photos included')};
$('#x-in').onclick=()=>$('#x-file').click();
$('#x-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let o;try{o=JSON.parse(await f.text());if(!Array.isArray(o.items)||o.items.some(i=>typeof i?.id!=='string'||!CATS[i.cat]))throw 0}catch{return toast('That file is not a Vinclo export, so nothing changed.')}
  const before=Object.fromEntries(Object.keys(saved).map(k=>[k,new Map(saved[k])])),dead0=[...dead];
  try{for(const[id,d]of Object.entries(o.photos||{}))if(/^data:image\//.test(d)&&shelf)await savePhoto(id,await(await fetch(d)).blob())}catch{return toast('The photos in that file could not be read, so nothing changed.')}
  const fill=(m,gone)=>{dead.clear();gone.forEach(id=>dead.add(id));keep('dead',gone);for(const id of gone)m.items.delete(id);for(const k in saved){saved[k]=m[k];keepAll(k)}bagLive=null;sceneKey='';render()};
  const file=Object.fromEntries(Object.keys(saved).map(k=>[k,new Map((Array.isArray(o[k])?o[k]:[]).filter(x=>typeof x?.id==='string').map(x=>[x.id,x]))]));for(const id of LIST_OUT)if(!o.outs?.includes(id))file.items.delete(id);if(o.step!==STEP)takeStep(file.items,MINE,o.step);if(!o.beauty14)takeBeauty(file.items,new Set([...before.items.keys(),...dead0]));if(!o.real42)takeReal(file.items,new Set([...before.items.keys(),...dead0]));if(!o.real53)takeReal15(file.items,new Set([...before.items.keys(),...dead0]));if(!o.back1)takeClear(file.items);if(!o.hd1)takeHd(file.items);if(!o.formal1)takeFormal(file.items); // an older export gets today's list too
  fill(Object.fromEntries(Object.keys(saved).map(k=>[k,new Map([...before[k],...file[k]])])),[...new Set([...dead0,...(Array.isArray(o.dead)?o.dead:[]).filter(x=>typeof x==='string')])]);
  const n=[...file.items.keys()].filter(id=>saved.items.has(id)).length;toast(`Imported ${n} ${n===1?'piece':'pieces'}`,'Undo',()=>fill(before,dead0),9000)};
// removed pieces stay in saved.items with gone set, and nothing outside the Removed list sees them
const all=()=>[...saved.items.values()].filter(i=>!i.gone);
const byId=id=>{const i=saved.items.get(id);return i&&!i.gone?i:undefined},own=()=>all().filter(i=>!i.wish);
// a picture that will not load is replaced by the neutral placeholder, never left broken
addEventListener('error',e=>{const t=e.target;if(t?.tagName!=='IMG'||t.dataset.blank)return;t.dataset.blank=1;const h=t.closest('[data-id],[data-open],[data-p],[data-gone]'),i=h&&saved.items.get(h.dataset.id||h.dataset.open||h.dataset.p||h.dataset.gone);t.src=placeholder(i?.sub||'').src},true);
const src=i=>!i.photo?art(i).src:i.photo.startsWith('idb:')?urls.get(i.photo.slice(4))||placeholder(i.sub).src:/^(data:image\/|blob:)/.test(i.photo)?i.photo:placeholder(i.sub).src;
const isHang=i=>i.cat==='clothing',beauty=i=>BEAUTY.includes(i.cat);
const dims=i=>i.photo?{w:(i.ar||.55)*(isHang(i)?340:170),h:isHang(i)?340:170,hang:isHang(i),bare:true}:art(i);
const expiry=i=>i.opened&&i.pao?(()=>{const d=day(i.opened);d.setMonth(d.getMonth()+ +i.pao);return d})():null,soon=i=>{const e=expiry(i);return beauty(i)&&((e&&e-new Date()<30*864e5)||(i.left!=null&&i.left<=20))};

let tt;function toast(m,label,fn,ms=5000){const t=$('#toast');t.textContent=m;if(label){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{t.hidden=true;fn()};t.append(b)}t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,ms)}
function setUI(o){Object.assign(ui,o);keep('ui',ui);render()}

/* ---------- colour ---------- */
const hsl=h=>{const n=parseInt(okHex(h).slice(1),16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255,M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2;let H=0;if(d)H=M===r?(g-b)/d%6:M===g?(b-r)/d+2:(r-g)/d+4;return[(H*60+360)%360,d?d/(1-Math.abs(2*l-1)):0,l]};
const neutral=c=>{const[h,s,l]=hsl(c);return s<.22||l>.86||l<.16||(h>18&&h<48&&s<.55)};
const colorSort=(a,b)=>{const x=hsl(a.color),y=hsl(b.color),nx=neutral(a.color),ny=neutral(b.color);return nx-ny||(nx?y[2]-x[2]:x[0]-y[0])};
const goes=(a,b)=>{if(neutral(a)||neutral(b))return 1;const d=Math.abs(hsl(a)[0]-hsl(b)[0]),h=Math.min(d,360-d);return h<32?1.1:h>145?.7:h>95?.1:-.7};

/* ---------- closet ---------- */
const FAM={Black:'#141315',Grey:'#77777a',Ivory:'#ece6da',Camel:'#b08a5e',Brown:'#4a2c20',Red:'#7a1622',Rose:'#c98577',Green:'#3f4a34',Blue:'#2c4166',Violet:'#5b4467'};
const family=c=>{const[h,s,l]=hsl(c);if(l<.13)return'Black';if(l>.8)return'Ivory';if(s<.1)return l<.17?'Black':'Grey';if(h>=345||h<14)return l>.5?'Rose':l<.2&&s<.45&&h<30&&h>10?'Brown':'Red';if(h<62)return l<.33?'Brown':l>.72&&s<.5?'Ivory':'Camel';if(h<170)return'Green';if(h<262)return'Blue';return'Violet'};
const SHOW={fav:['Favorites',i=>i.fav],unworn:['Rarely worn',i=>!beauty(i)&&(i.wears||0)<=2],soon:['Use up soon',i=>soon(i)],wish:['Wishlist',i=>i.wish],todo:['To finish',i=>!!i.todo]};
function match(o={}){const f={cat,sub,season:ui.season,occ:ui.occ,show:ui.show,color:ui.color,brand:ui.brand,q,...o};
  let l=all().filter(i=>(f.show==='wish'?i.wish:!i.wish)&&(!f.cat||i.cat===f.cat)&&(!f.sub||i.sub===f.sub)&&(!f.season||(i.seasons||[]).includes(f.season))&&(!f.occ||(i.occ||[]).includes(f.occ))&&(!f.color||family(i.color)===f.color)&&(!f.brand||i.brand===f.brand)&&(!SHOW[f.show]||SHOW[f.show][1](i)));
  if(f.q){const w=f.q.toLowerCase().split(/\s+/);l=l.filter(i=>{const t=[i.name,i.brand,i.via,i.shade,i.size,i.notes,i.fabric,i.todo,CATS[i.cat]?.n,CATS[i.cat]?.subs[i.sub]].join(' ').toLowerCase();return w.every(x=>t.includes(x))})}
  return l.sort(byRail)}
const byAdded=(a,b)=>(b.added>1e9)-(a.added>1e9)||(a.added||0)-(b.added||0);
// the order I dragged pieces into. A piece added since then goes first if I added it myself, otherwise last.
let orderOf=null,orderMap;const place=i=>{const l=railOrder();if(l!==orderOf){orderOf=l;orderMap=new Map(l.map((id,n)=>[id,n]))}return orderMap.get(i.id)??(i.added>1e9?-1:1e9)};
const byRail=(a,b)=>place(a)-place(b)||byAdded(a,b);
const meta=i=>i.todo?i.todo:i.wish?`Wishlist${i.price?', '+money(i.price):''}`:beauty(i)?(i.left!=null?i.left+'% left':i.wears?`Used ${i.wears} ${i.wears==1?'time':'times'}`:i.shade||'Not logged yet'):i.wears?`Worn ${i.wears} ${i.wears==1?'time':'times'}`:'Not worn yet';
const piece=(i,st='')=>{const a=dims(i);return`<button class="it ${a.hang?'':'shelfy'} ${a.bare&&a.hang?'hung':''}" data-id="${esc(i.id)}" style="--w:${a.w.toFixed(0)};--h:${a.h.toFixed(0)};${st}" aria-label="${esc(i.name)}"><img src="${esc(src(i))}" alt="" draggable="false"></button>`};
const capt='<div class="cap"><span class="cn"></span></div>';
// --m is the tallest piece on this shelf, so everything keeps its relative size and still fills the height
const tall=(l,min)=>Math.max(min,...l.map(i=>{const a=dims(i);return a.h+(a.hang&&a.bare?26:0)})).toFixed(0);
// every shelf on Everything is split by type, each with its name above. A piece is dragged within its own type.
// Clothes follow the order of CATS. The others follow the order I dragged them into, so sorted pieces stay where they are.
function byType(l,hang){const c=l[0]?.cat,all0=hang?null:[...l].sort(byAdded),mine=all0?.some((i,n)=>i!==l[n]),g=Object.entries(CATS[c]?.subs||{}).map(([s,n])=>({n,x:l.filter(i=>i.sub===s)})).filter(r=>r.x.length);
  if(mine){const mid=r=>l.indexOf(r.x[r.x.length>>1]);g.sort((a,b)=>mid(a)-mid(b));
    const first=r=>['treat','tone'].indexOf(r.x[0].sub);g.sort((a,b)=>(first(b)>=0)-(first(a)>=0)||(first(a)>=0?first(a)-first(b):0))} // serums, then toners, always come first
  let was=null;return g.map(r=>{const m=was?`margin-left:max(${hang?44:10}px,${Math.round(was.n.length*7.4+20-was.x.length*(hang?26:24)-(hang?0:24))}px - ${was.x.reduce((a,i)=>a+dims(i).w,0).toFixed(0)}*var(--u))`:'';was=r;return`<span class="rl" style="${m}"><b>${r.n}</b></span>${r.x.map(i=>piece(i)).join('')}`}).join('')}
const stage=(l,hang,cap=1)=>`<div class="stage wall"><div class="grab">${hang?`<div class="rail ${l.length<4?'few':''}" style="--m:${tall(l,235)}"><div class="rod"></div>${cat?l.map(i=>piece(i)).join(''):byType(l,1)}</div>`:`<div class="ledge ${cat?'':'named'}" style="--m:${tall(l,150)}">${cat?l.map(i=>piece(i)).join(''):byType(l)}</div>`}</div>${cap?capt:''}</div>`;
const grid=l=>`<div class="idx">${l.map(i=>`<button class="it ${isHang(i)?'':'shelfy'}" data-id="${esc(i.id)}"><span class="pic wall"><img src="${esc(src(i))}" alt="" loading="lazy"></span><b>${esc(i.name)}</b><small>${esc([i.brand,i.via].filter(Boolean).join(', '))}</small></button>`).join('')}</div>`;
// one row per type, so a whole section is visible without opening anything
const rows=(l,f)=>Object.entries(CATS[cat].subs).map(([s,n])=>{const x=l.filter(i=>i.sub===s);return x.length?`<div class="srow" id="row-${s}"><div class="sl"><h2>${n}</h2><small>${x.length}</small></div><div class="sc">${f(x)}</div></div>`:''}).join('');
const L={
 rail(l){return cat?rows(l,x=>stage(x,cat==='clothing')):''},
 index:l=>cat?rows(l,grid):`<div class="pad">${grid(l)}</div>`,
 flatlay(l){l=[...l].sort(byAdded);const pos=layPos(),n=l.length,W=$('main').clientWidth,cols=Math.max(3,Math.min(10,Math.round(Math.sqrt(n*W/560)))),rows=Math.ceil(n/cols),H=Math.max(560,rows*(W<700?150:215)),z=Math.min(.95,W/cols/215);
  return`<div class="lay wall" style="height:${H}px">${l.map((i,j)=>{const r=(j*7919%97)/97,p=pos[i.id]||[((j%cols)+.12+r*.3)/cols*95,(Math.floor(j/cols)+.03+(1-r)*.12)/rows*92,(r-.5)*18];return piece(i,`left:${+p[0]}%;top:${+p[1]}%;rotate:${+p[2]}deg;z-index:${j};--z:${dims(i).hang?z*.62:z*.95}`)}).join('')}</div><p class="note pad">Drag pieces to arrange them. Tap one to open it. With the keyboard, use the arrow keys. <button class="link" id="tidy">Tidy up</button></p>`}};
const layPos=()=>saved.prefs.get('flatlay')?.pos||load('pos2',{}),saveLay=pos=>{layQuiet=true;put('prefs',{id:'flatlay',pos})};let layQuiet=false;
const press=(v,c)=>`aria-pressed="${v===c}"`;let sceneKey='';
const filtersOn=()=>[ui.occ&&OCC[ui.occ],ui.color,ui.brand,ui.show&&SHOW[ui.show]?.[0],q&&`“${q}”`].filter(Boolean);
function tabs(){$('#tabs').hidden=page!=='closet';if(page!=='closet')return;
  $('#cats').innerHTML=[['','Everything'],...Object.entries(CATS).filter(([k])=>k===cat||all().some(i=>i.cat===k)).map(([k,v])=>[k,v.n])].map(([k,n])=>`<button data-go="${k}" ${press(k,cat)}>${n}</button>`).join('');
  const s=cat&&ui.layout!=='flatlay'?Object.entries(CATS[cat].subs).map(([k,n])=>[k,n,match({cat,sub:k}).length]).filter(r=>r[2]):[];$('#jump').classList.toggle('none',!s.length);$('#jump').innerHTML=s.map(([k,n,x])=>`<button data-jump="${k}">${n}</button>`).join('');spy();document.documentElement.style.setProperty('--top',topH()+'px')}
const topH=()=>(getComputedStyle($('header')).position==='sticky'?$('header').offsetHeight:0)+$('#tabs').offsetHeight;
function jump(s,smooth=true){const r=$('#row-'+s);if(r)scrollTo({top:r.getBoundingClientRect().top+scrollY-topH()-10,behavior:smooth&&!calm.matches?'smooth':'auto'})}
function spy(){const b=$$('#jump button');if(!b.length)return;const y=topH()+140;let on=b[0];for(const x of b){const r=$('#row-'+x.dataset.jump);if(r&&r.getBoundingClientRect().top<y)on=x}if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)on=b.at(-1);b.forEach(x=>x.setAttribute('aria-pressed',x===on))}
const opening=()=>'<div class="empty wall"><b>Opening your closet</b></div>';
function closet(){
  if(!loaded){$('#title').textContent=cat?CATS[cat].n:'Closet';$('#scene').innerHTML=opening();$('#panels').innerHTML=$('#next').innerHTML='';sceneKey='';return}
  const l=match({sub:''}),on=filtersOn();
  $('#title').textContent=`${cat?CATS[cat].n:'Closet'}, ${l.length} ${l.length===1?'piece':'pieces'}`;
  $('#seasons').innerHTML=[['','All year'],...SEASONS.map(s=>[s,cap(s)])].map(([k,n])=>`<button data-season="${k}" ${press(k,ui.season)}>${n}</button>`).join('');
  $('#views').innerHTML=Object.entries(LAYOUTS).map(([k,n])=>`<button data-layout="${k}" ${press(k,ui.layout)}>${n}</button>`).join('');$('#openf').textContent=on.length?'Filter: '+on.join(', '):'Filter';$('#openf').setAttribute('aria-pressed',!!on.length);
  $('#v-closet').dataset.l=l.length?ui.layout:'rail';
  const ks=Object.keys(CATS).filter(k=>match({cat:k,sub:''}).length),cs0=Object.keys(CATS),nx=cat&&[...cs0.slice(cs0.indexOf(cat)+1),...cs0].find(k=>ks.includes(k));$('#next').innerHTML=nx&&nx!==cat?`<button data-go="${nx}"><span>Next</span><b>${CATS[nx].n}</b></button>`:'';
  $('#foot').dataset.n=`${l.length} ${l.length===1?'piece':'pieces'}.`;footSync();
  $('#pickb').hidden=!l.length&&!picking;
  const cut=ui.show==='wish'?0:match({sub:'',season:'',occ:'',show:'',color:'',brand:'',q:''}).length-l.length,why=[ui.season&&cap(ui.season),...on].filter(Boolean);
  $('#hid').hidden=!cut||!l.length;$('#hid').innerHTML=cut&&l.length?`${cut} ${cut===1?'piece is':'pieces are'} hidden by ${esc(why.join(', '))}. <button class="link" id="showall">Show all</button>`:'';
  const key=JSON.stringify([ui.layout,cat,l,ui.layout==='flatlay'?layPos():0]);if(layQuiet){layQuiet=false;sceneKey=key}if(key===sceneKey)return;sceneKey=key;
  const none=cat&&!all().some(i=>i.cat===cat);$('#scene').innerHTML=l.length?L[ui.layout](l):none?`<div class="empty wall"><b>No ${CATS[cat].n.toLowerCase()} yet</b>Add your first from a photo.<br><button class="pill" id="add2">Add ${CATS[cat].n.toLowerCase()}</button></div>`:`<div class="empty wall"><b>${all().length?'Nothing matches':'Your rail is empty'}</b>${all().length?'Try another season or clear the filter.':'Add your first piece from a photo.'}<br><button class="pill" id="${all().length?'clr':'add2'}">${all().length?'Clear all filters':'Add piece'}</button></div>`;
  const showPan=!cat&&ui.layout==='rail';
  $('#panels').innerHTML=showPan?Object.keys(CATS).map(c=>{const x=l.filter(i=>i.cat===c);if(!x.length)return'';    return`<div class="pan"><div class="phead pad"><h2>${CATS[c].n}</h2><small>${x.length}</small><button data-go="${c}" aria-label="See all ${CATS[c].n.toLowerCase()}">See all</button></div>${stage(x,c==='clothing')}</div>`}).join(''):'';
  $$('#v-closet .grab').forEach(slide);
  $$('#v-closet .stage').forEach(s=>{const p=s.querySelectorAll('.it');activate(p[Math.min(p.length-1,s.querySelector('.rail')?2:0)])});stack();if(sub){const s=sub;requestAnimationFrame(()=>jump(s,false))}}
function activate(e){if(!e)return;const s=e.closest('.stage,.lay,.idx');s?.querySelectorAll('.it.on').forEach(x=>x!==e&&x.classList.remove('on'));e.classList.add('on');const n=s?.querySelector('.cn'),i=n&&byId(e.dataset.id);if(i){n.innerHTML=`<b>${esc(i.name)}</b><br>${esc([i.brand,i.via,i.shade].filter(Boolean).join(', '))}`;}}
// press a piece and move it along its rail. Two fingers, the wheel or dragging the wall still slide the row. On a phone, hold the piece first.
let moving=null,holdT=0;
const railOrder=()=>saved.prefs.get('order')?.list||[];
function keepOrder(el){const list=[...saved.items.values()].sort(byRail).map(i=>i.id),id=el.dataset.id,p=el.previousElementSibling,n=el.nextElementSibling;list.splice(list.indexOf(id),1);
  list.splice(p?.matches('.it')?list.indexOf(p.dataset.id)+1:n?.matches('.it')?list.indexOf(n.dataset.id):0,0,id);layQuiet=true;put('prefs',{id:'order',list})}
// the neighbor steps over, because a phone lets go of a held piece that is moved in the page itself
function shift(el,n,after){const was=n.getBoundingClientRect().left;after?el.before(n):el.after(n);const d=was-n.getBoundingClientRect().left;if(d&&!calm.matches)n.animate([{transform:`translateX(${d}px)`},{transform:'none'}],{duration:180,easing:'ease-out'})}
function lift(){const m=moving;m.on=true;m.el.classList.add('moving');m.g.classList.add('sorting');activate(m.el);navigator.vibrate?.(10);m.raf=requestAnimationFrame(edge)}
function follow(){const m=moving,{el,g}=m,b=g.getBoundingClientRect(),home=()=>el.offsetLeft-g.scrollLeft+b.left,mid=e=>e.offsetLeft+e.offsetWidth/2-g.scrollLeft+b.left,c=m.x-m.dx+el.offsetWidth/2;
  for(let k=0;k<200;k++){const p=el.previousElementSibling,n=el.nextElementSibling;if(p?.matches('.it')&&c<mid(p))shift(el,p,false);else if(n?.matches('.it')&&c>mid(n))shift(el,n,true);else break}
  el.style.transform=`translate(${m.x-m.dx-home()}px,${Math.max(-16,Math.min(16,m.y-m.y0))}px)`}
function edge(){const m=moving;if(!m?.on)return;const b=m.g.getBoundingClientRect(),w=Math.min(90,b.width/5),v=m.x<b.left+w?(m.x-b.left-w)/w:m.x>b.right-w?(m.x-b.right+w)/w:0;if(v){m.g.scrollLeft+=Math.max(-1,Math.min(1,v))*14;follow()}m.raf=requestAnimationFrame(edge)}
function settle(ok){clearTimeout(holdT);const m=moving;moving=null;if(!m?.on)return;cancelAnimationFrame(m.raf);const{el,g}=m;el.style.transform='';el.classList.remove('moving');g.classList.remove('sorting');justDragged=true;setTimeout(()=>justDragged=false,80);
  if(!ok)m.next?.isConnected?m.next.before(el):m.prev?.isConnected&&m.prev.after(el);else if(m.next!==el.nextElementSibling)keepOrder(el)}
// drag the wall to slide, with the scene gliding on after release
let justDragged=false;
function slide(g){let d=null,v=0,raf;g.addEventListener('pointerdown',e=>{if(e.button)return;const it=!picking&&e.target.closest('.it');if(it&&!moving){const m=moving={el:it,g,id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,dx:e.clientX-it.getBoundingClientRect().left,next:it.nextElementSibling,prev:it.previousElementSibling,touch:e.pointerType!=='mouse'};cancelAnimationFrame(raf);clearTimeout(holdT);if(m.touch)holdT=setTimeout(()=>{if(moving===m)lift()},380);return}if(e.pointerType!=='mouse')return;cancelAnimationFrame(raf);d={x:e.clientX,s:g.scrollLeft,m:false,lx:e.clientX,t:e.timeStamp};v=0});
  const mv=e=>{if(!d)return;const dx=e.clientX-d.x;if(!d.m&&Math.abs(dx)<6)return;if(!d.m){d.m=true;g.classList.add('dragging')}g.scrollLeft=d.s-dx;const dt=Math.max(1,e.timeStamp-d.t);v=.7*v+.3*((d.lx-e.clientX)/dt*16);d.lx=e.clientX;d.t=e.timeStamp};
  const up=()=>{if(!d)return;const m=d.m;d=null;if(!m)return;justDragged=true;setTimeout(()=>justDragged=false,80);const go=()=>{v*=calm.matches?0:.95;g.scrollLeft+=v;if(Math.abs(v)>.4)raf=requestAnimationFrame(go);else g.classList.remove('dragging')};go()};
  g._m=mv;g._u=up;
  // a mouse wheel slides the row, then lets the page scroll once the row reaches its end. Trackpads already slide sideways.
  g.addEventListener('wheel',e=>{if(e.deltaX||e.ctrlKey||Math.abs(e.deltaY)<(e.deltaMode?1:100))return;const max=g.scrollWidth-g.clientWidth,x=g.scrollLeft;if(e.deltaY>0?x>=max-1:x<=1)return;e.preventDefault();g.scrollBy({left:e.deltaY*(e.deltaMode?40:1.6),behavior:calm.matches?'auto':'smooth'})},{passive:false})}
addEventListener('pointermove',e=>{const m=moving;if(!m)return $$('.grab').forEach(g=>g._m?.(e));if(e.pointerId!==m.id)return;m.x=e.clientX;m.y=e.clientY;const far=Math.hypot(m.x-m.x0,m.y-m.y0);if(!m.on){if(m.touch){if(far>8)settle();return}if(far<6)return;lift()}follow()});
addEventListener('pointerup',e=>{if(!moving||e.pointerId===moving.id)settle(true);$$('.grab').forEach(g=>g._u?.())});addEventListener('pointercancel',()=>{settle(false);$$('.grab').forEach(g=>g._u?.())});
addEventListener('keydown',e=>{if(e.key==='Escape'&&moving?.on)settle(false)});
addEventListener('touchmove',e=>{if(moving?.on)e.preventDefault()},{passive:false});addEventListener('contextmenu',e=>{if(moving?.touch&&e.target.closest?.('.it'))e.preventDefault()});
document.addEventListener('scroll',e=>{if(moving?.on&&e.target===moving.g)follow()},true);
// panels slide over one another: the one underneath eases back as the next arrives
let ticking=false;function stack(){const p=$$('.pan');p.forEach((e,i)=>{const n=p[i+1];if(!n)return;const h=e.offsetHeight,r=n.getBoundingClientRect().top-e.getBoundingClientRect().top;e.style.setProperty('--p',Math.max(0,Math.min(1,1-r/h)).toFixed(3))})}
addEventListener('scroll',()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{ticking=false;stack();spy()})},{passive:true});

const sc=$('#v-closet');let ptr='mouse',drag=null;
sc.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')activate(e.target.closest('.it'))});
sc.addEventListener('focusin',e=>{if(e.target.matches('.it:focus-visible'))activate(e.target)});
sc.addEventListener('pointerdown',e=>{ptr=e.pointerType;const t=e.target.closest('.lay .it');if(!t||picking)return;const b=t.parentElement.getBoundingClientRect();drag={t,b,x:e.clientX,y:e.clientY,l:parseFloat(t.style.left),p:parseFloat(t.style.top),m:false};t.setPointerCapture(e.pointerId);activate(t)});
sc.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.m&&Math.hypot(dx,dy)<5)return;drag.m=true;drag.t.style.left=Math.max(-4,Math.min(94,drag.l+dx/drag.b.width*100))+'%';drag.t.style.top=Math.max(-3,Math.min(94,drag.p+dy/drag.b.height*100))+'%'});
const drop=()=>{if(!drag)return;const{t,m}=drag;drag=null;if(m){justDragged=true;setTimeout(()=>justDragged=false,60);keepLay(t)}};
const keepLay=t=>saveLay({...layPos(),[t.dataset.id]:[parseFloat(t.style.left),parseFloat(t.style.top),parseFloat(t.style.rotate)||0].map(v=>+v.toFixed(2))});
sc.addEventListener('pointerup',drop);sc.addEventListener('pointercancel',drop);
const clearAll=()=>{q=$('#f-q').value='';setUI({season:'',occ:'',show:'',color:'',brand:''})};
sc.addEventListener('click',e=>{const t=e.target.closest('.it');if(t){if(justDragged)return;if(picking){const id=t.dataset.id;picking.delete(id)||picking.add(id);activate(t);return paintPick()}
   if(ptr!=='mouse'&&e.detail&&t.closest('.rail,.ledge')&&!t.classList.contains('on'))return activate(t);
   return openItem(t.dataset.id)}
  if(e.target.id==='tidy'){const old=layPos();put('prefs',{id:'flatlay',pos:{}});toast('Tidied up','Undo',()=>put('prefs',{id:'flatlay',pos:old}))}if(e.target.id==='clr'||e.target.id==='showall')clearAll();if(e.target.id==='add2')openEdit()});
sc.addEventListener('keydown',e=>{const y=e.target.closest('.lay .it'),mv={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(y&&mv&&!picking){e.preventDefault();y.style.left=Math.max(-4,Math.min(94,parseFloat(y.style.left)+mv[0]))+'%';y.style.top=Math.max(-3,Math.min(94,parseFloat(y.style.top)+mv[1]))+'%';clearTimeout(keepLay.t);keepLay.t=setTimeout(()=>keepLay(y),500);return}const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;const t=e.target.closest('.it'),step=x=>d>0?x?.nextElementSibling:x?.previousElementSibling;let n=step(t);if(n?.matches('.rl')){if(e.shiftKey)return;n=step(n)}if(n?.matches('.it')){e.preventDefault();if(e.shiftKey&&t.closest('.rail,.ledge')&&!picking){shift(t,n,d>0);keepOrder(t);t.focus({preventScroll:true});t.scrollIntoView({inline:'center',block:'nearest'});return}n.focus({preventScroll:true});n.scrollIntoView({inline:'center',block:'nearest',behavior:calm.matches?'auto':'smooth'});activate(n)}});

/* ---------- removing pieces ---------- */
// Remove hides a piece everywhere and keeps its data under Removed pieces, until it is deleted for good there.
let picking=null;
const goneList=()=>[...saved.items.values()].filter(i=>i.gone).sort((a,b)=>String(b.goneAt||'').localeCompare(a.goneAt||''));
function setGone(ids,on){for(const id of ids){const c=saved.items.get(id);if(!c)continue;const n={...c};if(on){n.gone=true;n.goneAt=new Date().toISOString()}else{delete n.gone;delete n.goneAt}saved.items.set(id,n)}keepAll('items');render()}
function removeThem(ids,keys){const l=ids.map(byId).filter(Boolean);if(!l.length)return;setGone(ids,true);toast(l.length>1?l.length+' pieces removed':l[0].name+' removed','Undo',()=>{setGone(ids,false);if(keys)$('#pickb').focus()},8000);if(keys)$('#toast button').focus()}
function setPicking(on){picking=on?new Set():null;closetTools()}
function closetTools(){if(page!=='closet')picking=null;const g=loaded?goneList().length:0;$('#gone').hidden=!g;$('#goneb').textContent='Removed pieces, '+g;paintPick()}
function paintPick(){const on=!!picking,n=on?picking.size:0;document.body.classList.toggle('picking',on);$('#pickb').textContent=on?'Cancel':'Select';$('#pickbar').hidden=!on;$('#pickrm').disabled=!n;$('#pickn').textContent=n+' selected';
  $$('#v-closet .it').forEach(e=>{const y=on&&picking.has(e.dataset.id);e.classList.toggle('sel',y);on?e.setAttribute('aria-pressed',y):e.removeAttribute('aria-pressed')})}
$('#pickb').onclick=()=>setPicking(!picking);
$('#pickrm').onclick=e=>{const ids=[...picking];setPicking(false);removeThem(ids,!e.detail)};
addEventListener('keydown',e=>{if(e.key==='Escape'&&picking&&!$('dialog[open]')){setPicking(false);$('#pickb').focus()}});
const goneDay=i=>i.goneAt?'Removed '+new Date(i.goneAt).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'Removed';
function drawGone(msg='They no longer show in your closet, outfits, trips or stats.'){const l=goneList();$('#gonemsg').textContent=msg;$('#gonebody').innerHTML=l.map(i=>`<div class="gr" data-gone="${esc(i.id)}"><span class="wall"><img src="${esc(src(i))}" alt=""></span><p><b>${esc(i.name)}</b><small>${esc([i.brand,goneDay(i)].filter(Boolean).join(', '))}</small></p><div class="btns"><button class="pill" data-g="back" aria-label="Put back ${esc(i.name)}">Put back</button><button class="link" data-g="kill">Delete for good</button></div></div>`).join('')||'<p>Nothing here now.</p>'}
function openGone(){drawGone();$('#d-gone').showModal()}
$('#goneb').onclick=openGone;
$('#gonebody').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;const id=b.closest('[data-gone]').dataset.gone,c=saved.items.get(id),at=goneList().findIndex(i=>i.id===id);if(!c)return drawGone();
  if(b.dataset.g==='kill'&&!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap to confirm';b.onblur=()=>{delete b.dataset.sure;b.textContent='Delete for good'};b.focus();return}
  if(b.dataset.g==='kill'){dead.add(id);keep('dead',[...dead]);saved.items.delete(id);keepAll('items');render()}else setGone([id],false);
  drawGone(c.name+(b.dataset.g==='kill'?' is deleted for good':' is back in your closet'));($$('#gonebody [data-g=back]')[Math.min(at,goneList().length-1)]||$('#d-gone .x')).focus()};

/* ---------- visual filter ---------- */
function filterBody(){const tile=(k,v,n,l)=>`<button class="tile" data-f="${k}:${v}" ${press(v,ui[k])}><span class="wall">${l[0]?`<img src="${esc(src(l.find(i=>(i.wears||0)>5)||l[0]))}" alt="">`:''}</span><b>${n}</b><small>${l.length}</small></button>`;
  const used=new Set(),pick=l=>{const x=l.find(i=>!used.has(i.id)&&isHang(i))||l.find(i=>!used.has(i.id))||l[0];if(x)used.add(x.id);return x?[{...x,wears:99},...l.slice(1)]:l};
  const fam=Object.keys(FAM).map(f=>[f,match({color:f}).length]).filter(f=>f[1]||f[0]===ui.color);
  $('#fbody').innerHTML=`<h3>Season</h3><div class="tiles">${SEASONS.map(s=>tile('season',s,cap(s),pick(match({season:s})))).join('')}</div><h3>Occasion</h3><div class="tiles">${Object.entries(OCC).map(([k,n])=>tile('occ',k,n,pick(match({occ:k})))).join('')}</div>
  <h3>Color</h3><div class="sw">${fam.map(([f])=>`<button data-f="color:${f}" ${press(f,ui.color)} style="background:${FAM[f]};box-shadow:inset 0 0 0 1px #8885" aria-label="${f}" title="${f}"></button>`).join('')}</div><p class="note swn">${ui.color||fam.map(f=>f[0]).join(', ')}</p>
  <h3>Brand</h3><div class="chips brands">${[...new Set(all().map(i=>i.brand).filter(Boolean))].sort((a,b)=>a.localeCompare(b)).map(b=>`<button data-f="brand:${esc(b)}" ${press(b,ui.brand)}>${esc(b)}</button>`).join('')}</div>
  <h3>Status</h3><div class="tiles">${Object.entries(SHOW).map(([k,[n]])=>[k,n,match({show:k})]).map(r=>tile('show',r[0],r[1],pick(r[2]))).join('')}</div>`;
  const n=match().length;$('#f-show').textContent=`Show ${n} ${n===1?'piece':'pieces'}`}
$('#openf').onclick=()=>{filterBody();$('#d-filter').showModal()};// search always covers the whole closet, whatever section is open
const everywhere=()=>{if(page!=='closet'||cat){cat='';sub='';location.hash='closet'}};$('#find').onclick=()=>{everywhere();filterBody();$('#d-filter').showModal();$('#f-q').focus()};
$('#fbody').onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;const c=b.dataset.f.indexOf(':'),k=b.dataset.f.slice(0,c),v=b.dataset.f.slice(c+1);setUI({[k]:ui[k]===v?'':v});const f=b.dataset.f;filterBody();$$('#fbody [data-f]').find(x=>x.dataset.f===f)?.focus()};
$('#f-clear').onclick=()=>{clearAll();filterBody()};$('#f-q').oninput=e=>{q=e.target.value.trim();if(q)everywhere();render();filterBody()};

/* ---------- item card ---------- */
const wore=i=>({...i,wears:(i.wears||0)+1,last:iso(),log:[...(i.log||[]),iso()]});
function openItem(id){const i=byId(id);if(!i)return;const d=$('#d-item'),x=expiry(i),cpw=i.price&&i.wears?i.price/i.wears:0;
  const care=i.cat==='skincare',mates=own().filter(o=>o.id!==i.id&&(o.cat==='skincare')===care&&o.sub!==i.sub&&o.sub!=='swim'&&!(i.sub==='swim'&&o.cat==='clothing')&&!(['tops','knits'].includes(i.sub)&&['tops','knits'].includes(o.sub))&&!(i.sub==='dresses'&&['tops','bottoms'].includes(o.sub))&&!(o.sub==='dresses'&&['tops','bottoms'].includes(i.sub))).map(o=>[o,goes(i.color,o.color)+(o.seasons||[]).filter(s=>(i.seasons||[]).includes(s)).length*.25+((o.occ||[]).some(s=>(i.occ||[]).includes(s))?.8:0)-Math.abs((o.warm||0)-(i.warm||0))*.1]).sort((a,b)=>b[1]-a[1]).reduce((r,[o])=>(r.filter(z=>z.sub===o.sub).length||r.push(o),r),[]).slice(0,6);
  const rows=[['Type',CATS[i.cat]?.subs[i.sub]],['Brand',i.brand],['Bought from',i.via],[beauty(i)?'Shade':'Color',i.shade],['Size',i.size],['Fabric',cap(i.fabric)],['Warmth',['clothing','shoes'].includes(i.cat)?WARM[i.warm||0]:''],['Seasons',(i.seasons||[]).length===4?'All year':(i.seasons||[]).map(cap).join(', ')],['Good for',(i.occ||[]).map(o=>OCC[o]).join(', ')],['Price',i.price?money(i.price):''],[beauty(i)?'Cost per use':'Cost per wear',cpw?money(cpw):i.price&&!i.wish?'After the first '+(beauty(i)?'use':'wear'):''],[beauty(i)?'Used':'Worn',i.wish?'':`${i.wears||0} times${i.last?', last on '+day(i.last).toLocaleDateString('en-US',{month:'short',day:'numeric'}):''}`],['Opened',beauty(i)&&(i.opened?day(i.opened).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}):'Not set')],['Lasts',beauty(i)&&(i.pao?i.pao+' months':'Not set')],['Best before',x?x.toLocaleDateString('en-US',{month:'long',year:'numeric'})+(x<new Date()?' (past)':''):''],['Notes',i.notes]].filter(r=>r[1]);
  d.innerHTML=`<div class="det ${isHang(i)?'':'shelfy'}"><div class="pic wall ${isHang(i)?'':'shelfy'}"><img src="${esc(src(i))}" alt="${esc(i.name)}"></div><div class="dt"><button class="x" data-close aria-label="Close">×</button><h2>${esc(i.name)}</h2>${i.todo?`<div class="todo"><span><b>To finish</b> ${esc(i.todo)}</span><span class="btns"><button class="link" data-a="edit">Fill in</button><button class="link" data-a="done">Mark finished</button></span></div>`:''}${beauty(i)&&!i.wish?`<label class="range">${i.left!=null?+i.left+'% left':'Amount left, not set'}<input id="lv" type="range" min="0" max="100" step="5" value="${+(i.left??100)}"></label>`:''}<dl>${rows.map(r=>`<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>
  <div class="btns">${i.wish?'<button class="pill solid" data-a="got">I bought it</button>':`<button class="pill solid" data-a="wear">${beauty(i)?'Used today':'Wore it today'}</button>`}<button class="pill" data-a="fav" aria-pressed="${!!i.fav}">${i.fav?'Remove favorite':'Favorite'}</button>${beauty(i)||i.wish||i.sub==='swim'?'':'<button class="pill" data-a="mix">Build a look</button>'}${i.wish?'':'<button class="pill" data-a="pack">Pack</button>'}<button class="pill" data-a="edit">Edit</button><button class="pill" data-a="remove">Remove</button></div>
  ${mates.length?`<div><h3>Goes with</h3><div class="mini scroll">${mates.map(m=>`<button class="wall" data-open="${esc(m.id)}" aria-label="${esc(m.name)}"><img src="${esc(src(m))}" alt=""></button>`).join('')}</div></div>`:''}</div></div>`;d.scrollTop=0;
  d.onclick=e=>{const o=e.target.closest('[data-open]');if(o)return openItem(o.dataset.open);const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;const c=byId(id);
    if(a==='wear'){put('items',wore(c));openItem(id);toast('Logged for today','Undo',()=>put('items',c))}
    if(a==='fav'){put('items',{...c,fav:!c.fav});openItem(id)}if(a==='got'){put('items',{...c,wish:false});openItem(id)}
    if(a==='done'){put('items',{...c,todo:''});openItem(id);toast('Marked finished','Undo',()=>{put('items',c);if(d.open)openItem(id)})}if(a==='edit'){d.close();openEdit(c)}if(a==='pack'){d.close();packMany([id]);toast(c.name+' is in your suitcase','Open',()=>location.hash='suitcase')}if(a==='mix'){d.close();mixWith(c);location.hash='mixer'}
    if(a==='remove'){d.close();removeThem([id],!e.detail)}};
  $('#lv')?.addEventListener('change',e=>{put('items',{...byId(id),left:+e.target.value});openItem(id)});
  if(!d.open)d.showModal()}
document.addEventListener('click',e=>{if(e.target.closest('[data-close]'))e.target.closest('dialog').close();if(e.target.matches('dialog'))e.target.close()});

/* ---------- add and edit ---------- */
let ed=null,raw=null,cut=null;
const F1={cat:'clothing',sub:'tops'};
const radio=(n,l,v)=>l.map(([k,t])=>`<label><input type="radio" name="e-${n}" id="er-${n}-${k}" value="${k}" ${k===v?'checked':''}>${t}</label>`).join('');
function drawPicks(){$('#e-cats').innerHTML=radio('cat',Object.entries(CATS).map(([k,c])=>[k,c.n]),F1.cat);$('#e-subs').innerHTML=radio('sub',Object.entries(CATS[F1.cat].subs),F1.sub)}
$('#e-seasons').innerHTML=SEASONS.map(s=>`<label><input type="checkbox" id="es-${s}" value="${s}">${cap(s)}</label>`).join('');$('#e-occ').innerHTML=Object.entries(OCC).map(([k,n])=>`<label><input type="checkbox" id="eo-${k}" value="${k}">${n}</label>`).join('');
const WARM=['Very light','Light','Medium','Warm','Very warm'];
function setPick(c,s){F1.cat=c;F1.sub=CATS[c].subs[s]?s:Object.keys(CATS[c].subs)[0];drawPicks()}
const DEFWARM={dresses:1,tops:1,knits:3,bottoms:2,outerwear:3,scarves:3,swim:0,boots:4,sneakers:2,flats:1,heels:1};
function openEdit(i,c0,s0){raw=cut=null;ed=i||null;const c=i?.cat||c0||cat||'clothing',s=i?.sub||s0||(c===cat&&sub)||Object.keys(CATS[c].subs)[0];$('#ef').reset();
  $('#e-title').textContent=i?'Edit '+i.name:'Add a piece';setPick(c,s);
  const set=(k,v)=>$('#e-'+k).value=v??'';if(i){for(const k of['name','brand','via','price','opened','pao','notes','shade','size','fabric','todo'])set(k,i[k]);if(!i.price)set('price','');if(!i.pao)set('pao','');set('color',okHex(i.color));set('left',i.left??100)}
  set('warm',i?.warm??DEFWARM[s]??1);$('#e-wish').checked=i?!!i.wish:ui.show==='wish';
  for(const x of SEASONS)$('#es-'+x).checked=i?(i.seasons||[]).includes(x):!ui.season||ui.season===x;for(const x in OCC)$('#eo-'+x).checked=i?(i.occ||[]).includes(x):x==='everyday';
  ed=i?{...i}:null;leftSet=!i||i.left!=null;sync();$('#d-edit').showModal()}
let leftSet=true;
const formItem=()=>{const v=k=>$('#e-'+k).value,b=BEAUTY.includes(F1.cat);return{...F1,name:v('name').trim(),brand:v('brand').trim(),via:v('via').trim(),price:+v('price')||0,color:v('color'),shade:v('shade').trim(),size:v('size').trim(),fabric:v('fabric').trim(),todo:v('todo').trim(),seasons:SEASONS.filter(s=>$('#es-'+s).checked),occ:Object.keys(OCC).filter(o=>$('#eo-'+o).checked),warm:+v('warm'),notes:v('notes').trim(),wish:$('#e-wish').checked,...(b?{opened:v('opened'),pao:+v('pao')||0,...(leftSet?{left:+v('left')}:{})}:{})}};
function sync(){const c=F1.cat,b=BEAUTY.includes(c),photo=cut||raw||ed?.photo;$$('#d-edit .beauty').forEach(e=>e.hidden=!b);$('#d-edit .fab').hidden=b;$('#d-edit .warmth').hidden=!['clothing','shoes'].includes(c);
  $('#e-cut').hidden=!photo;$('#e-bg').closest('label').hidden=$('#e-tol').closest('label').hidden=!raw;$('#e-wl').textContent=WARM[$('#e-warm').value];$('#e-ll').textContent=leftSet?$('#e-left').value+'%':'Not set';
  const f=formItem();$('#e-prev').innerHTML='';const im=new Image();im.alt='Preview';im.src=cut?cut.url:raw?raw.url:src({...f,id:ed?.id,img:ed?.img,shape:ed?.shape,photo:ed?.photo});$('#e-prev').append(im)}
$('#ef').addEventListener('input',e=>{const id=e.target.id;const n=e.target.name;if(id==='e-left')leftSet=true;if(n==='e-cat'){setPick(e.target.value);$('#e-warm').value=DEFWARM[F1.sub]??0;$('#er-cat-'+F1.cat).focus()}if(n==='e-sub'){setPick(F1.cat,e.target.value);$('#e-warm').value=DEFWARM[F1.sub]??0;$('#er-sub-'+F1.sub).focus()}if(id==='e-bg'||id==='e-tol')return recut();if(id!=='e-file')sync()});
async function readPhoto(file){const bm=await createImageBitmap(file),k=Math.min(1,900/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d',{willReadFrequently:true}).drawImage(bm,0,0,c.width,c.height);return pack(c)}
const pack=c=>new Promise(r=>c.toBlob(b=>r({canvas:c,blob:b,url:URL.createObjectURL(b)}),'image/webp',.88));
// Remove a plain background: flood in from the edges while the colour stays close to its neighbour and to the border average, then trim
function cutout(cv,tol){const w=cv.width,h=cv.height,im=cv.getContext('2d').getImageData(0,0,w,h),p=im.data,seen=new Uint8Array(w*h),st=[];let R=0,G=0,B=0,n=0;
  const edge=f=>{for(let x=0;x<w;x++){f(x);f((h-1)*w+x)}for(let y=0;y<h;y++){f(y*w);f(y*w+w-1)}};
  edge(i=>{R+=p[i*4];G+=p[i*4+1];B+=p[i*4+2];n++});R/=n;G/=n;B/=n;
  const near=i=>Math.hypot(p[i*4]-R,p[i*4+1]-G,p[i*4+2]-B)<tol;edge(i=>{if(!seen[i]&&near(i)){seen[i]=1;st.push(i)}});
  while(st.length){const i=st.pop(),x=i%w;for(const j of[x>0?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<w*h&&!seen[j]&&near(j)){seen[j]=1;st.push(j)}}
  let x0=w,y0=h,x1=0,y1=0,left=0;for(let i=0;i<w*h;i++){if(seen[i])p[i*4+3]=0;else{const x=i%w,y=i/w|0;let e=0;if(x&&seen[i-1])e++;if(x<w-1&&seen[i+1])e++;if(y&&seen[i-w])e++;if(y<h-1&&seen[i+w])e++;if(e)p[i*4+3]=e>1?70:150;if(e<3){left++;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}}
  if(left<w*h*.02)return null;const a=document.createElement('canvas');a.width=w;a.height=h;a.getContext('2d').putImageData(im,0,0);const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(a,-x0,-y0);return o}
function mainColor(cv){const s=document.createElement('canvas');s.width=s.height=24;const g=s.getContext('2d');g.drawImage(cv,0,0,24,24);const p=g.getImageData(0,0,24,24).data;let r=[0,0,0],n=0;for(let i=0;i<p.length;i+=4)if(p[i+3]>200){r[0]+=p[i];r[1]+=p[i+1];r[2]+=p[i+2];n++}return n?'#'+r.map(v=>Math.round(v/n).toString(16).padStart(2,'0')).join(''):'#888888'}
async function recut(){if(!raw)return;const c=$('#e-bg').checked?cutout(raw.canvas,+$('#e-tol').value):null;cut=c?await pack(c):null;$('#e-color').value=mainColor((cut||raw).canvas);$('#e-msg').textContent=$('#e-bg').checked&&!c?'That strength removes the whole photo, so the original is shown. Lower it a little.':'Adjust the strength until only the item is left.';sync()}
$('#e-file').onchange=async e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length)return;
  try{if(fs.length===1){raw=await readPhoto(fs[0]);return recut()}
    const f=formItem(),btn=$('#e-save');btn.disabled=true;let n=0;for(const file of fs){$('#e-msg').textContent=`Adding ${++n} of ${fs.length}`;const r=await readPhoto(file),c=cutout(r.canvas,42),k=c?await pack(c):r;await put('items',{...f,id:uid(),name:file.name.replace(/\.\w+$/,'').replace(/[_-]+/g,' ').slice(0,60),photo:await store(k),ar:+(k.canvas.width/k.canvas.height).toFixed(3),color:mainColor(k.canvas),wears:0,todo:'Check name and details',log:[],added:Date.now()})}
    btn.disabled=false;$('#d-edit').close();toast(`${fs.length} pieces added. They wait under To finish until you name them.`,'Show them',()=>{ui.show='todo';keep('ui',ui);location.hash='closet';render()},9000)}
  catch(x){$('#e-save').disabled=false;if(fs.length===1)raw=cut=null;$('#e-msg').textContent=x?.userMsg||"That photo couldn't be read. Try a JPG, PNG or WebP."}};
async function store(k){if(shelf)try{return await savePhoto(uid(),k.blob)}catch{throw{userMsg:"This browser couldn't keep the photo. Free some space and try again."}}
  // no IndexedDB (some private windows): keep a small copy with the piece instead
  const s=Math.min(1,320/Math.max(k.canvas.width,k.canvas.height)),c=document.createElement('canvas');c.width=k.canvas.width*s;c.height=k.canvas.height*s;c.getContext('2d').drawImage(k.canvas,0,0,c.width,c.height);return c.toDataURL('image/webp',.8)}
$('#e-nophoto').onclick=()=>{raw=cut=null;if(ed)ed.photo='';sync()};
$('#ef').onsubmit=async e=>{e.preventDefault();const b=$('#e-save');b.disabled=true;try{const f=formItem(),k=cut||raw,photo=k?await store(k):ed?.photo||'',it={wears:0,added:Date.now(),...(ed||{}),...f,photo,id:ed?.id||uid()};if(k)it.ar=+(k.canvas.width/k.canvas.height).toFixed(3);if(k&&/photo to add/i.test(it.todo))it.todo=it.todo.replace(/\.?\s*photo to add\.?/i,'').trim();$('#d-edit').close();if(!ed&&location.hash.slice(1)in{mixer:1,suitcase:1,trips:1,stats:1})location.hash='closet';await put('items',it);toast(it.name+' saved')}catch(x){$('#e-msg').textContent=x?.userMsg||"Couldn't save. Try again."}b.disabled=false};
$('#add').onclick=()=>openEdit();

/* ---------- outfit engine ---------- */
const SLOTS={outer:['Layer',i=>i.sub==='outerwear'],dress:['Dress',i=>i.sub==='dresses'],top:['Top',i=>['tops','knits'].includes(i.sub)],bottom:['Bottom',i=>i.sub==='bottoms'],shoes:['Shoes',i=>i.cat==='shoes'],bag:['Bag',i=>i.cat==='bags'],scarf:['Scarf',i=>i.sub==='scarves'],extra:['Accessory',i=>i.cat==='accessories'],lips:['Lips',i=>i.sub==='lips'],face:['Eyes and cheeks',i=>['cheeks','eyes'].includes(i.sub)],scent:['Perfume',i=>i.cat==='perfume']};
const needWarm=t=>t>=26?0:t>=20?1:t>=13?2:t>=6?3:4,seasonOf=t=>t>=23?'summer':t>=15?'spring':t>=8?'fall':'winter';
function score(i,o,chosen){let s=Math.random()*1.3;const w=needWarm(i.sub==='outerwear'&&o.lo!=null?(o.t+o.lo)/2:o.t);
  if(['clothing','shoes'].includes(i.cat))s-=Math.abs((i.warm||0)-w)*(i.sub==='outerwear'?1.5:1.1);
  const sn=seasonOf(o.t);s+=(i.seasons||[]).includes(sn)||(sn==='fall'&&(i.seasons||[]).includes('spring'))?1:-1.6;s+=(i.occ||[]).includes(o.occ)?1.8:o.occ==='formal'&&(i.occ||[]).includes('work')?-.8:-3.5; // with nothing formal to go with it, work clothes come next
 
  if(!beauty(i))for(const c of chosen)s+=goes(i.color,c.color)*.7;if(o.wet&&['sandals','heels'].includes(i.sub))s-=2.5;if(o.wet&&(i.sub==='boots'))s+=1;
  if(o.subs?.includes(i.sub))s+=1;s-=(o.used?.get(i.id)||0)*(['clothing'].includes(i.cat)?(i.sub==='outerwear'?.5:2.2):.6);if(i.fav)s+=.4;if(beauty(i)&&expiry(i)<new Date()&&expiry(i))s-=2;return s}
const hasSlot=k=>own().some(SLOTS[k][1]);
// what the closet still needs before any full outfit is possible
const lacking=()=>[...(hasSlot('dress')?[]:[!hasSlot('top')&&['tops','clothing','tops'],!hasSlot('bottom')&&['bottoms','clothing','bottoms']]),!hasSlot('shoes')&&['shoes','shoes','']].filter(Boolean);
const lackText=()=>lacking().map(x=>x[0]).join(' or ');
function makeLook(o,lock={}){const pool=o.pool||own(),L={...lock},pick=k=>{if(L[k])return;const ch=Object.values(L).map(byId).filter(Boolean);let p=pool.filter(SLOTS[k][1]);if(k==='shoes'&&o.wet&&p.some(i=>i.sub!=='sandals'))p=p.filter(i=>i.sub!=='sandals');const l=p.map(i=>[score(i,o,ch),i]).sort((a,b)=>b[0]-a[0]);if(l[0])L[k]=l[0][1].id};
  const w=needWarm(o.t);let dress=lock.dress?true:lock.top||lock.bottom?false:Math.random()<(o.occ==='formal'?pool.some(i=>SLOTS.top[1](i)&&(i.occ||[]).includes('formal'))?.4:.9:o.occ==='party'?.6:w<2?.45:.18);if(!lock.top&&!lock.bottom&&!(pool.some(SLOTS.top[1])&&pool.some(SLOTS.bottom[1])))dress=true;if(dress&&!pool.some(SLOTS.dress[1]))dress=false;
  if(dress)pick('dress');else{pick('top');pick('bottom')}if(w>=2||o.lo<14)pick('outer');pick('shoes');pick('bag');if(w>=3||o.lo<5)pick('scarf');pick('extra');pick('lips');pick('face');pick('scent');return L}
const POS={outer:[2,3,41,62],dress:[40,2,38,80],top:[39,2,38,42],bottom:[44,38,32,52],shoes:[69,81,28,16],bag:[73,44,25,26],scarf:[78,3,18,38],extra:[4,80,22,16],lips:[29,79,8,18],face:[37,85,16,12],scent:[53,83,13,15]};
const POSN={dress:[24,2,46,80],top:[20,2,46,46],bottom:[26,42,38,54]}; // wider when there is no coat
const board=(look,x='')=>Object.keys(POS).filter(k=>look[k]&&byId(look[k])).map(k=>{const i=byId(look[k]),p=(!look.outer&&POSN[k])||POS[k];return`<button data-slot="${k}" ${x} style="left:${p[0]}%;top:${p[1]}%;width:${p[2]}%;height:${p[3]}%" aria-label="${esc(SLOTS[k][0]+': '+i.name)}" title="${esc(i.name)}"><img src="${esc(src(i))}" alt=""></button>`}).join('');

/* ---------- mixer ---------- */
let mix=null,locks={},partial=false;const mo=()=>({t:+$('#m-t').value,occ:ui.mocc||'everyday'});
const lockIds=()=>Object.fromEntries(Object.keys(locks).filter(k=>byId(mix?.[k])).map(k=>[k,mix[k]]));
function shuffle(){mix=makeLook(mo(),lockIds());mixer()}
function mixWith(i){const k=Object.keys(SLOTS).find(k=>SLOTS[k][1](i));mix={[k]:i.id};locks={[k]:1};$('#m-t').value=[29,22,16,10,2][i.warm??1];ui.mocc=(i.occ||[])[0]||'everyday';shuffle()}
function mixer(){if(!loaded){$('#mixboard').innerHTML=opening();$('#slots').innerHTML='';return}if(!own().length){$('#mixboard').innerHTML='<div class="empty"><b>Nothing to mix yet</b>Add a few pieces first.</div>';$('#slots').innerHTML='';return}
  if(!mix)mix=makeLook(mo());for(const k in mix)if(!byId(mix[k])){delete mix[k];delete locks[k]}$('#m-tl').textContent=deg(+$('#m-t').value);$('#m-occ').innerHTML=Object.entries(OCC).map(([k,n])=>`<button data-mocc="${k}" ${press(k,mo().occ)}>${n}</button>`).join('');
  const miss=lacking(),stop=miss.length&&!partial;for(const b of['shuffle','save','wear','pack'])$('#m-'+b).disabled=!!stop;
  $('#mixboard').innerHTML=stop?`<div class="empty"><b>No ${esc(lackText())} yet</b>Your closet can't make a full outfit until you add them.<div class="btns">${miss.map(m=>`<button class="pill" data-addto="${m[1]}/${m[2]}">Add ${m[0]}</button>`).join('')}</div><button class="link" id="m-any">Style what I have anyway</button></div>`:board(mix);
  $('#mixnote').textContent=miss.length&&partial?`Not a full outfit: you have no ${lackText()} saved yet.`:'';if(stop){$('#slots').innerHTML='';return}
  $('#slots').innerHTML=Object.keys(SLOTS).filter(k=>own().some(SLOTS[k][1])).map(k=>{const i=byId(mix[k]);return`<div class="slot" data-k="${k}"><button class="ar" data-d="-1" aria-label="Previous ${SLOTS[k][0]}">‹</button>${i?`<img src="${esc(src(i))}" alt="">`:'<span></span>'}<span><small>${SLOTS[k][0]}</small><b>${i?esc(i.name):'None'}</b></span><button class="ar" data-d="1" aria-label="Next ${SLOTS[k][0]}">›</button><button class="lock" aria-pressed="${!!locks[k]}">${locks[k]?'Locked':'Lock'}</button></div>`}).join('')}
function looksList(){const l=[...saved.looks.values()].sort((a,b)=>b.added-a.added);$('#looks').innerHTML=l.map(k=>`<div class="card" data-look="${esc(k.id)}"><div class="board wall">${board(k.look,'tabindex="-1"')}</div><p><b>${esc(k.name)}</b></p><div class="btns"><button class="link" data-l="open">Open</button><button class="link" data-l="wear">Wore this</button><button class="link" data-l="del">Delete</button></div></div>`).join('')||'<p class="note">Looks you save show up here.</p>'}
function wearLook(look){const its=Object.values(look).map(byId).filter(Boolean);its.forEach(i=>put('items',wore(i)));toast(`Logged ${its.length} pieces for today`,'Undo',()=>its.forEach(i=>put('items',i)))}
$('#m-t').oninput=()=>{$('#m-tl').textContent=deg(+$('#m-t').value);clearTimeout(shuffle.t);shuffle.t=setTimeout(shuffle,120)};$('#m-shuffle').onclick=shuffle;$('#m-wear').onclick=()=>wearLook(mix);
$('#m-pack').onclick=()=>{packMany(Object.values(mix));location.hash='suitcase'};
$('#m-save').onclick=()=>{put('looks',{id:uid(),name:`${OCC[mo().occ]}, ${F(mo().t)}°F`,look:{...mix},added:Date.now()});toast('Look saved')};
document.addEventListener('click',e=>{const b=e.target.closest('[data-addto]');if(b){const[c,s]=b.dataset.addto.split('/');openEdit(null,c,s)}});
$('#v-mixer').addEventListener('click',e=>{if(e.target.id==='m-any'){partial=true;return mixer()}const o=e.target.closest('[data-mocc]');if(o){ui.mocc=o.dataset.mocc;keep('ui',ui);return shuffle()}
  const s=e.target.closest('.slot');if(s){const k=s.dataset.k;if(e.target.closest('.lock'))locks[k]?delete locks[k]:mix[k]&&(locks[k]=1);const d=e.target.closest('[data-d]');
    if(d){const l=['',...own().filter(SLOTS[k][1]).map(i=>i.id)],n=(l.indexOf(mix[k]||'')+ +d.dataset.d+l.length)%l.length;l[n]?mix[k]=l[n]:(delete mix[k],delete locks[k]);if(l[n]&&k==='dress'){delete mix.top;delete mix.bottom;delete locks.top;delete locks.bottom}if(l[n]&&['top','bottom'].includes(k)){delete mix.dress;delete locks.dress}}
    const f=document.activeElement?.dataset.d;mixer();if(f)$(`.slot[data-k=${k}] [data-d="${f}"]`)?.focus();return}
  const b=e.target.closest('#mixboard [data-slot]');if(b)return openItem(mix[b.dataset.slot]);
  const c=e.target.closest('[data-look]'),a=e.target.closest('[data-l]')?.dataset.l;if(c&&a){const k=saved.looks.get(c.dataset.look);if(a==='open'){mix={...k.look};locks={};mixer();scrollTo({top:0,behavior:'smooth'})}if(a==='wear')wearLook(k.look);if(a==='del'){del('looks',k.id);toast('Look deleted','Undo',()=>put('looks',k))}}});

/* ---------- suitcase ---------- */
let bagId=load('bag',''),bagSel=-1,bagDrag=null,bagT=0,bagCat='clothing',bagLive=null;
const PK={shoes:.105,bags:.085,accessories:.066,makeup:.05,perfume:.05,skincare:.05};
const bags=()=>[...saved.bags.values()].sort((a,b)=>a.added-b.added);
function bag(){if(bagLive&&(bagLive.id===bagId||!saved.bags.has(bagId)))return bagLive;const b=saved.bags.get(bagId)||bags()[0];bagLive=b?structuredClone(b):{id:uid(),name:'My suitcase',items:[],added:Date.now()};bagId=bagLive.id;return bagLive}
function flushBag(){if(!bagT)return;clearTimeout(bagT);bagT=0;put('bags',structuredClone(bag()))}
addEventListener('pagehide',flushBag);document.addEventListener('visibilitychange',()=>document.hidden&&flushBag());
const toBag=id=>{if(bagId!==id){flushBag();bagLive=null;bagId=id;bagSel=-1}return bag()};
function newBag(name){flushBag();bagLive={id:uid(),name:name||'Suitcase '+(bags().length+1),items:[],added:Date.now()};bagId=bagLive.id;bagSel=-1;keep('bag',bagId)}
function saveBag(){keep('bag',bagId);const b=bag();saved.bags.set(b.id,structuredClone(b));keepAll('bags');clearTimeout(bagT);bagT=setTimeout(()=>{bagT=0;put('bags',structuredClone(b))},700)}
const pw=i=>{const a=dims(i);return isHang(i)?Math.min(a.w*.152,49*a.w/a.h):a.w*(PK[i.cat]||.06)}; // width in percent of the open suitcase
const spot=n=>{const c=n%6,h=Math.floor(n/6);return[[24,34],[72,34],[24,68],[72,68],[36,50],[60,50]][c].map((v,k)=>v+(k?1:-1)*(h%3)*3)};
// Lays every packed piece out so none covers another: the largest scale at which all of them fit in the two halves. Works in units where 1% of the width is 1.684 and 1% of the height 1.096.
const HALF=[[5.8,43.8],[53,91.2]].map(([a,b])=>({x:a*1.684,w:(b-a)*1.684,y:8*1.096,h:84*1.096}));
function fillHalf(l,b){const n=Math.floor(b.w),top=Array(n).fill(0),out=[];let low=0;for(const p of l){const w=Math.ceil(p.w+2);if(w>n)return null;let bx=-1,by=1e9;for(let x=0;x+w<=n;x++){let y=0;for(let k=x;k<x+w;k++)if(top[k]>y)y=top[k];if(y<by){by=y;bx=x}}
    const end=by+p.h+2;if(end>b.h+2)return null;for(let k=bx;k<bx+w;k++)top[k]=end;out.push({p,x:bx+w/2,y:by+p.h/2});low=Math.max(low,end-2)}
  const right=Math.max(0,...out.map(o=>o.x+o.p.w/2)),left=Math.min(n,...out.map(o=>o.x-o.p.w/2));for(const o of out){o.x+=b.x+(b.w-right-left)/2;o.y+=b.y+(b.h-low)/2}return out}
function spread(b){const l=b.items.map(x=>({x,i:byId(x.id)})).filter(r=>r.i).map(r=>{const a=dims(r.i);return{...r,hang:isHang(r.i),pw:pw(r.i),r:a.h/a.w}});if(!l.length)return;
  for(let k=1.5;k>.04;k*=.95){for(const p of l){p.s=p.hang?k:Math.min(1.6,k**.55);p.w=p.pw*1.684*p.s;p.h=p.w*p.r}
    // tallest, widest or largest first: whichever fits at the larger scale
    for(const by of[p=>p.h,p=>p.w,p=>p.w*p.h]){const s=[...l].sort((a,c)=>c.hang-a.hang||by(c)-by(a)),area=s.map(p=>(p.w+2)*(p.h+2)),all=area.reduce((a,c)=>a+c,0);let sum=0;const cuts=s.map((p,n)=>[n+1,Math.abs((sum+=area[n])-all/2)]).sort((a,c)=>a[1]-c[1]).slice(0,14);
    for(const[n]of cuts){const f=fillHalf(s.slice(0,n),HALF[0]),g=f&&fillHalf(s.slice(n),HALF[1]);if(!g)continue;for(const o of[...f,...g])Object.assign(o.p.x,{x:+(o.x/1.684).toFixed(2),y:+(o.y/1.096).toFixed(2),r:0,s:+o.p.s.toFixed(3)});return}}}}
function packMany(ids){const b=bag();let n=0;mark();for(const id of ids){if(!byId(id)||b.items.some(x=>x.id===id))continue;const i=byId(id),small=!isHang(i);const p=small?[14+(b.items.length*9.5)%74,84-(b.items.length%2)*7]:spot(b.items.filter(x=>isHang(byId(x.id)||{})).length);b.items.push({id,x:p[0],y:p[1],r:isHang(i)?[-4,3,-2,5][b.items.length%4]:0});n++}if(!n)past.pop();else if(!b.free)spread(b);saveBag();if(page==='suitcase')suitcase();return n}
const bagPiece=(x,n)=>{const i=byId(x.id);if(!i)return'';const a=dims(i),cut=isHang(i)&&!a.bare&&!i.photo?34/a.h*100:0,W=pw(i)*size(x);return`<button class="bp ${n===bagSel?'sel':''}" data-n="${n}" style="left:${+x.x}%;top:${+x.y}%;width:${W.toFixed(2)}%;--pw:${W.toFixed(2)};rotate:${+x.r}deg;z-index:${n+1}" aria-label="${esc(i.name)}, in the suitcase"><img src="${esc(src(i))}" alt="" draggable="false" style="clip-path:inset(${cut.toFixed(1)}% -20% -20% -20%)"></button>`};
const size=x=>Math.max(.12,Math.min(2,+x.s||1));
// every change to a bag can be undone, one step at a time
const past=[];const mark=()=>{const b=bag();past.push([b.id,structuredClone(b.items),b.free]);if(past.length>40)past.shift()};
function undoBag(){const p=past.pop();if(!p)return;Object.assign(toBag(p[0]),{items:p[1],free:p[2]});bagSel=-1;saveBag();suitcase()}
const missing=its=>{const h=k=>its.some(SLOTS[k][1]),m=[];if(!h('dress')){if(!h('top'))m.push('tops');if(!h('bottom'))m.push('bottoms')}if(!h('shoes'))m.push('shoes');if(!h('outer'))m.push('a layer');if(!its.some(i=>i.cat==='skincare'))m.push('skincare');return m};
function drawBag(){const b=bag();$('#case').innerHTML=b.items.map(bagPiece).join('')+(b.items.some(x=>byId(x.id))?'':'<p class="hint">Drag or tap pieces to pack them</p>');const t=b.items[bagSel]&&byId(b.items[bagSel].id);
  $('#bagtool').innerHTML=t?`<b>${esc(t.name)}</b><button data-b="rl">Turn left</button><button data-b="rr">Turn right</button><button data-b="down">Smaller</button><button data-b="up">Bigger</button><button data-b="front">To front</button><button data-b="out">Take out</button>`:'<span>Drag to arrange. Tap a packed piece to turn or resize it, or drag it out to remove it.</span>';if(past.some(p=>p[0]===b.id))$('#bagtool').insertAdjacentHTML('beforeend','<button data-b="undo">Undo</button>');
  const its=b.items.map(x=>byId(x.id)).filter(Boolean),c=f=>its.filter(f).length,looks=c(SLOTS.top[1])*c(SLOTS.bottom[1])+c(SLOTS.dress[1]);$('#bagcount').textContent=its.length;const miss=missing(its);$('#bagsum').textContent=its.length?`${its.length} ${its.length===1?'piece':'pieces'}, ${looks} ${looks===1?'outfit':'outfits'} from these tops, bottoms and dresses. ${miss.length?'Still missing: '+miss.join(', ')+'.':'Nothing missing.'}`:'';drawPacked();drawFits()}
function suitcase(){if(!loaded||bagDrag)return;const b=bag(),nm=$('#bagname');if(document.activeElement!==nm)nm.value=b.name;
  $('#baglist').innerHTML=bags().filter(x=>x.id!==b.id).map(x=>`<button data-bag="${esc(x.id)}">${esc(x.name)}</button>`).join('')+'<button data-bag="new">New suitcase</button>'+(saved.bags.has(b.id)?'<button data-bag="del">Delete this one</button>':'');
  const have=Object.keys(CATS).filter(k=>own().some(i=>i.cat===k));if(!have.includes(bagCat))bagCat=have[0]||'clothing';
  $('#traycats').innerHTML=have.map(k=>`<button data-tray="${k}" ${press(k,bagCat)}>${CATS[k].n}</button>`).join('');
  const inn=new Set(b.items.map(x=>x.id)),x=$('#tray').scrollLeft,y=$('#tray').scrollTop;$('#tray').innerHTML=own().filter(i=>i.cat===bagCat).sort((a,c)=>(a.added||0)-(c.added||0)).map(i=>`<button class="tp wall ${isHang(i)?'':'shelfy'} ${inn.has(i.id)?'in':''}" data-id="${esc(i.id)}" aria-label="${esc((inn.has(i.id)?'Packed: ':'Pack ')+i.name)}"><img src="${esc(src(i))}" alt="" draggable="false"><span>${inn.has(i.id)?'Packed':esc(i.name)}</span></button>`).join('')||`<p class="note">Nothing here yet. <button class="link" data-addto="clothing/">Add a piece</button></p>`;$('#tray').scrollLeft=x;$('#tray').scrollTop=y;drawBag()}
const cs=$('#v-suitcase'),caseAt=e=>{const r=$('#case').getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100,inn:e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom}};
cs.addEventListener('pointerdown',e=>{if(e.button)return;const p=e.target.closest('.bp'),t=e.target.closest('.tp');if(p){const n=+p.dataset.n,x=bag().items[n],a=caseAt(e);bagSel=n;bagDrag={n,el:p,dx:x.x-a.x,dy:x.y-a.y,sx:e.clientX,sy:e.clientY,m:false,pid:e.pointerId};try{cs.setPointerCapture(e.pointerId)}catch{}e.preventDefault()}
  else if(t&&!t.classList.contains('in'))bagDrag={id:t.dataset.id,sx:e.clientX,sy:e.clientY,m:false,pid:e.pointerId,touch:e.pointerType!=='mouse'};else if(e.target.closest('#case')&&bagSel>=0){bagSel=-1;drawBag()}});
addEventListener('pointermove',e=>{const d=bagDrag;if(!d||e.pointerId!==d.pid)return;const mx=e.clientX-d.sx,my=e.clientY-d.sy;if(!d.m){if(Math.hypot(mx,my)<7)return;d.m=true;
    if(d.id){const i=byId(d.id),g=document.createElement('img');g.src=src(i);g.className='ghost';g.style.width=pw(i)/100*$('#case').offsetWidth+'px';document.body.append(g);d.g=g}else d.el.classList.add('drag')}
  const a=caseAt(e);$('#case').classList.toggle('over',a.inn);if(d.g){d.g.style.left=e.clientX+'px';d.g.style.top=e.clientY+'px'}else{d.el.style.left=a.x+d.dx+'%';d.el.style.top=a.y+d.dy+'%';d.el.style.opacity=a.inn?1:.45}});
function endDrag(e,cancel){const d=bagDrag;if(!d||e.pointerId!==d.pid)return;bagDrag=null;d.g?.remove();$('#case').classList.remove('over');const a=caseAt(e),b=bag();
  if(d.m)bagClick=Date.now();
  if(!d.m){if(d.n!=null)suitcase();return}
  if(cancel)return suitcase();
  if(d.id){if(a.inn){mark();b.items.push({id:d.id,x:a.x,y:a.y,r:0});if(!b.free)spread(b);bagSel=b.items.length-1;saveBag()}}
  else if(a.inn){mark();b.free=true;const x=b.items[d.n];x.x=Math.max(2,Math.min(98,a.x+d.dx));x.y=Math.max(2,Math.min(98,a.y+d.dy));saveBag()}else takeOut(d.n);suitcase()}
let bagClick=0;addEventListener('pointerup',e=>endDrag(e));addEventListener('pointercancel',e=>endDrag(e,true));
function takeOut(n){mark();const b=bag(),[x]=b.items.splice(n,1);bagSel=-1;saveBag();const i=byId(x?.id);if(i)toast(i.name+' taken out','Undo',()=>{toBag(b.id).items.splice(n,0,x);saveBag();suitcase()})}
function turn(k){if(k==='undo')return undoBag();const b=bag(),x=b.items[bagSel];if(!x)return;if(k!=='out'){mark();b.free=true}if(k==='up')x.s=Math.min(2,size(x)*1.15);if(k==='down')x.s=Math.max(.12,size(x)/1.15);if(k==='rl')x.r-=15;if(k==='rr')x.r+=15;if(k==='front'){b.items.push(...b.items.splice(bagSel,1));bagSel=b.items.length-1}if(k==='out')takeOut(bagSel);else saveBag();suitcase()}
cs.addEventListener('click',e=>{const q=s=>e.target.closest(s);let t;if((t=q('[data-focc]'))){fitOcc=t.dataset.focc;if(fits)makeFits();return drawFits()}
  if((t=q('[data-ft]'))){const k=fits?.list[t.closest('[data-fit]').dataset.fit];if(!k)return;if(t.dataset.ft==='wear')return wearLook(k);put('looks',{id:uid(),name:`${OCC[fits.occ]}, ${bag().name}`,look:{...k},added:Date.now()});return toast('Look saved','See it',()=>location.hash='mixer')}
  if((t=q('[data-fo]')))return openItem(fits.list[t.closest('[data-fit]').dataset.fit][t.dataset.slot]);if((t=q('[data-po]')))return openItem(t.dataset.po);if((t=q('[data-pr]'))){takeOut(bag().items.findIndex(x=>x.id===t.dataset.pr));return suitcase()}
  if((t=q('[data-b]')))return turn(t.dataset.b);if((t=q('[data-tray]'))){bagCat=t.dataset.tray;suitcase();$('#tray').scrollTo(0,0);return}
  if((t=q('.tp'))){if(Date.now()-bagClick<350)return;const id=t.dataset.id,n=bag().items.findIndex(x=>x.id===id);if(n<0)packMany([id]);else takeOut(n);return suitcase()}
  if((t=q('.bp'))&&!e.detail){bagSel=+t.dataset.n;drawBag();$(`.bp[data-n="${bagSel}"]`)?.focus();return}
  if((t=q('[data-bag]'))){const k=t.dataset.bag;if(k==='new')newBag();else if(k==='del'){const b=structuredClone(bag());clearTimeout(bagT);bagT=0;bagLive=null;bagId='';saved.bags.delete(b.id);del('bags',b.id);toast(b.name+' deleted','Undo',()=>{bagLive=b;bagId=b.id;put('bags',b)})}else{flushBag();bagLive=null;bagId=k;keep('bag',k)}bagSel=-1;suitcase()}});
cs.addEventListener('keydown',e=>{if(!e.target.closest('.bp'))return;const n=+e.target.dataset.n,x=bag().items[n],m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1.5],ArrowDown:[0,1.5]}[e.key];if(!m&&!['Delete','Backspace','r','R','+','=','-'].includes(e.key))return;e.preventDefault();bagSel=n;if(['+','=','-'].includes(e.key)){turn(e.key==='-'?'down':'up');$(`.bp[data-n="${n}"]`)?.focus();return}if(!['Delete','Backspace'].includes(e.key)){mark();bag().free=true}if(m){x.x+=m[0];x.y+=m[1];saveBag()}else if(e.key.toLowerCase()==='r'){x.r+=15;saveBag()}else takeOut(n);suitcase();$(`.bp[data-n="${n}"]`)?.focus()});
$('#bagname').oninput=e=>{bag().name=e.target.value.slice(0,60);saveBag()};
$('#b-look').onclick=()=>{const n=packMany(Object.values(makeLook({t:+$('#m-t').value,occ:ui.mocc||'everyday'})));toast(n?`Added ${n} ${n===1?'piece':'pieces'}.${lacking().length?` You have no ${lackText()} saved yet, so it is not a full outfit.`:''}`:'Those pieces are already packed. Try again for others.')};
$('#b-clear').onclick=()=>{const b=bag(),old=b.items;if(!old.length)return;mark();b.items=[];bagSel=-1;saveBag();suitcase();toast('Suitcase emptied','Undo',()=>{toBag(b.id).items=old;saveBag();suitcase()})};

// ---- outfits made only from what is in this suitcase
let fits=null,fitOcc='';
const packedNow=()=>bag().items.map(x=>byId(x.id)).filter(Boolean);
function makeFits(){const b=bag(),pool=packedNow(),of=k=>pool.filter(SLOTS[k][1]),occ=fitOcc||b.wx?.occ||'everyday',layer=of('outer').length,t=b.wx?.t??(layer?12:23);
  const bases=[...of('dress').map(d=>({dress:d.id})),...of('top').flatMap(a=>of('bottom').map(c=>({top:a.id,bottom:c.id})))],used=new Map(),out=[];
  // each outfit starts from another dress, or top and bottom, and pieces worn less so far go first
  while(bases.length&&out.length<6){const rate=x=>{const p=Object.values(x).map(byId);return p.reduce((s,i)=>s+score(i,{t,occ},p.filter(o=>o!==i))-(used.get(i.id)||0)*4,0)/p.length};
    const best=bases.map((x,n)=>[rate(x),n]).sort((a,c)=>c[0]-a[0])[0][1],[base]=bases.splice(best,1),look=makeLook({t,occ,used,pool},base);Object.values(look).forEach(i=>used.set(i,(used.get(i)||0)+1));out.push(look)}
  fits={bag:b.id,occ,list:out}}
function drawFits(){const its=packedNow(),h=k=>its.some(SLOTS[k][1]),can=h('dress')||h('top')&&h('bottom'),b=bag(),occ=fitOcc||b.wx?.occ||'everyday';if(fits&&(fits.bag!==b.id||fits.list.some(l=>Object.values(l).some(i=>!its.some(x=>x.id===i)))))fits=null;
  $('#f-occ').innerHTML=Object.entries(OCC).map(([k,n])=>`<button data-focc="${k}" ${press(k,occ)}>${n}</button>`).join('');$('#f-make').disabled=!can;$('#f-make').textContent=fits?'Make new ones':'Make outfits';
  $('#f-note').textContent=!can?`Pack ${h('top')?'bottoms':h('bottom')?'a top':'a top and bottoms'}, or a dress, to make outfits.`:!fits?'Uses only what you packed above.':fits.list.length<6?`${fits.list.length===1?'This is the only outfit':'These are all '+fits.list.length+' outfits'} your packed tops, bottoms and dresses can make.`:'Each one uses a different top and bottom, or dress. Pack more for more choice.';
  $('#fits').innerHTML=(fits?.list||[]).map((k,n)=>`<div class="card" data-fit="${n}"><div class="board wall">${board(k,'data-fo')}</div><div class="btns"><button class="link" data-ft="save">Save look</button><button class="link" data-ft="wear">Wore this</button></div></div>`).join('')}
function drawPacked(){const b=bag(),l=b.items.map((x,n)=>({n,i:byId(x.id)})).filter(r=>r.i);$('#packed').innerHTML=Object.entries(CATS).map(([c,v])=>{const x=l.filter(r=>r.i.cat===c);return x.length?`<div class="pk"><h3>${v.n} <small>${x.length}</small></h3><div class="pks">${x.map(({n,i})=>`<div class="pkt"><button class="wall" data-po="${esc(i.id)}" aria-label="${esc(i.name)}"><img src="${esc(src(i))}" alt=""></button><small>${esc(i.name)}</small><button class="link" data-pr="${esc(i.id)}" aria-label="Take out ${esc(i.name)}">Take out</button></div>`).join('')}</div></div>`:''}).join('')||'<p class="note">Nothing packed yet.</p>'}
$('#f-make').onclick=()=>{makeFits();drawFits()};
$('#b-spread').onclick=()=>{const b=bag();if(!b.items.length)return;mark();b.free=false;spread(b);bagSel=-1;saveBag();suitcase()};

/* ---------- weather: Open-Meteo, in the browser, no key ---------- */
// Days are plain YYYY-MM-DD text everywhere here. dayNo turns one into a day count without any time zone.
const dayNo=s=>{const[y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)/864e5},dayText=n=>new Date(n*864e5).toISOString().slice(0,10),addDays=(s,n)=>dayText(dayNo(s)+n);
const todayIn=tz=>{try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:tz||undefined,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return`${p.year}-${p.month}-${p.day}`}catch{return iso()}};
// the same calendar day n years earlier. Feb 29 becomes Feb 28 in a year without one
const yearsBack=(s,n)=>{const y=+s.slice(0,4)-n,leap=y%4===0&&(y%100!==0||y%400===0);return y+(s.slice(4)==='-02-29'&&!leap?'-02-28':s.slice(4))};
const HOUR=36e5,MONTH=720*HOUR,SKY=[[0,'Clear'],[1,'Mostly clear'],[2,'Partly cloudy'],[3,'Cloudy'],[48,'Fog',45],[57,'Drizzle',51],[67,'Rain',61],[77,'Snow',71],[82,'Showers',80],[86,'Snow showers',85],[99,'Thunderstorm',95]];
const sky=c=>c==null?'':SKY.find(([to,,from=to])=>c>=from&&c<=to)?.[1]||'';
async function get(u){let r,o;try{r=await fetch(u,{signal:AbortSignal.timeout(12000)})}catch{throw Error(navigator.onLine===false?'You are offline':'The weather service could not be reached')}
  try{o=await r.json()}catch{}if(o?.error||!r.ok||!o)throw Error(o?.reason||'The weather service is not answering');return o}
// replies are kept in this browser (key pend:wx) by place and dates. Full or blocked storage only means asking again.
const wxBox=load('wx',{});
function wxKeep(k,d){wxBox[k]={at:Date.now(),d};const old=Object.keys(wxBox).sort((a,b)=>wxBox[b].at-wxBox[a].at);for(const x of old)if(Date.now()-wxBox[x].at>MONTH)delete wxBox[x];for(const x of old.slice(80))delete wxBox[x];
  try{localStorage.setItem('pend:wx',JSON.stringify(wxBox))}catch{for(const x of old.slice(12))delete wxBox[x];try{localStorage.setItem('pend:wx',JSON.stringify(wxBox))}catch{}}return wxBox[k]}
const coord=c=>`latitude=${c.lat}&longitude=${c.lon}`;
// gives {at,d}, plus err when the request failed and an older reply had to do
async function reply(k,url,good){const c=wxBox[k];if(c&&good(c))return c;try{return wxKeep(k,await get(url))}catch(e){if(c)return{...c,err:e.message};throw e}}
const forecast=(c,force)=>reply('f '+coord(c),`https://api.open-meteo.com/v1/forecast?${coord(c)}&current=temperature_2m,apparent_temperature,weather_code,precipitation,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&timezone=auto&forecast_days=16&past_days=7`,
  r=>!force&&Date.now()-r.at<HOUR&&r.d.daily.time[7]===todayIn(c.tz));
// past days do not change, so they keep for 30 days, unless some were still missing
const archive=(c,a,b)=>reply(`a ${coord(c)} ${a} ${b}`,`https://archive-api.open-meteo.com/v1/archive?${coord(c)}&start_date=${a}&end_date=${b}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`,
  r=>Date.now()-r.at<(r.d.daily.temperature_2m_max.includes(null)?HOUR:MONTH));
const wetDay=(pop,mm)=>(pop??0)>=50||(mm??0)>=1;
// one day out of a reply, found by its date text. null when that day has no temperatures
function readDay(d,date){const i=d.daily.time.indexOf(date),v=k=>i<0?null:d.daily[k]?.[i]??null,hi=v('temperature_2m_max'),lo=v('temperature_2m_min');
  return hi==null||lo==null?null:{hi,lo,fhi:v('apparent_temperature_max'),flo:v('apparent_temperature_min'),code:v('weather_code'),pop:v('precipitation_probability_max'),mm:v('precipitation_sum')}}
const mean=l=>l.reduce((a,b)=>a+b,0)/l.length;
function fromYears(l){const rain=l.filter(x=>x.mm!=null),wet=rain.filter(x=>x.mm>=1),pop=rain.length?wet.length/rain.length*100:null,same=pop>=50?wet:l.filter(x=>!(x.mm>=1)),n={};
  // the usual sky among the years that agree with the rain chance
  for(const x of same)if(x.code!=null){const k=sky(x.code);(n[k]??=[]).push(x.code)}const code=Object.values(n).sort((a,b)=>b.length-a.length||a[0]-b[0])[0]?.[0]??null;
  return{hi:mean(l.map(x=>x.hi)),lo:mean(l.map(x=>x.lo)),pop,mm:null,code,wet:wetDay(pop,null),src:'Predicted'}}
// Every day picks its own source. Gives the weather now, the days that were found by date, and what went wrong.
async function weather(c,dates,force){const out={days:{},errs:[],at:0},now=dayNo(todayIn(c.tz)),far=s=>dayNo(s)-now,note=(r,l)=>{if(r.err)out.errs.push(r.err);return r};
  const late=dates.filter(s=>far(s)>15),early=dates.filter(s=>far(s)<-7),near=dates.filter(s=>far(s)>=-7&&far(s)<=15);
  const jobs=[(async()=>{const r=note(await forecast(c,force)),first=dayNo(r.d.daily.time[7]);out.at=r.at;c.tz||=r.d.timezone;out.now={at:r.at,t:r.d.current?.temperature_2m??null,feels:r.d.current?.apparent_temperature??null,code:r.d.current?.weather_code??null};
    for(const s of near){const x=readDay(r.d,s);if(!x)continue;const past=dayNo(s)<first;if(past)x.pop=null;out.days[s]={...x,wet:wetDay(x.pop,x.mm),src:past?'Recorded':'Forecast'}}})()];
  if(early.length)jobs.push((async()=>{const r=note(await archive(c,early[0],early.at(-1)));for(const s of early){const x=readDay(r.d,s);if(x)out.days[s]={...x,wet:wetDay(null,x.mm),src:'Recorded'}}})());
  if(late.length)jobs.push((async()=>{let n=1;while(far(yearsBack(late.at(-1),n))>-8)n++; // the latest five years that are already over
    const rs=await Promise.all([0,1,2,3,4].map(async y=>[y,note(await archive(c,yearsBack(late[0],n+y),yearsBack(late.at(-1),n+y)))]));
    for(const s of late){const l=rs.map(([y,r])=>readDay(r.d,yearsBack(s,n+y))).filter(Boolean);if(l.length)out.days[s]=fromYears(l)}})());
  for(const r of await Promise.allSettled(jobs))if(r.status==='rejected')out.errs.push(r.reason?.message||'The weather could not be read');
  out.errs=[...new Set(out.errs)];return out}

/* ---------- city search ---------- */
const LOST='City not found, check the spelling',bare=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim(),han=s=>/\p{Script=Han}/u.test(s);
const cityName=c=>[...new Set([c.name,c.region,c.country].filter(Boolean))].join(', ');
async function findCity(q){const r=(await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=${han(q)?'zh':'en'}&format=json`)).results||[],seen=new Set();
  return r.map(g=>({name:g.name,region:g.admin1||'',country:g.country||'',lat:g.latitude,lon:g.longitude,tz:g.timezone||'',pop:g.population||0})).sort((a,b)=>b.pop-a.pop).filter(c=>!seen.has(cityName(c))&&seen.add(cityName(c)))}
// Without a choice: the biggest place of exactly that name, or one the search knows under another name (NYC). A name that only begins the same is another city.
function bestCity(q,l){const n=bare(q.split(/[,，]/)[0]);return l.find(c=>bare(c.name)===n)||(l.some(c=>bare(c.name).startsWith(n))?null:l[0]||null)}
let sugs=[],sugOn=-1,picked=null,askNo=0,askT;
function drawSugs(msg=''){const i=$('#t-place'),u=$('#t-sug');u.hidden=!sugs.length&&!msg;$('#t-sugm').textContent=msg;$('#t-sugm').hidden=!msg;u.innerHTML=sugs.map((c,j)=>`<li role="option" id="sug${j}" data-sug="${j}" aria-selected="${j===sugOn}">${esc(cityName(c))}</li>`).join('');u.hidden=!sugs.length;i.setAttribute('aria-expanded',!!sugs.length);if(sugOn>=0)i.setAttribute('aria-activedescendant','sug'+sugOn);else i.removeAttribute('aria-activedescendant')}
const shutSugs=()=>{askNo++;clearTimeout(askT);sugs=[];sugOn=-1;drawSugs()};
function choose(c){shutSugs();picked=c;$('#t-place').value=cityName(c)}
$('#t-place').addEventListener('input',e=>{if(e.isComposing)return;typed()});$('#t-place').addEventListener('compositionend',()=>typed());
function typed(){const q=$('#t-place').value.trim(),no=++askNo;picked=null;clearTimeout(askT);if([...q].length<2){sugs=[];sugOn=-1;return drawSugs()}
  askT=setTimeout(async()=>{let l=[],msg='';try{l=await findCity(q);if(!l.length)msg=LOST}catch{msg='City search is not available right now'}if(no!==askNo)return;sugs=l;sugOn=-1;drawSugs(msg)},300)}
$('#t-place').addEventListener('keydown',e=>{if(e.isComposing||!sugs.length)return;const d={ArrowDown:1,ArrowUp:-1}[e.key];if(d){e.preventDefault();sugOn=sugOn<0?(d>0?0:sugs.length-1):(sugOn+d+sugs.length)%sugs.length;drawSugs()}else if(e.key==='Enter'&&sugOn>=0){e.preventDefault();choose(sugs[sugOn])}else if(e.key==='Escape'){e.preventDefault();shutSugs()}});
$('#t-sug').addEventListener('pointerdown',e=>e.preventDefault());$('#t-sug').addEventListener('click',e=>{const b=e.target.closest('[data-sug]');if(b)choose(sugs[b.dataset.sug])});
$('#t-place').addEventListener('blur',()=>{if(sugs.length||$('#t-sugm').textContent)shutSugs()});

/* ---------- trips ---------- */
let trip=null,busy=false,loadNo=0,wxBusy=false,unsaved=false;
let tocc='everyday';const drawOcc=()=>$('#t-occ').innerHTML=Object.entries(OCC).map(([k,n])=>`<button type="button" data-tocc="${k}" ${press(k,tocc)}>${n}</button>`).join('');drawOcc();$('#t-occ').onclick=e=>{const b=e.target.closest('[data-tocc]');if(b){tocc=b.dataset.tocc;drawOcc()}};
const known=d=>d.hi!=null&&d.lo!=null,styleOf=name=>STYLE[Object.keys(STYLE).find(c=>c.toLowerCase()===String(name||'').trim().toLowerCase().split(',')[0].trim())];
// what a day asks for: how warm it feels, how cold its morning and evening get, and rain. A day without weather borrows from the nearest one that has it.
function needs(t,j){const d=t.days.map((d,k)=>[Math.abs(k-j),d]).filter(x=>known(x[1])).sort((a,b)=>a[0]-b[0])[0]?.[1];if(!d)return null;const hi=d.fhi??d.hi,lo=d.flo??d.lo;return{t:(hi*2+lo)/3,lo,wet:!!d.wet,occ:t.occ==='everyday'&&j===t.days.length-1&&t.days.length>2?'party':t.occ,subs:t.subs}}
const needKey=o=>[needWarm(o.t),o.lo<14,o.lo<5,o.wet].join();
// all: restyle every day. Otherwise only days I have not touched, and only when their weather now asks for something else, so packing stays put.
function dress(t,all){const used=new Map(),count=l=>Object.values(l||{}).forEach(i=>used.set(i,(used.get(i)||0)+1)),todo=[];
  t.days.forEach((d,j)=>{const o=needs(t,j),k=o&&needKey(o);if(o&&(all||!d.look||(!d.edited&&d.key!==k)))todo.push([d,o,k]);else count(d.look)});
  for(const[d,o,k]of todo){d.look=makeLook({...o,used});d.key=k;d.edited=false;count(d.look)}return t}
const advice=l=>{const days=l.filter(known);if(!days.length)return[];const hi=Math.max(...days.map(d=>d.hi)),lo=Math.min(...days.map(d=>d.lo)),wet=days.filter(d=>d.wet).length;return[hi>=26?'Hot days, so light fabrics and something to cover your shoulders.':hi>=18?'Mild days, so single layers with a jacket nearby.':hi>=9?'Cool days, so knits under a jacket.':'Cold days, so warm knits under your heaviest layer.',days.some(d=>d.lo<d.hi-9)?'Evenings are much cooler than afternoons.':'',wet?`Rain on ${wet} of ${days.length} days, so closed shoes.`:'Mostly dry, so any shoes work.'].filter(Boolean)};
const tripDates=t=>t.days.map((_,j)=>addDays(t.from,j)),WX=['hi','lo','fhi','flo','code','pop','mm','wet','src'];
// Fetch and fit the weather into a trip. What cannot be fetched keeps its last saved weather.
async function refresh(t,force){const no=++loadNo;wxBusy=true;t.err='';trips();let w,lost='';
  try{if(!t.city){const c=bestCity(t.place,await findCity(t.place));if(c)t.city=c;else lost=LOST}if(t.city)w=await weather(t.city,tripDates(t),force)}catch(e){lost=e.message}
  if(no!==loadNo||trip!==t)return;wxBusy=false;
  if(w){tripDates(t).forEach((s,j)=>{const n=w.days[s],d=t.days[j];if(!n)return;for(const k of WX)delete d[k];Object.assign(d,n)});if(w.now)t.now=w.now;if(w.at)t.at=w.at;else if(Object.keys(w.days).length)t.at=Date.now();lost=w.errs.join('. ');
    if(Object.keys(w.days).length){dress(t);t.live=true}}
  t.err=lost;if(t.live&&saved.trips.has(t.id)&&!unsaved)saveTrip();trips()}
const saveTrip=()=>{const c=structuredClone(trip);delete c.err;put('trips',c)};
// A trip from before this had built-in averages. They go, its outfits count as mine, and its city is looked up once.
function openTrip(k){trip=structuredClone(k);unsaved=false;if(!trip.live)trip.days=trip.days.map(d=>({look:d.look,edited:true}));trip.old=!k.live;trips();$('#trip').scrollIntoView({behavior:calm.matches?'auto':'smooth'});refresh(trip)}
const MAXDAYS=14;
$('#t-from').onchange=()=>{const f=$('#t-from').value,t=$('#t-to');if(!f)return;t.min=f;t.max=iso(day(f,MAXDAYS-1));if(!t.value||t.value<f||t.value>t.max)t.value=iso(day(f,3))};
$('#tripform').onsubmit=async e=>{e.preventDefault();if(busy)return;const place=$('#t-place').value.trim(),from=$('#t-from').value,to=$('#t-to').value,occ=tocc;if(!place||!from||!to)return;
  const n=Math.max(1,Math.min(MAXDAYS,dayNo(to)-dayNo(from)+1)),had=picked;shutSugs();loadNo++;wxBusy=false;trip=null;busy=true;$('#t-go').disabled=true;$('#trip').innerHTML=`<p class="busy">Checking the weather in ${esc(place)}</p>`;
  let c=had,msg='',l=[];if(!c)try{l=await findCity(place);c=bestCity(place,l);if(!c)msg=LOST}catch(x){msg=x.message+'. Try again in a moment.'}busy=false;$('#t-go').disabled=false;
  if(!c){$('#trip').innerHTML=`<p class="gap pad lackp" role="alert">${esc(msg)}</p>`;if(l.length&&page==='trips'){$('#t-place').focus();sugs=l;sugOn=-1;drawSugs()}return}
  picked=c;$('#t-place').value=cityName(c);const st=styleOf(c.name);unsaved=false;trip={id:uid(),place:cityName(c),city:c,from,occ,subs:st?.subs||[],tips:st?[{tip:st.tip}]:[],days:Array.from({length:n},()=>({})),packed:{}};refresh(trip)};
function gaps(t){const has=(f)=>own().some(f),o=[],days=t.days.filter(known),cold=Math.min(...days.map(d=>d.lo)),hot=Math.max(...days.map(d=>d.hi)),wet=days.some(d=>d.wet);
  if(cold<8&&!has(i=>i.sub==='outerwear'&&i.warm>=3))o.push('a warm coat');if(cold<6&&!has(i=>i.sub==='boots'))o.push('warm boots');if(wet&&!has(i=>/rain|trench|waterproof/i.test(i.name+' '+(i.notes||''))))o.push('a rain jacket or umbrella');if(hot>24&&!has(i=>i.sub==='sandals'))o.push('sandals');if(hot>22&&!has(i=>i.sub==='sun'))o.push('sunscreen');
  o.unshift(...lacking().map(x=>x[0]));for(const s of t.subs||[])for(const c in CATS)if(CATS[c].subs[s]&&!has(i=>i.sub===s))o.push(CATS[c].subs[s].toLowerCase());return[...new Set(o)].slice(0,5)}
const when=at=>{const d=new Date(at);return(iso(d)===iso()?'':d.toLocaleDateString('en-US',{month:'short',day:'numeric'})+', ')+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})};
const clock=tz=>{try{return new Date().toLocaleString('en-US',{timeZone:tz,weekday:'short',hour:'numeric',minute:'2-digit'})}catch{return''}};
setInterval(()=>{const c=$('#t-clock');if(c&&trip?.city)c.textContent=clock(trip.city.tz)},15000);
const rainText=d=>d.pop!=null?`Rain ${Math.round(d.pop)}%`:d.mm!=null&&d.src==='Recorded'?(d.mm>0?`${d.mm<1?'Under 1':Math.round(d.mm)} mm of rain`:'No rain'):'';
function trips(){const t=trip;if(t&&!busy){const looks=t.days.some(d=>d.look),worn=t.days.flatMap(d=>Object.values(d.look||{})),ids=[...new Set([...worn,...Object.keys(t.packed||{}).filter(i=>t.packed[i])])].map(byId).filter(Boolean),g=gaps(t),real=t.days.filter(known),c=t.city,n=t.now,fmt=j=>day(t.from,j).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}),tips=[...(t.tips||[]).filter(x=>x.url||x.tip===styleOf(t.place)?.tip),...advice(t.days).map(tip=>({tip}))],stale=n&&(t.err||Date.now()-n.at>HOUR);
    const msg=t.err===LOST?`${LOST}.`:t.err?(t.at&&real.length?`${t.err}. Showing the last saved weather from ${when(t.at)}.`:`Weather unavailable right now. ${t.err}.`):'';
    const short=s=>day(s).toLocaleDateString('en-US',{month:'short',day:'numeric'}),all=tripDates(t),kinds=[...new Set(real.map(d=>d.src))],one=kinds.length===1,small=n&&[n.t!=null?Math.round(n.t)+'°C':'',stale?'as of '+when(n.at):''].filter(Boolean).join(' ');
    $('#trip').innerHTML=`<section class="wx-head"><div><h2>${esc(c?.name||t.place)}</h2>${c?`<p class="wx-region">${esc([...new Set([c.region,c.country])].filter(x=>x&&x!==c.name).join(', '))}</p>`:''}
  ${n&&n.t!=null?`<div class="wx-now"><b>${F(n.t)}°F</b><p>${esc([sky(n.code),n.feels!=null?`feels like ${F(n.feels)}°F`:''].filter(Boolean).join(', '))}<small>${esc(small)}, <span id="t-clock" aria-live="off">${esc(clock(c?.tz))}</span> local time</small></p></div>`:''}</div>
  ${tips.length?`<div><h3>What suits it</h3><ul class="wx-tips">${tips.map(x=>`<li>${esc(x.tip)}${x.url?` <a href="${esc(x.url)}" target="_blank" rel="noopener">Source</a>`:''}</li>`).join('')}</ul></div>`:''}</section>
  <div class="wx-bar"><h3>${one?kinds[0]:'Weather'}, ${short(all[0])}${all.length>1?' to '+short(all.at(-1)):''}</h3><p class="wx-meta">${wxBusy?'<span>Checking the weather</span>':t.at&&real.length?`<span>Updated ${when(t.at)}</span>`:''}${wxBusy||t.err===LOST?'':`<button type="button" data-t="wx">${msg&&!real.length?'Try again':'Refresh'}</button>`}<a href="https://open-meteo.com/" target="_blank" rel="noopener">Weather data by Open-Meteo</a></p></div>
  ${real.some(d=>d.src==='Predicted')?'<p class="note pad">Predicted from the last 5 years. The real forecast appears about 2 weeks before.</p>':''}${msg&&!wxBusy?`<p class="gap pad lackp" role="alert">${esc(msg)}</p>`:''}${t.old&&looks&&real.length?'<p class="note pad">Your saved outfits are kept as they were. Restyle every day to match them to this weather.</p>':''}
  ${looks&&lacking().length?`<p class="gap pad lackp"><b>These are not full outfits yet.</b> You have no ${esc(lackText())} saved, so each day shows only what you own. ${lacking().map(m=>`<button class="link" data-addto="${m[1]}/${m[2]}">Add ${m[0]}</button>`).join(' ')}</p>`:''}${looks||real.length?`<section class="wx-days">${t.days.map((d,j)=>`<article class="wx-day" data-j="${j}" data-date="${all[j]}"><h4>${fmt(j)}</h4>${!one&&known(d)?`<small>${d.src}</small>`:''}${known(d)?`<div class="wx-temp"><b>${F(d.hi)}°</b><span>${F(d.lo)}°F</span></div><p>${Math.round(d.hi)} / ${Math.round(d.lo)}°C</p><p>${[sky(d.code)||(d.wet?'Rain likely':'Mostly dry'),rainText(d)].filter(Boolean).join('<br>')}</p>`:`<p>${wxBusy?'Checking the weather':'No weather for this day yet'}</p>`}${d.look?`<div class="board wall">${board(d.look)}</div><button class="link" data-t="re">Try another outfit</button>`:''}</article>`).join('')}</section>`:''}
  ${looks?`<div class="pad">${g.length?`<p class="gap"><b>Missing from your closet for this trip:</b> ${esc(g.join(', '))}. <button class="link" data-t="gap">Add one to your wishlist</button></p>`:''}
    <div class="btns"><button class="pill solid" data-t="save">${saved.trips.has(t.id)?'Save changes':'Save trip'}</button><button class="pill" data-t="all">Restyle every day</button><button class="pill" data-t="pack">Pack this</button></div>
  <h2>Packing list</h2><ul class="pack">${ids.sort((a,b)=>Object.keys(CATS).indexOf(a.cat)-Object.keys(CATS).indexOf(b.cat)).map(i=>`<li><label><input type="checkbox" data-pack="${esc(i.id)}" ${t.packed?.[i.id]?'checked':''}><span>${esc(i.name)}</span></label></li>`).join('')}</ul></div>`:''}`}
  const s=[...saved.trips.values()].sort((a,b)=>a.from<b.from?-1:1);$('#savedtrips').innerHTML=s.length?`<h2>Saved trips</h2>${s.map(x=>`<div class="trow" data-trip="${esc(x.id)}"><b>${esc(x.place)}, ${day(x.from).toLocaleDateString('en-US',{month:'short',day:'numeric'})}, ${x.days.length} ${x.days.length===1?'day':'days'}</b><button class="link" data-t="open">Open</button><button class="link" data-t="deltrip">Delete</button></div>`).join('')}`:''}
$('#v-trips').addEventListener('click',e=>{const a=e.target.closest('[data-t]')?.dataset.t,dj=e.target.closest('[data-j]')?.dataset.j,looks=()=>trip.days.flatMap(d=>Object.values(d.look||{}));
  const b=e.target.closest('.wx-day [data-slot]');if(b)return pickSlot(+dj,b.dataset.slot);
  if(a==='wx')refresh(trip,true);
  if(a==='re'){const d=trip.days[dj],used=new Map();looks().forEach(i=>used.set(i,(used.get(i)||0)+1));d.look=makeLook({...(needs(trip,+dj)||{t:18,occ:trip.occ,subs:trip.subs}),used});d.edited=unsaved=true;trips()}
  if(a==='all'){if(!trip.days.some(known))return toast('The weather is needed first. Try again in a moment.');dress(trip,true);trip.old=false;unsaved=true;trips()}if(a==='pack'){newBag(trip.city?.name||trip.place.split(',')[0]);{const w=trip.days.filter(known);bag().wx={occ:trip.occ,...(w.length?{t:Math.round(mean(w.map(d=>(d.hi+d.lo)/2)))}:{})}}packMany([...new Set(looks())]);location.hash='suitcase'}if(a==='save'){saveTrip();unsaved=false;trips();toast('Trip saved')}
  if(a==='gap'){openEdit();$('#e-wish').checked=true}
  const r=e.target.closest('[data-trip]');if(r){const k=saved.trips.get(r.dataset.trip);if(a==='open')openTrip(k);if(a==='deltrip'){del('trips',k.id);toast('Trip deleted','Undo',()=>put('trips',k))}}});
$('#v-trips').addEventListener('change',e=>{const id=e.target.dataset.pack;if(!id)return;trip.packed={...trip.packed,[id]:e.target.checked};if(saved.trips.has(trip.id))saveTrip()});
function pickSlot(j,k){const d=$('#d-pick');d.innerHTML=`<div class="ehead"><h2>Swap ${SLOTS[k][0].toLowerCase()}</h2><button class="x" data-close aria-label="Close">×</button></div><div class="idx">${own().filter(SLOTS[k][1]).map(i=>`<button class="it ${isHang(i)?'':'shelfy'}" data-p="${esc(i.id)}"><span class="pic wall"><img src="${esc(src(i))}" alt=""></span><b>${esc(i.name)}</b></button>`).join('')}</div>`;d.onclick=e=>{const p=e.target.closest('[data-p]');if(p){const o=trip.days[j];o.look={...o.look,[k]:p.dataset.p};o.edited=unsaved=true;d.close();trips()}};d.showModal()}

/* ---------- stats ---------- */
function stats(){if(!loaded){$('#stats').innerHTML=opening();return}const l=own(),clo=l.filter(i=>!beauty(i)),num=f=>l.filter(f).length;if(!l.length){$('#stats').innerHTML='<div class="empty"><b>Nothing to count yet</b></div>';return}
  const sea=SEASONS.map(s=>[s,clo.filter(i=>(i.seasons||[]).includes(s)).length]),sm=Math.max(...sea.map(x=>x[1]),1);
  const now=new Date(),months=Array.from({length:12},(_,k)=>new Date(now.getFullYear(),now.getMonth()-11+k,1)).map(m=>{const k=iso(m).slice(0,7);return[m,l.reduce((a,i)=>a+(i.log||[]).filter(x=>x.startsWith(k)).length,0)]}),mm=Math.max(...months.map(m=>m[1]),1);
  $('#stats').innerHTML=`<div class="figs"><div><b>${l.length}</b>pieces owned</div><div><b>${num(isHang)}</b>clothing</div><div><b>${num(i=>!isHang(i)&&!beauty(i))}</b>shoes, bags and accessories</div><div><b>${num(beauty)}</b>beauty</div></div>
  <h2>Wear history</h2>${months.some(m=>m[1])?`<div class="months" role="list">${months.map(([m,n])=>`<div role="listitem" aria-label="${m.toLocaleDateString('en-US',{month:'long',year:'numeric'})}: ${n}"><b>${n||''}</b><i style="height:${n/mm*100}%"></i><span>${m.toLocaleDateString('en-US',{month:'short'})}</span></div>`).join('')}</div>`:'<p>Each day you log shows up here, month by month.</p>'}
  <h2>Your clothing colors</h2><div class="spectrum">${l.filter(isHang).sort(colorSort).map(i=>`<button data-id="${esc(i.id)}" style="background:${okHex(i.color)}" aria-label="${esc(i.name)}" title="${esc(i.name)}"></button>`).join('')}</div>
  <div class="cols"><div><h2>Season coverage</h2>${sea.map(([s,n])=>`<button class="barr sea" data-sea="${s}"><span>${cap(s)}<i style="width:${n/sm*100}%"></i></span><b>${n}</b></button>`).join('')}</div></div>`}
$('#stats').onclick=e=>{const b=e.target.closest('[data-id]');if(b)openItem(b.dataset.id);const s=e.target.closest('[data-sea]');if(s){ui.season=s.dataset.sea;keep('ui',ui);location.hash='closet'}};

/* ---------- pages ---------- */
let page='closet',back=false;
function route(){const h=location.hash.slice(1)||'closet',[a,b]=h.split('-');page=['mixer','suitcase','trips','stats'].includes(h)?h:'closet';if(page==='closet'){cat=CATS[a]?a:'';sub=cat&&CATS[a].subs[b]?b:''}render();if(!(page==='closet'&&sub))scrollTo(0,0);else jump(sub,false)}
function render(){document.documentElement.dataset.t=THEMES[ui.theme]?ui.theme:'noir';if(!L[ui.layout])ui.layout='rail';
  for(const p of['closet','mixer','suitcase','trips','stats'])$('#v-'+p).hidden=p!==page;$$('#nav a').forEach(a=>a.hash==='#'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  $('#themes').innerHTML=Object.entries(THEMES).map(([k,n])=>`<button data-theme-id="${k}" ${press(k,ui.theme)}>${n}</button>`).join('');$('#foot').hidden=page!=='closet';
  tabs();if(page==='closet')closet();tabs();closetTools();if(page==='suitcase')suitcase();if(page==='mixer'){mixer();looksList()}if(page==='trips'){if(!busy)trips()}if(page==='stats')stats()}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){const h=g.dataset.go.replace(/\/$/,'').replace('/','-')||'closet';if(h==='closet'&&(cat||sub))back=true;if(location.hash.slice(1)===h||(!location.hash&&h==='closet'))scrollTo({top:0,behavior:calm.matches?'auto':'smooth'});location.hash=h};const jb=e.target.closest('[data-jump]');if(jb)jump(jb.dataset.jump);const s=e.target.closest('[data-season]');if(s)setUI({season:s.dataset.season});
  const l=e.target.closest('[data-layout]');if(l){const y=scrollY;setUI({layout:l.dataset.layout});scrollTo(0,y)}const t=e.target.closest('[data-theme-id]');if(t){setUI({theme:t.dataset.themeId})}});
$('#t-from').value=iso(day(iso(),7));$('#t-from').onchange();
addEventListener('hashchange',route);
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(ui.layout==='flatlay')sceneKey='';render();stack()},200)});
linkKey();route();connect();
}
