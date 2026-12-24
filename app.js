'use strict';
const $=id=>document.getElementById(id),token=document.querySelector('meta[name=session]').content;
let docs=[],pages=[],selected=-1,history=[],future=[],busy=false,drag=-1,previewKey='',lastPages=null,lastBusy=null;
function status(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error)}
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
function previewSize(){return document.querySelector('main').dataset.mode==='focus'&&['150','200'].includes($('stage-zoom').value)?'detail':'large'}
function url(p,size='small'){return '/preview/'+p.id+'/'+p.page+'/'+size}
async function api(path,body='',headers={}){
 const r=await fetch(path,{method:'POST',headers:{'X-Belge-Token':token,...headers},body});
 if(!r.ok){let message='İşlem başarısız.';try{message=(await r.json()).error||message}catch{}throw Error(message)}
 return r;
}
function remember(){future=[];history.push({pages:pages.slice(),selected});if(history.length>30)history.shift()}
function set(next,index){remember();pages=next;selected=pages.length?Math.max(0,Math.min(index,pages.length-1)):-1;render()}
function modify(fn){if(busy||selected<0)return;fn()}
function move(from,to){if(from===to||from<0||to<0||from>=pages.length||to>=pages.length)return;const next=pages.slice();next.splice(to,0,next.splice(from,1)[0]);set(next,to)}
function select(i,focus=false){selected=i;render();if(focus)$('pages').children[i]?.focus({preventScroll:true})}
function render(){
 $('count').textContent=pages.length;$('selection').textContent=selected>=0?'Sayfa '+(selected+1)+' / '+pages.length:'Sayfa seçilmedi';
 $('empty').hidden=pages.length>0;
 $('batch').disabled=$('review').disabled=busy||!pages.length;
 $('export').disabled=busy||!pages.length;$('clear').disabled=busy;$('add').disabled=busy;$('empty-add').disabled=busy;$('sample').disabled=busy;
 $('undo').disabled=busy||!history.length;$('redo').disabled=busy||!future.length;$('prev-page').disabled=busy||selected<=0;$('next-page').disabled=busy||selected<0||selected>=pages.length-1;$('inspect').disabled=busy||selected<0;$('source-stats').textContent=docs.length+' kaynak · '+docs.reduce((n,d)=>n+d.pages,0)+' kaynak sayfa';
 for(const id of ['rotate','remove','duplicate'])$(id).disabled=busy||selected<0||(id==='duplicate'&&pages.length>=200);
 $('left').disabled=busy||selected<=0;$('right').disabled=busy||selected<0||selected===pages.length-1;
 $('sources').replaceChildren();
 for(const d of docs){
  const card=el('div',undefined,'source');card.append(el('b',d.name),el('small',d.pages+' sayfa · '+(d.bytes/1024).toFixed(1)+' KiB'));
  const b=el('button','Tüm sayfaları ekle');b.disabled=busy||pages.length+d.pages>200;b.onclick=()=>append(d);card.append(b);const r=el('button','Sayfa seç…');r.disabled=busy||pages.length>=200;r.onclick=()=>openRange(d);card.append(r);$('sources').append(card);
 }
 // Reuse already-rendered thumbnail DOM on selection only where possible.
 const container=$('pages');if(lastPages!==pages||lastBusy!==busy){lastPages=pages;lastBusy=busy;container.replaceChildren();
 for(let i=0;i<pages.length;i++){
  const p=pages[i],d=docs.find(x=>x.id===p.id),b=el('button',undefined,'tile');b.type='button';b.draggable=!busy;b.setAttribute('aria-pressed',String(i===selected));b.setAttribute('aria-label','Çıktı sayfası '+(i+1)+', '+d.name+', kaynak '+(p.page+1));
  const t=el('span',undefined,'thumb'),img=el('img');img.alt='';img.loading='lazy';img.src=url(p);img.className='rot'+p.rotation;t.append(img);
  const meta=el('span',undefined,'tile-meta');meta.append(el('span',(i+1).toString().padStart(2,'0')),el('span',(p.page+1)+'. sayfa'));b.append(t,el('span',d.name,'tile-name'),meta);
  b.onclick=()=>{if(!busy)select(i,true)};
  b.ondragstart=e=>{drag=i;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','belge-page')};b.ondragend=()=>{drag=-1;b.classList.remove('drag-over')};
  b.ondragover=e=>{if(drag>=0){e.preventDefault();b.classList.add('drag-over')}};b.ondragleave=()=>b.classList.remove('drag-over');b.ondrop=e=>{e.preventDefault();if(drag>=0&&!busy)move(drag,i);drag=-1;b.classList.remove('drag-over')};
  container.append(b);
 }}else{[...container.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)))}
 $('stage-prev').disabled=busy||selected<=0;$('stage-next').disabled=busy||selected<0||selected>=pages.length-1;$('stage-position').textContent=selected>=0?(selected+1)+' / '+pages.length:'—';$('stage-name').textContent=selected>=0?docs.find(d=>d.id===pages[selected].id).name:'Sayfa inceleme';
 const p=pages[selected],img=$('large');img.hidden=!p;$('preview-empty').hidden=!!p;
 if(p){const d=docs.find(x=>x.id===p.id),key=url(p,previewSize());if(key!==previewKey){previewKey=key;img.hidden=true;$('preview-empty').hidden=false;$('preview-empty').textContent='Önizleme hazırlanıyor…';img.src=key}else if(!img.complete||!img.naturalWidth){img.hidden=true;$('preview-empty').hidden=false}img.className='rot'+p.rotation;$('preview-title').textContent=d.name;$('preview-sub').textContent='Çıktı sayfası '+(selected+1);$('source-page').textContent=p.page+1;$('angle').textContent=p.rotation+'°'}
 else{$('preview-empty').textContent='Sayfa seçilmedi';$('preview-title').textContent='Önizleme';$('preview-sub').textContent='Bir sayfa seç.';$('source-page').textContent=$('angle').textContent='—'}
}
function append(d){if(pages.length+d.pages>200)throw Error('Çıktı en fazla 200 sayfa.');set([...pages,...Array.from({length:d.pages},(_,i)=>({id:d.id,page:i,rotation:0}))],pages.length)}
async function operation(fn){if(busy)return;busy=true;render();try{await fn()}catch(e){status(e.message,true)}finally{busy=false;render()}}
async function upload(file,name){const d=await (await api('/api/add',file,{'Content-Type':'application/pdf','X-Belge-Name':encodeURIComponent(name)})).json();docs.push(d);if(pages.length+d.pages<=200)append(d);status(d.name+' eklendi.')}
$('add').onclick=$('empty-add').onclick=()=>$('files').click();
$('files').onchange=()=>{const files=[...$('files').files];$('files').value='';operation(async()=>{for(const f of files){if(f.size>32*1024*1024)throw Error('Dosya en fazla 32 MiB.');await upload(f,f.name)}})};
$('left').onclick=()=>modify(()=>move(selected,selected-1));$('right').onclick=()=>modify(()=>move(selected,selected+1));
$('rotate').onclick=()=>modify(()=>set(pages.map((p,i)=>i===selected?{...p,rotation:(p.rotation+90)%360}:p),selected));
$('duplicate').onclick=()=>modify(()=>{if(pages.length>=200)return;const n=pages.slice();n.splice(selected+1,0,{...pages[selected]});set(n,selected+1)});
$('remove').onclick=()=>modify(()=>set(pages.filter((_,i)=>i!==selected),selected));
$('undo').onclick=()=>{if(busy)return;const h=history.pop();if(h){future.push({pages:pages.slice(),selected});pages=h.pages;selected=h.selected;render()}};
$('clear').onclick=()=>{if(!confirm('Bu oturumdaki kaynaklar ve düzenleme planı silinsin mi?'))return;operation(async()=>{await api('/api/clear');docs=[];pages=[];history=[];future=[];selected=-1;previewKey='';$('large').removeAttribute('src');status('Oturum temizlendi.')})};
$('export').onclick=()=>operation(async()=>{status('PDF hazırlanıyor…');const res=await api('/api/export',JSON.stringify(pages),{'Content-Type':'application/json'}),blob=await res.blob(),u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download='belge.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);status(pages.length+' sayfalık yeni PDF oluşturuldu.')});
$('sample').onclick=()=>operation(async()=>{for(const name of ['ornek-dosya.pdf','ornek-ek.pdf']){const r=await fetch('/sample/'+name);if(!r.ok)throw Error('Örnek dosya bulunamadı.');await upload(await r.blob(),name)}status('Kurgusal örnek belgeler açıldı.')});
$('redo').onclick=()=>{if(busy)return;const h=future.pop();if(h){history.push({pages:pages.slice(),selected});pages=h.pages;selected=h.selected;render()}};
operation(async()=>{const r=await api('/api/list');docs=await r.json();pages=docs.flatMap(d=>Array.from({length:d.pages},(_,i)=>({id:d.id,page:i,rotation:0})));selected=pages.length?0:-1;if(docs.length)status('Bellekteki kaynaklar yeniden açıldı. Önceki düzenleme planı yüklenmedi.')});

$('large').onload=()=>{if(pages[selected]&&$('large').getAttribute('src')===url(pages[selected],previewSize())){$('large').hidden=false;$('preview-empty').hidden=true}};
$('large').onerror=()=>{$('large').hidden=true;$('preview-empty').hidden=false;$('preview-empty').textContent='Önizleme alınamadı.'};

$('batch').onclick=()=>{if(busy||!pages.length)return;$('batch-range').value=String(selected+1);$('batch-status').textContent='';$('batch-dialog').showModal();$('batch-range').focus()};
$('batch-close').onclick=()=>$('batch-dialog').close();
$('batch-apply').onclick=()=>{try{
 if(busy)return;
 const next=BelgeRange.editOutput(pages,$('batch-range').value,$('batch-action').value);
 set(next,0);$('batch-dialog').close();status('Toplu işlem uygulandı. Geri alınabilir.');
 }catch(e){$('batch-status').textContent=e.message}};
$('review').onclick=()=>{if(busy||!pages.length)return;
 const r=BelgeRange.review(pages);
 for(const k of ['pages','sources','duplicates','rotated'])$('review-'+k).textContent=r[k];
 $('coverage-map').replaceChildren();
 for(const c of BelgeRange.coverage(docs,pages)){
  const d=docs.find(d=>d.id===c.id),block=el('div',undefined,'coverage-source'),heading=el('div',undefined,'coverage-heading');
  heading.append(el('strong',d.name),el('small',c.used+' / '+c.total+' dahil'));
  block.append(heading);
  const grid=el('div',undefined,'coverage-grid'),missing=new Set(c.missing),repeated=new Map(c.repeated.map(r=>[r.page,r.count]));
  for(let i=1;i<=c.total;i++){
   const count=repeated.get(i)||1,unused=missing.has(i);
   const cell=el('button',String(i),unused?'coverage-missing':count>1?'coverage-repeat':'coverage-used');
   cell.type='button';cell.disabled=unused;
   cell.setAttribute('aria-label',d.name+' / '+i+' / '+(unused?'Haric':count+' kopya'));
   if(!unused)cell.onclick=()=>{$('review-dialog').close();select(pages.findIndex(p=>p.id===c.id&&p.page===i-1),true)};
   grid.append(cell);
  }
  block.append(grid);$('coverage-map').append(block);
 }
 $('review-list').replaceChildren();
 for(const p of pages){const d=docs.find(x=>x.id===p.id);$('review-list').append(el('li',d.name+' · '+(p.page+1)+'. kaynak sayfa · +'+p.rotation+'°'))}
 $('review-dialog').showModal();
};
$('review-close').onclick=()=>$('review-dialog').close();
$('review-export').onclick=()=>{$('review-dialog').close();$('export').click()};
let rangeSource=null;
function openRange(d){rangeSource=d;$('range-source').textContent=d.name+' · '+d.pages+' sayfa';$('range-input').value='1-'+d.pages;$('range-status').textContent='';$('range-dialog').showModal();$('range-input').focus()}
$('range-close').onclick=()=>$('range-dialog').close();
$('range-add').onclick=()=>{
 try{
 if(!rangeSource||busy)return;
 const nums=BelgeRange.parse($('range-input').value,rangeSource.pages,200-pages.length);
 const next=nums.map(page=>({id:rangeSource.id,page,rotation:0}));
 set([...pages,...next],pages.length);$('range-dialog').close();status(nums.length+' sayfa eklendi.');
 }catch(e){$('range-status').textContent=e.message}
};
$('prev-page').onclick=()=>modify(()=>select(selected-1));
$('next-page').onclick=()=>modify(()=>select(selected+1));
$('inspect').onclick=()=>{const p=pages[selected];if(!p)return;$('inspect-img').src=url(p,'detail');$('inspect-img').className='rot'+p.rotation;$('inspect-dialog').showModal()};
$('inspect-close').onclick=()=>$('inspect-dialog').close();
$('inspect-dialog').addEventListener('close',()=>$('inspect-img').removeAttribute('src'));
$('density').onchange=()=>$('pages').dataset.density=$('density').value;
const root=document.documentElement;
let dark=false;try{dark=localStorage.getItem('belge-theme')==='dark'}catch{}
function theme(){root.dataset.theme=dark?'dark':'light';$('theme').setAttribute('aria-pressed',String(dark));$('theme').textContent=dark?'☀ Açık':'◐ Koyu'}
$('theme').onclick=()=>{dark=!dark;theme();try{localStorage.setItem('belge-theme',dark?'dark':'light')}catch{}};
theme();
document.addEventListener('keydown',e=>{
 if(busy||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable]'))return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();return}
 if(e.ctrlKey||e.metaKey||e.altKey||selected<0)return;
 if(e.target.closest('.tile')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const step=e.key==='ArrowLeft'?-1:1;const i=Math.max(0,Math.min(pages.length-1,selected+step));if(e.shiftKey){move(selected,i);$('pages').children[selected]?.focus()}else select(i,true)}
});

function setMode(mode){
 const focus=mode==='focus';
 document.querySelector('main').dataset.mode=mode;
 $('focus-stage').hidden=!focus;
 $('grid-mode').setAttribute('aria-pressed',String(!focus));$('focus-mode').setAttribute('aria-pressed',String(focus));
 (focus?$('stage-viewport'):$('preview-home')).append($('preview'));
 $('density').disabled=focus;render();
 if(focus&&selected>=0){const strip=$('pages'),tile=strip.children[selected];if(tile){const a=strip.getBoundingClientRect(),b=tile.getBoundingClientRect();if(b.left<a.left)strip.scrollLeft+=b.left-a.left;else if(b.right>a.right)strip.scrollLeft+=b.right-a.right}}
}
$('grid-mode').onclick=()=>setMode('grid');
$('focus-mode').onclick=()=>setMode('focus');
$('stage-prev').onclick=()=>modify(()=>select(selected-1));
$('stage-next').onclick=()=>modify(()=>select(selected+1));
$('stage-zoom').onchange=()=>{$('stage-viewport').dataset.zoom=$('stage-zoom').value;$('stage-viewport').scrollTop=0;$('stage-viewport').scrollLeft=0;render()};
const palette=[
 ['PDF ekle','Kaynak dosya','add','＋'],['PDF oluştur','Çıktıyı indir','export','↓'],
 ['Sayfayı döndür','90 derece','rotate','↻'],['Sayfayı çoğalt','Kopya oluştur','duplicate','⊕'],
 ['Sayfayı çıkar','Çıktıdan kaldır','remove','−'],['Geri al','Ctrl / ⌘ Z','undo','↶'],
 ['Yinele','Ctrl / ⌘ Shift Z','redo','↷'],['Odak görünümü','Büyük sayfa ve film şeridi','focus-mode','▯'],
 ['Sayfa düzeni','Tüm çıktı sayfalarını gör','grid-mode','▦'],['Temayı değiştir','Açık / koyu','theme','◐'],
 ['Büyük incele','Seçili sayfayı aç','inspect','□']
];
let commandIndex=0,matching=[];
function drawCommands(reset=false){
 const q=$('command-query').value.trim().toLocaleLowerCase('tr');
 matching=palette.filter(([title,detail,id])=>!$(id).disabled&&(title+' '+detail).toLocaleLowerCase('tr').includes(q));
 if(reset)commandIndex=0;commandIndex=Math.max(0,Math.min(commandIndex,matching.length-1));
 $('command-list').replaceChildren();
 for(let i=0;i<matching.length;i++){
  const [title,detail,id,mark]=matching[i],b=el('button',undefined,'command-row');
  b.setAttribute('aria-current',String(i===commandIndex));
  b.append(el('span',mark,'command-icon'),el('span',title,'command-title'),el('span',detail,'command-detail'));
  b.onclick=()=>executeCommand(id);$('command-list').append(b);
 }
 if(!matching.length)$('command-list').append(el('p','Uygun komut yok.','muted'));
}
function executeCommand(id){$('command-dialog').close();$(id).click()}
function openCommands(){if(busy||document.querySelector('dialog[open]'))return;$('command-query').value='';drawCommands(true);$('command-dialog').showModal();$('command-query').focus()}
$('commands').onclick=openCommands;$('command-close').onclick=()=>$('command-dialog').close();
$('command-query').oninput=()=>drawCommands(true);
$('command-query').onkeydown=e=>{
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();commandIndex+=e.key==='ArrowDown'?1:-1;drawCommands();$('command-list').children[commandIndex]?.scrollIntoView({block:'nearest'})}
 if(e.key==='Enter'&&matching[commandIndex]){e.preventDefault();executeCommand(matching[commandIndex][2])}
};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();openCommands()}});
