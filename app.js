/* Visor estático: las coordenadas se almacenan normalizadas respecto a cada imagen.
   Las filas originales del TXT se conservan, incluidos espacios y saltos. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const book = window.CUADERNO;
const pages = book.pages;
const state = {page:5, zoom:1, rotate:0, pan:false, editing:false, selected:null, hover:null, size:12, overrides:{}};
const STORE='fcp72-c4-vinculos-v1';
try {state.overrides=JSON.parse(localStorage.getItem(STORE)||'{}')||{};} catch {}
const page=()=>pages[state.page-1];
const lineIndices=()=>page().lines.map((s,i)=>s.trim()?i:null).filter(i=>i!==null);
function allRegions(){return {...page().regions,...(state.overrides[state.page]||{})}}
function regionFor(i){const r=allRegions()[i];return r?.boxes?.length?r:null}
function visibleRegion(i){const r=regionFor(i);return r && (r.status!=='suggested'||$('showSuggestions').checked)?r:null}
function say(msg){$('linkStatus').textContent=msg}
function persist(){try{localStorage.setItem(STORE,JSON.stringify(state.overrides))}catch{say('No se pudo guardar en el navegador. Exporta los vínculos JSON.');}}
function setRegion(i,r){(state.overrides[state.page]??={})[i]=r;persist();renderMarkers();updateRowClasses();updateCoverage();}
function thumbIndex(){
 const root=$('thumbs');root.replaceChildren();
 const list=pages.filter(p=>!$('transcribedOnly').checked||p.lines.length);
 $('indexCount').textContent=list.length+'/'+pages.length;
 for(const p of list){
  const el=document.createElement('button');el.className='thumb'+(p.number===state.page?' current':'');
  el.dataset.page=p.number;el.setAttribute('aria-label','Página '+p.number+(p.lines.length?', con transcripción':''));
  if(p.number===state.page)el.setAttribute('aria-current','page');
  const im=new Image();im.loading='lazy';im.src=p.thumb;im.alt='';
  const label=document.createElement('span');label.textContent='Pág. '+p.number;
  if(p.lines.length){const dot=document.createElement('i');dot.className='dot';dot.title='Con transcripción';label.append(dot)}
  el.append(im,label);el.addEventListener('click',()=>go(p.number));root.append(el);
 } 
 scrollThumb();
}
function scrollThumb(){const item=$('thumbs').querySelector('[aria-current=page]');if(item)item.scrollIntoView({block:'nearest',inline:'nearest'});}
function go(n){
 if(!Number.isFinite(n))return;
 state.page=Math.max(1,Math.min(pages.length,Math.round(n)));state.selected=null;state.hover=null;state.zoom=1;state.rotate=0;
 const p=page();$('scan').src=p.image;$('scan').alt='Escaneo original, página '+p.number+' de '+book.title;
 $('openImage').href=p.image;$('pageNumber').value=p.number;$('scanLabel').textContent='Página '+p.number;
 $('prev').disabled=p.number===1;$('next').disabled=p.number===pages.length;
 $('pageStatus').textContent=p.lines.length?'Con transcripción':'Sin transcripción en el TXT';
 $('pageStatus').classList.toggle('has-text',!!p.lines.length);
 $('editor').disabled=!p.lines.length;
 if(!p.lines.length&&state.editing)toggleEditor(false);
 renderText();renderMarkers();updateCoverage();layout(true);
 $('transcription').scrollTop=0;$('transcription').scrollLeft=0;
 for(const t of $('thumbs').children){const current=Number(t.dataset.page)===state.page;t.classList.toggle('current',current);if(current)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current')}
 scrollThumb();say(p.lines.length?'Selecciona una línea para compararla.':'No hay transcripción aportada para esta página.');
}
function renderText(){
 const root=$('transcription');root.replaceChildren();let count=0;
 if(!page().lines.length){const d=document.createElement('p');d.className='empty-note';d.textContent='Esta página no tiene una sección de transcripción en el archivo TXT aportado. El facsímil permanece disponible.';root.append(d)}
 else page().lines.forEach((s,i)=>{
  const row=document.createElement('div');row.className='line';row.dataset.line=i;
  const num=document.createElement('span');num.className='line-num';num.textContent=s.trim()?String(++count).padStart(2,'0'):'';
  const txt=document.createElement('span');txt.className='line-text';txt.textContent=s||' ';
  row.append(num,txt);
  if(s.trim()){
   row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-label','Línea '+count+': '+s.trim());
   row.addEventListener('pointerenter',()=>hover(i));row.addEventListener('pointerleave',()=>hover(null));
   row.addEventListener('click',()=>select(i,'text'));
   row.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(i,'text')}});
  }else row.classList.add('blank');
  root.append(row);
 });
 $('lineCount').textContent=count+' líneas';updateRowClasses();
}
function updateRowClasses(){
 for(const row of $('transcription').querySelectorAll('.line:not(.blank)')){
  const i=Number(row.dataset.line),r=regionFor(i);row.classList.toggle('suggested',r?.status==='suggested');row.classList.toggle('unlinked',!visibleRegion(i));
  row.title=r?.status==='suggested'?'Sugerencia automática: requiere revisión':r?'Vínculo manual':'Sin región vinculada';
 }
 highlight();
}
function renderMarkers(){
 const root=$('markers');root.replaceChildren();
 for(const i of lineIndices()){
  const r=visibleRegion(i);if(!r)continue;
  for(const [k,b] of r.boxes.entries()){
   const btn=document.createElement('button');btn.className='region'+(r.status==='suggested'?' suggested':'');
   btn.dataset.line=i;btn.dataset.box=k;btn.style.left=b[0]*100+'%';btn.style.top=b[1]*100+'%';btn.style.width=b[2]*100+'%';btn.style.height=b[3]*100+'%';
   btn.setAttribute('aria-label','Vínculo: '+page().lines[i].trim());btn.title='Ver línea correspondiente';
   btn.addEventListener('pointerenter',()=>hover(i));btn.addEventListener('pointerleave',()=>hover(null));btn.addEventListener('click',e=>{e.stopPropagation();select(i,'image')});root.append(btn);
  }
 }
 root.classList.toggle('no-click',state.editing||state.pan);root.classList.toggle('hide-highlight',!$('showMarkers').checked);
 highlight();
}
function highlight(){
 const active=state.hover??state.selected;
 for(const el of document.querySelectorAll('.line[data-line],.region[data-line]')){const yes=Number(el.dataset.line)===active;el.classList.toggle('active',yes);if(el.classList.contains('line')&&!el.classList.contains('blank'))el.setAttribute('aria-pressed',String(Number(el.dataset.line)===state.selected))}
}
function hover(i){if(state.editing||state.pan)return;state.hover=i;highlight();}
function scrollInside(parent,el){
 if(!el)return;
 const a=parent.getBoundingClientRect(),b=el.getBoundingClientRect();
 if(b.top<a.top+10||b.bottom>a.bottom-10)parent.scrollTop+=b.top-a.top-parent.clientHeight/2+b.height/2;
 if(b.left<a.left||b.right>a.right)parent.scrollLeft+=b.left-a.left-parent.clientWidth/2+Math.min(b.width,parent.clientWidth)/2;
}
function select(i,from){
 if(!page().lines[i]?.trim())return;
 state.selected=i;state.hover=null;highlight();const r=visibleRegion(i);
 if(from==='image')scrollInside($('transcription'),$('transcription').querySelector('[data-line="'+i+'"]'));
 else if(r&&!state.editing)scrollInside($('viewport'),$('markers').querySelector('[data-line="'+i+'"]'));
 const k=lineIndices().indexOf(i)+1;
 say('Línea '+k+(r?(r.status==='suggested'?' · sugerencia sin validar':' · vínculo manual'):' · sin vínculo disponible'));
 if(state.editing)$('editInstruction').textContent='Línea '+k+' seleccionada. Arrastra sobre el escaneo para marcar su región.';
}
function updateCoverage(){
 const inds=lineIndices(),n=inds.length;const m=inds.filter(i=>regionFor(i)?.status==='manual').length;
 const s=inds.filter(i=>regionFor(i)?.status==='suggested').length;
 $('coverage').textContent=n?m+' / '+n+' vinculadas manualmente'+(s?' · '+s+' sugeridas':''):'Sin transcripción';
}
function layout(reset=false){
 const v=$('viewport'),p=page(),rot=state.rotate%180!==0,aw=rot?p.height:p.width,ah=rot?p.width:p.height;
 const fit=Math.min((v.clientWidth-24)/aw,(v.clientHeight-24)/ah);
 const scale=Math.max(.01,fit)*state.zoom,w=p.width*scale,h=p.height*scale,rw=rot?h:w,rh=rot?w:h;
 $('stage').style.width=Math.max(v.clientWidth,rw+24)+'px';$('stage').style.height=Math.max(v.clientHeight,rh+24)+'px';
 $('paper').style.width=w+'px';$('paper').style.height=h+'px';$('paper').style.transform='translate(-50%,-50%) rotate('+state.rotate+'deg)';
 $('zoomValue').textContent=Math.round(state.zoom*100)+'%';
 if(reset){v.scrollLeft=(v.scrollWidth-v.clientWidth)/2;v.scrollTop=(v.scrollHeight-v.clientHeight)/2;}
}
function zoom(f){const v=$('viewport');const x=(v.scrollLeft+v.clientWidth/2)/v.scrollWidth,y=(v.scrollTop+v.clientHeight/2)/v.scrollHeight;state.zoom=Math.min(5,Math.max(.75,state.zoom*f));layout();v.scrollLeft=x*v.scrollWidth-v.clientWidth/2;v.scrollTop=y*v.scrollHeight-v.clientHeight/2;}
function filters(){const b=$('bright').value,c=$('contrast').value;$('scan').style.filter='brightness('+b+'%) contrast('+c+'%)';$('brightOut').value=b+'%';$('contrastOut').value=c+'%';}
function setPan(v){state.pan=v;$('pan').setAttribute('aria-pressed',String(v));$('viewport').classList.toggle('panning',v);renderMarkers();}
function toggleEditor(v){state.editing=v;$('editor').setAttribute('aria-pressed',String(v));$('editor').textContent=v?'Edición activa':'Vincular líneas';$('editBar').hidden=!v;$('viewport').classList.toggle('edit-mode',v);if(v){state.rotate=0;setPan(false);layout(true);if(state.selected!==null)select(state.selected,'text');else $('editInstruction').textContent='Selecciona una línea de la transcripción y dibuja su región sobre la imagen.';}renderMarkers()}
let drag=null;
$('paper').addEventListener('pointerdown',e=>{
 if(!state.editing||state.selected===null||e.button!==0)return;
 e.preventDefault();const rect=$('paper').getBoundingClientRect();const xy=[(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height];drag={start:xy,rect,id:e.pointerId,append:e.shiftKey||$('appendBox').checked};$('paper').setPointerCapture(e.pointerId);$('drawPreview').hidden=false;
});
function drawBox(e){const r=drag.rect,x=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y=Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));return [Math.min(drag.start[0],x),Math.min(drag.start[1],y),Math.abs(x-drag.start[0]),Math.abs(y-drag.start[1])];}
$('paper').addEventListener('pointermove',e=>{if(!drag)return;const b=drawBox(e),d=$('drawPreview');['left','top','width','height'].forEach((k,i)=>d.style[k]=b[i]*100+'%');});
$('paper').addEventListener('pointerup',e=>{if(!drag)return;const b=drawBox(e),append=drag.append;drag=null;$('drawPreview').hidden=true;if(b[2]<.005||b[3]<.003)return;const i=state.selected,prev=append?(regionFor(i)?.boxes||[]):[];setRegion(i,{status:'manual',boxes:[...prev,b]});select(i,'text');});
$('paper').addEventListener('pointercancel',()=>{drag=null;$('drawPreview').hidden=true});
let panDrag=null;const v=$('viewport');
v.addEventListener('pointerdown',e=>{if(!state.pan||e.button!==0)return;panDrag={x:e.clientX,y:e.clientY,l:v.scrollLeft,t:v.scrollTop};v.setPointerCapture(e.pointerId);v.classList.add('dragging');});
v.addEventListener('pointermove',e=>{if(!panDrag)return;v.scrollLeft=panDrag.l+panDrag.x-e.clientX;v.scrollTop=panDrag.t+panDrag.y-e.clientY;});
function endPan(){panDrag=null;v.classList.remove('dragging')}v.addEventListener('pointerup',endPan);v.addEventListener('pointercancel',endPan);
$('prev').onclick=()=>go(state.page-1);$('next').onclick=()=>go(state.page+1);
$('pageNumber').onchange=e=>go(Number(e.target.value));$('pageNumber').onkeydown=e=>{if(e.key==='Enter'){go(Number(e.target.value));e.target.blur()}};
$('transcribedOnly').onchange=thumbIndex;
$('indexToggle').onclick=()=>{const hidden=!$('indexPanel').hidden;$('indexPanel').hidden=hidden;$('workspace').classList.toggle('no-index',hidden);$('indexToggle').setAttribute('aria-expanded',String(!hidden));layout(true)};
$('swap').onclick=()=>{$('panels').classList.toggle('swapped');layout(true)};
$('zoomIn').onclick=()=>zoom(1.25);$('zoomOut').onclick=()=>zoom(.8);$('fit').onclick=()=>{state.zoom=1;layout(true)};
$('rotate').onclick=()=>{if(state.editing){say('Termina la edición para girar la página.');return}state.rotate=(state.rotate+90)%360;layout(true)};
$('pan').onclick=()=>{if(state.editing){say('Termina la edición para desplazar la página.');return}setPan(!state.pan)};
$('full').onclick=async()=>{try{if(!document.fullscreenElement)await v.requestFullscreen();else await document.exitFullscreen()}catch{say('Pantalla completa no disponible en este navegador.')}};
$('bright').oninput=filters;$('contrast').oninput=filters;$('resetImage').onclick=()=>{$('bright').value=100;$('contrast').value=100;filters();state.rotate=0;state.zoom=1;layout(true)};
$('textSmall').onclick=()=>{$('transcription').style.setProperty('--font',(state.size=Math.max(9,state.size-1))+'px')};
$('textBig').onclick=()=>{$('transcription').style.setProperty('--font',(state.size=Math.min(24,state.size+1))+'px')};
$('numbers').onclick=()=>{const hidden=$('transcription').classList.toggle('no-numbers');$('numbers').setAttribute('aria-pressed',String(!hidden))};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(page().lines.join('\n'));say('Texto de la página copiado.')}catch{say('No se pudo copiar automáticamente. Selecciona y copia el texto.')}};
$('showMarkers').onchange=renderMarkers;$('showSuggestions').onchange=()=>{renderMarkers();updateRowClasses()};
$('editor').onclick=()=>toggleEditor(!state.editing);$('finishEdit').onclick=()=>toggleEditor(false);
$('confirmLink').onclick=()=>{const i=state.selected,r=regionFor(i);if(i===null||!r){say('Selecciona una línea que tenga región.');return}setRegion(i,{status:'manual',boxes:r.boxes});select(i,'text')};
$('clearLink').onclick=()=>{if(state.selected===null)return;setRegion(state.selected,null);say('Vínculo eliminado. Puedes dibujar una región nueva.')};
$('export').onclick=()=>{const blob=new Blob([JSON.stringify({schema:1,title:book.title,overrides:state.overrides,pages:pages.map(p=>({number:p.number,regions:{...p.regions,...(state.overrides[p.number]||{})}}))},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='vinculos-FCP72-C4.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
$('import').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{try{const data=JSON.parse(await e.target.files[0].text());if(data.schema!==1||data.title!==book.title||!data.overrides||typeof data.overrides!=='object')throw Error();const clean={};for(const [p,rows] of Object.entries(data.overrides)){if(!pages[Number(p)-1]||!rows||typeof rows!=='object')throw Error();clean[p]={};for(const [i,r] of Object.entries(rows)){if(!pages[Number(p)-1].lines[Number(i)]?.trim())throw Error();if(r!==null&&(!['manual','suggested'].includes(r.status)||!Array.isArray(r.boxes)||r.boxes.some(b=>!Array.isArray(b)||b.length!==4||b.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<0||x>1)||b[0]+b[2]>1.001||b[1]+b[3]>1.001)))throw Error();clean[p][i]=r;}}state.overrides=clean;persist();renderMarkers();updateRowClasses();updateCoverage();say('Vínculos importados.')}catch{say('Archivo de vínculos inválido o incompatible.')}finally{e.target.value=''}};
document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA','BUTTON','SUMMARY'].includes(document.activeElement?.tagName)||document.activeElement?.classList.contains('line')||e.ctrlKey||e.metaKey||e.altKey||state.editing)return;if(e.key==='ArrowLeft')go(state.page-1);if(e.key==='ArrowRight')go(state.page+1);});
new ResizeObserver(()=>layout()).observe(v);document.addEventListener('fullscreenchange',()=>layout(true));
document.addEventListener('pointerdown',e=>{for(const d of document.querySelectorAll('details[open]'))if(!d.contains(e.target))d.open=false});
thumbIndex();go(5);
})();
