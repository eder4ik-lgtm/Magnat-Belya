import {normalize,blank,missing,parts,sets,keys,designs,design,fresh,price,sku,lines,total,code,decode,layers,conflict,step} from './model.mjs'
const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog')
const read=(key,d)=>JSON.parse(localStorage[key]||'null')??d,save=(key,d)=>localStorage[key]=JSON.stringify(d)
let cart=read('cart',[]).map(i=>({...i,s:normalize(i.s)})),fav=read('fav',[]),timer
const rub=n=>n.toLocaleString('ru-RU')+' ₽',size=x=>x==='45'?'Ø 45':x.replace('x',' × '),esc=x=>x.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const q=new URLSearchParams(location.search),path=location.pathname,edit=cart.find(i=>i.id===q.get('edit'))
function note(msg){clearTimeout(timer);$('aside').textContent=msg;timer=setTimeout(()=>$('aside').textContent='',3500)}
function popup(html){$('dialog section').innerHTML=html;modal.showModal()}
$('#close').onclick=()=>modal.close()
const nav='<a href="/catalog">Каталог</a><a href="/sets">Комплекты</a><a href="/builder">Конструктор</a>'
const icon=d=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4">${d}</svg>`
const heart=icon('<path d="M12 21 3 12C-2 4 8 0 12 7 16 0 26 4 21 12Z"/>')
function header(){
 $('header').innerHTML=`<button id="menu" aria-label="Меню">☰</button><a class="logo" href="/">DEMO</a><nav>${nav}</nav>
 <a class="tool" href="/catalog?search" aria-label="Поиск">${icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/>')}</a>
 <a class="tool" href="/favorites" aria-label="Избранное">${heart}</a>
 <a class="bag" href="/cart" aria-label="Корзина">${icon('<path d="M4 8H20L21 22H3Z M8 8V6A4 4 0 0 1 16 6V8"/>')} ${cart.reduce((n,i)=>n+i.qty,0)}</a>`
 $('#menu').onclick=()=>popup(nav+'<a href="/catalog?search">Поиск</a><a href="/favorites">Избранное</a>')
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.pathname===path))
}
header()
function log(type,value){sessionStorage.events=JSON.stringify([...JSON.parse(sessionStorage.events||'[]').slice(-99),{type,value}])}
const src=(id,w=800)=>'/linen/'+id+'-'+w+'.webp'
const bed=(s,one='')=>`<div class="bed ${one}">${layers(s).filter(l=>!one||l.k===one).map(l=>`<img loading="lazy" alt="" src="${src(l.src)}">`).join('')}</div>`
const pick=(s,k)=>`<select aria-label="Размер — ${parts[k].name}" data-part="${k}">${Object.keys(parts[k].sizes).map(x=>`<option value="${x}" ${s.sizes[k]===x?'selected':''}>${size(x)} см</option>`).join('')}</select>`
function palette(id,k,mini){
 const all=designs.filter(d=>!d.only||d.only===k)
 return mini?[design(id),...all.filter((d,i)=>d.id!==id&&[0,4,8,15,19,21].includes(i))].slice(0,5):[...all.filter(d=>d.hex),...all.filter(d=>!d.hex)]
}
const chips=(id,k,mini=false)=>`<div class="chips ${mini?'mini':''}">${palette(id,k,mini).map(d=>`<button data-color="${d.id}" title="${d.label}" aria-label="${d.label}" aria-pressed="${d.id===id}"><img src="/linen/${d.id}.webp" alt="">${d.only&&!mini?`<span>${d.label}</span>`:""}</button>`).join('')}</div>`
document.addEventListener('keydown',e=>{
 const b=e.target.closest('[data-color]')
 if(!b||!e.key.startsWith('Arrow'))return
 e.preventDefault()
 const cols=b.closest('.studio')?7:b.closest('.mini')?1:6
 const a=[...b.parentNode.children],delta={Left:-1,Right:1,Down:cols,Up:-cols}[e.key.slice(5)]
 const next=a[(a.indexOf(b)+delta+a.length)%a.length];next.focus();next.click()
})
let adding=false
function add(s){
 if(adding)return
 if(!s.only&&missing(s))return note('Выберите все основные предметы')
 if(conflict(s))return note('Проверьте выбор')
 adding=true
 if(edit)edit.s=s
 else cart.push({s,id:crypto.randomUUID(),qty:1})
 save('cart',cart);log('add',code(s));location.assign('/cart')
}
function builder(){
 let s,active='duvet',lift=false,revision=0,visible=[],first=true
 try{s=edit?.s||(q.has('v')?decode(q.get('v')):read('draft',fresh(4)))}catch(e){return empty('Ссылка устарела','/builder','Вернуться к черновику')}
 s=normalize(s)
 if(q.has('new')&&!edit)s=blank()
 if(missing(s))active=missing(s)
 if(keys.includes(q.get('part')))active=q.get('part')
 if(edit)active='review'
 const extras=keys.slice(3)
 const tabs=['sheet','duvet','pair','extras','review']
 const names=['Простыня','Одеяло','Наволочки','Декор','Итог']
 const formats={relaxed:'Свободно',loose:'По диагонали',straight:'Прямой'}
 const tabFor=k=>extras.includes(k)?'extras':k
 const extraNames=['Покрывало','Валик','Круглая']
 
 
 const bad=conflict(s)
 if(bad)active=bad
 log(edit?'edit':'builder',q.get('from')||'direct')
 let h={now:s,back:[],next:[]}
 main.innerHTML=`<div class="builder studio"><div class="stage"><div id="preview" class="bed" role="img" aria-label="Ваш комплект, вид сверху"></div><div class="actions"><button id="undo" title="Отменить" aria-label="Отменить">↶</button><button id="redo" title="Повторить" aria-label="Повторить">↷</button><button id="share" title="Скопировать ссылку" aria-label="Скопировать ссылку">${icon('<path d="M5 10H3V22H21V10H19 M12 16V2 M6 8 12 2 18 8"/>')}</button><button id="zoom" aria-label="Увеличить">⤢</button></div></div><div class="panel"><div class="studioTitle"><h1>Соберите свой комплект</h1><div><button id="restart">С нуля</button><button id="ideas">Готовые сочетания</button></div></div><span id="announce" aria-live="polite"></span><div id="tabs"></div><div id="rows"></div><div id="pay"></div></div></div>`
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 function hit(e){
  const r=$('#preview').getBoundingClientRect()
  for(const l of visible.toReversed())if(l.k){
   ctx.clearRect(0,0,1,1)
   ctx.drawImage(l.img,Math.floor((e.clientX-r.left)*l.img.naturalWidth/r.width),Math.floor((e.clientY-r.top)*l.img.naturalHeight/r.height),1,1,0,0,1,1)
   if(ctx.getImageData(0,0,1,1).data[3]>100)return l.k
  }
 }
 $('#preview').onclick=e=>{let k=hit(e);if(k)open(k)}
 $('#preview').onpointermove=e=>{
 const k=hit(e);$('#preview').style.cursor=k?'pointer':'auto'
 document.querySelectorAll('#tabs button').forEach(r=>r.classList.toggle('hover',r.dataset.key===tabFor(k)))
 }
 $('#preview').onpointerleave=()=>$('.hover')?.classList.remove('hover')
 function open(k){
 if(!visible.length)return
 active=k==='extras'?'quilt':k
 if(active!=='duvet'&&lift){apply(h,'',false);return}
 panel()
 $('#rows').scrollTop=0
 }
  const cache=new Map()
 async function load(l,w){
 const url=src(l.src,w)
 let img=cache.get(url)
 if(!img){
 img=new Image();img.src=url;await img.decode()
 cache.set(url,img)
 if(cache.size>(w===2000?10:16))cache.delete(cache.keys().next().value)
 }
 return {...l,img}
 }
 async function apply(next,focus='',up=lift){
 const token=++revision, state=next.now,k=conflict(state)
 if(k){
 log('conflict',k);active=k
 $('#rows').innerHTML=`<h2>${parts[k].name}</h2><p>Вариант недоступен. Выберите замену.</p>${pick(state,k)}${chips(state[k],k)}`
 $('#pay').innerHTML=''
 if($('#fold'))$('#fold').onchange=e=>{const model=e.target.value;e.target.value=s.model;change({model},'#fold')}
 $('#rows select').onchange=e=>apply({...next,now:{...state,sizes:{...state.sizes,[k]:e.target.value}}})
 $('#rows').onclick=e=>{const id=e.target.closest('[data-color]')?.dataset.color;if(id)apply({...next,now:{...state,[k]:id}})}
 return
 }
 try{
 const w=innerWidth<700?800:innerWidth>1900?2000:1200
 $('#preview').setAttribute('aria-busy','true')
 if($('#pay .buy'))$('#pay .buy').disabled=true
 const images=await Promise.all(layers({...state,sheet:state.sheet||'milk'},up).map(l=>load(l,w)))
 if(token!==revision)return
 $("#preview").removeAttribute("aria-busy")
 visible=images
 $('#preview').replaceChildren(...images.map(l=>{l.img.alt='';return l.img}))
 h=next;s=state;lift=up&&!!s.quilt
 if(!edit)save('draft',s)
 const loc=new URL(location.href)
 loc.searchParams.delete('new')
 if(!edit){loc.searchParams.delete('part');loc.searchParams.set('v',code(s));history.replaceState(null,'',loc)}
 
 panel()
 if(focus&&parts[active])$('#announce').textContent=parts[active].name+' · '+(design(s[active])?.label||'не выбрано')+' · '+rub(total(s))
 if(focus)$(focus)?.focus({preventScroll:true})
 if($('#rows').scrollHeight>$('#rows').clientHeight&&focus?.startsWith('[data-color'))$(focus)?.scrollIntoView({block:'nearest'})
 if(focus==='#lift')$('#lift')?.scrollIntoView({block:'nearest'})
 if(focus?.startsWith('[data-color'))$('#announce').textContent+=' · '+sku(s,active)
 }catch(err){
 if(token!==revision)return
 $('#preview').removeAttribute('aria-busy')
 if($('#pay .buy'))$('#pay .buy').disabled=false
 popup('<p>Не удалось загрузить ткань.</p><button class="buy">Повторить</button>')
 $('dialog .buy').onclick=()=>{modal.close();apply(next,focus,up)}
 }
 }
 function change(fields,f){apply(step(h,'set',{...s,...fields}),f)}
 function panel(){
 const tab=tabFor(active), idx=tabs.indexOf(tab)
 const scroll=$('#rows').scrollTop
 const absent=missing(s)
 const blocked=$('#preview').hasAttribute('aria-busy')
 $('#undo').disabled=!h.back.length;$('#redo').disabled=!h.next.length
 $('#tabs').innerHTML=tabs.map((k,i)=>{
 const done=i<3?s[k]:i===3&&extras.some(x=>s[x])
 return `<button data-key="${k}" aria-pressed="${tab===k}">${i===4?'':`<span>${done?'✓':i+1}</span>`}${names[i]}</button>`
 }).join('')
 const review=lines(s).map(k=>`<div class="summaryLine"><img src="/linen/${s[k]}.webp" alt=""><div>${parts[k].name}<small>${design(s[k]).label} · ${size(s.sizes[k])} см</small><button class="editLine" data-key="${k}">Изменить</button></div><b>${rub(price(s,k))}</b></div>`).join('')
 if(active==='review'){
 $('#rows').innerHTML=`<h2>Состав комплекта (${lines(s).length})</h2>${review||'<p>Выберите простыню, пододеяльник и наволочки.</p>'}${!extras.some(k=>s[k])?'<button class="under" data-key="extras">Добавить декор</button>':''}`
 }else{
 const k=active
 const extra=extras.includes(k)
 const sub=extra?`<div class="extras">${extras.map((key,i)=>`<button data-key="${key}" aria-pressed="${key===active}">${s[key]?'✓ ':''}${extraNames[i]}</button>`).join('')}</div>`:''
 const fold=k==='duvet'?`<label>Укладка<select id="fold">${Object.entries(formats).map(([v,n])=>`<option value="${v}" ${s.model===v?'selected':''}>${n}</option>`).join('')}</select></label>`:''
 const palette=chips(s[k],k)
 $('#rows').innerHTML=`${sub}<div class="studioLine"><h2>${parts[k].name}</h2><b>${!s[k]?'+ ':''}${rub(price(s,k))}</b></div>
 <div class="options">
 <div class="fabric">${extra?'Цвет':'Перкаль'} · <strong>${design(s[k])?.label||'Выберите цвет'}</strong>${k==='duvet'&&s.quilt?`<button id="lift">${lift?'Опустить':'Приподнять'} покрывало</button>`:''}</div>
 ${palette}
 <div class="sizes"><div class="sizing"><span>Размер · ${size(s.sizes[k])} см</span><button id="guide">Таблица размеров</button></div>
 <div class="sizeButtons">${Object.keys(parts[k].sizes).map(x=>`<button data-size="${x}" aria-pressed="${x===s.sizes[k]}">${size(x)}</button>`).join('')}</div>${fold}</div>
 ${extra?`<button id="remove" class="under">${s[k]?'Убрать из комплекта':'Пропустить декор'}</button>`:''}</div>`
 }
 $('#rows').scrollTop=scroll
 const action=tab==='review'?(absent?'Выбрать · '+parts[absent].name:edit?'Сохранить изменения':'В корзину'):['Далее · Пододеяльник','Далее · Наволочки','Далее · Декор','Проверить комплект'][idx]
 $('#pay').innerHTML=`<div><button data-key="review">Итого (${lines(s).length})</button> <span>${rub(total(s))}</span></div><button class="buy" ${blocked||idx<3&&!s[active]?'disabled':''}>${idx<3&&!s[active]?'Выберите цвет':action}</button>`
 $('#pay [data-key]').onclick=()=>open('review')
 $('#pay .buy').onclick=e=>{
 if(idx===4&&!absent){e.target.disabled=true;return add(s)}
 open(idx===4?absent:tabs[idx+1])
 $('#tabs [aria-pressed=true]').focus({preventScroll:true})
 }
 $('#rows').onclick=$('#tabs').onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.key){
 const target=b.dataset.key, subTab=b.closest('.extras')
 open(target)
 $(subTab?'.extras [aria-pressed=true]':'#tabs [aria-pressed=true]')?.focus({preventScroll:true})
 }
 if(b.dataset.color){
 if(first){log('firstColor',active);first=false}
 change({[active]:b.dataset.color},'[data-color="'+b.dataset.color+'"]')
 }
 if(b.dataset.size)change({sizes:{...s.sizes,[active]:b.dataset.size}},'[data-size="'+b.dataset.size+'"]')
 if(b.id==='remove'){if(s[active])change({[active]:null});else open('review')}
 if(b.id==='lift')apply(h,'#lift',!lift)
 if(b.id==='guide')popup('<h2>Размеры, см</h2>'+keys.map(k=>`<div class="guide">${parts[k].name}<span>${Object.keys(parts[k].sizes).map(size).join(' / ')}</span></div>`).join('')+'<p>Простыню подбирайте по размеру матраса, пододеяльник и наволочки — по размеру одеяла и подушек.</p>')
 }
 if($('#fold'))$('#fold').onchange=e=>{const model=e.target.value;e.target.value=s.model;change({model},'#fold')}
 }
 $('#restart').onclick=()=>{$('#rows').scrollTop=0;active='sheet';apply(step(h,'set',blank()),'',false)}
 $('#ideas').onclick=()=>{
 popup(`<h2>Готовые сочетания</h2><div class="ideas">${sets.map((a,i)=>`<button data-set="${i}">${bed(fresh(i))}${a.name}<small>${rub(total(fresh(i)))}</small></button>`).join('')}</div>`)
 $('.ideas').onclick=e=>{const b=e.target.closest('button');if(!b)return;modal.close();$('#rows').scrollTop=0;active='duvet';apply(step(h,'set',fresh(+b.dataset.set)),'',false)}
 }
  $('#undo').onclick=()=>apply(step(h,'undo'))
 $('#redo').onclick=()=>apply(step(h,'redo'))
 $('#zoom').onclick=()=>{if(visible.length){
 popup('<div class="bed zoomed">'+visible.map(l=>`<img src="${src(l.src,2000)}" alt="">`).join('')+'</div>')
 $('.zoomed').onclick=e=>{
 const r=e.currentTarget.getBoundingClientRect()
 e.currentTarget.style.transformOrigin=`${e.clientX-r.left}px ${e.clientY-r.top}px`
 e.currentTarget.classList.toggle('magnify')
 }
 }}
 $('#share').onclick=async()=>{
 const link=location.origin+'/builder?v='+code(s)
 try{await navigator.clipboard.writeText(link);note('Ссылка скопирована')}catch{popup(`<input readonly value="${link}">`);$('dialog input').select()}
 }
 apply(h)
}
if(q.has('edit')&&!edit)empty('Позиция больше не в корзине','/cart','В корзину')
else if(path==='/builder')builder()

function empty(text,href='/catalog',label='В каталог'){
 main.innerHTML=`<div class="page"><h1>${text}</h1><a class="under" href="${href}">${label} →</a></div>`
}
function collections(){
 return '<div class="page"><h1>Комплекты</h1><div class="grid">'+sets.map((a,i)=>{
 const s=fresh(i)
 return `<article><a href="/product/set${i}">${bed(s)}<div class="split">${a.name}<span>${rub(total(s))}</span></div></a><small>Перкаль</small><a class="under" href="/builder?from=sets&v=${code(s)}">Изменить</a></article>`
 }).join('')+'</div></div>'
}
if(path==='/')main.innerHTML=`<div class="hero">${[0,1].map(i=>`<a href="/builder?from=home&v=${code(fresh(i))}"><i></i><span>${sets[i].name} · Перкаль <u>Собрать свой ↗</u></span></a>`).join('')}</div>`+collections()
if(path==='/sets')main.innerHTML=collections()
function wish(k,id){return `<button class="love ${fav.includes(k+'-'+id)?'on':''}" aria-label="В избранное" data-wish="${k+'-'+id}">${heart}</button>`}
function toggle(id){
 fav=fav.includes(id)?fav.filter(f=>f!==id):[...fav,id];save('fav',fav)
}
function catalog(){
 const favorites=path==='/favorites'
 if(favorites&&!fav.length)return empty('В избранном пока пусто')
 const types=['duvet','sheet','pair','quilt','round','roll']
 const select=(name,title,values)=>`<select name="${name}" aria-label="${title}"><option value="">${title}</option>${values.map(([id,label])=>`<option value="${id}" ${q.get(name)===id?'selected':''}>${label}</option>`).join('')}</select>`
 main.innerHTML=`<div class="page"><h1>${favorites?'Избранное':'Каталог'}</h1>
 <div class="cats">${types.map((k,i)=>`<a href="?type=${k}">${bed({...fresh(),[k]:['collage','olive','stripe','clay','butter','wine'][i]},k)}${parts[k].name}</a>`).join('')}</div>
 <form class="tools"><input name="search" placeholder="Поиск" aria-label="Поиск" value="${esc(q.get('search')||'')}">
 ${select('type','Предмет',types.map(k=>[k,parts[k].name]))}
 ${select('size','Размер',[...new Set(types.flatMap(k=>Object.keys(parts[k].sizes)))].map(s=>[s,size(s)]))}
 ${select('fabric','Материал',[['cotton','Перкаль']])}
 ${select('color','Цвет',designs.map(d=>[d.id,d.label]))}
 ${select('sort','Сортировка',[['low','Сначала дешевле'],['high','Сначала дороже']])}
 <a class="under" href="${path}">Сбросить</a></form><div class="grid"></div></div>`
 const form=$('form'),grid=$('.grid')
 function card(k,id){
 const s={...fresh(),[k]:id}
 if(q.get('size'))s.sizes[k]=q.get('size')
 return `<article><a href="/product/${k}?color=${id}&size=${s.sizes[k]}">${bed(s,k)}${parts[k].name}<small>${design(id).label} · Перкаль</small>${rub(price(s,k))}</a>${wish(k,id)}${favorites?'':chips(id,k,true)}</article>`
 }
 function draw(){
 const rows=designs.flatMap((d,i)=>d.only?[[d.only,d.id]]:types.map((k,j)=>[k,designs[(i+6+j*5)%(designs.length-1)].id])).filter(([k,id])=>{
 const match=n=>!q.get(n)||q.get(n)===({type:k,color:id})[n]
 return match('type')&&match('color')&&(!q.get('size')||Object.hasOwn(parts[k].sizes,q.get('size')))&&(!favorites||fav.includes(k+'-'+id))&&(parts[k].name+' '+design(id).label+' Перкаль').toLowerCase().includes((q.get('search')||'').toLowerCase().trim())
 })
 const portrait=rows.findIndex(([,id])=>id==='portrait')
 if(portrait>0)rows.splice(1,0,...rows.splice(portrait,1))
 const value=k=>parts[k].sizes[q.get('size')]||price(fresh(),k)
 if(q.get('sort'))rows.sort(([a],[b])=>(value(a)-value(b))*(q.get('sort')==='high'?-1:1))
 grid.innerHTML=rows.map(r=>card(...r)).join('')||'<a href="/catalog">Ничего не найдено. В каталог →</a>'
 }
 form.oninput=()=>{for(const [k,v] of new FormData(form))v?q.set(k,v):q.delete(k);history.replaceState(null,'',path+'?'+q);draw()}
 form.onsubmit=e=>e.preventDefault()
 grid.onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.wish){toggle(b.dataset.wish);if(favorites)catalog();else b.classList.toggle('on');return}
 const a=b.closest('article'),k=a.querySelector('[data-wish]').dataset.wish.split('-')[0]
 const wrap=document.createElement('div')
 wrap.innerHTML=card(k,b.dataset.color)
 const article=wrap.firstElementChild
 a.replaceWith(article)
 article.querySelector('[data-color="'+b.dataset.color+'"]').focus({preventScroll:true})
 }
 draw()
 if(q.has('search')&&!q.get('search'))form.elements.search.focus()
}
if(['/catalog','/favorites'].includes(path))catalog()
function product(slug){
 const set=/^set[0-9]$/.test(slug),k=set?'duvet':slug
 if(!keys.includes(k))return empty('Товар не найден')
 let s=edit?.s||(set?fresh(Number(slug[3])):fresh())
 if(!edit&&!set){
 s.only=k;s[k]=q.get('color')||s[k]||'milk'
 if(q.has('size'))s.sizes[k]=q.get('size')
 }
 if(conflict(s))return empty('Вариант недоступен')
 function show(){
 main.innerHTML=`<div class="page product"><div>${bed(s,set?'':k)}<div class="extra">${bed(s,k)}</div></div>
 <div class="detail"><h1>${set?'Комплект «'+s.name+'»':parts[k].name}</h1>
 <h2>${rub(total(s))}</h2><p>Перкаль · ${design(s[k]).label}</p>${chips(s[k],k)}
 ${lines(s).map(key=>`<label>${parts[key].name} · ${design(s[key]).label}${pick(s,key)}</label>`).join('')}
 <button id="purchase" class="buy">${edit?'Сохранить изменения':'В корзину'}</button>
 <a class="under" href="/builder?from=product&part=${k}&v=${code(s)}">Изменить в конструкторе →</a>
 <p>Хлопковый перкаль. Размеры указаны в сантиметрах.</p><details><summary>Уход</summary>Следуйте маркировке изделия. Стирайте с тканями близких цветов.</details></div></div>`
 $('.extra .bed').classList.add('macro')
 main.onchange=e=>{s.sizes[e.target.dataset.part]=e.target.value;show()}
 main.onclick=e=>{const b=e.target.closest('[data-color]');if(b){s[k]=b.dataset.color;show();$('[data-color="'+s[k]+'"]').focus({preventScroll:true})}}
 $('#purchase').onclick=e=>{e.target.disabled=true;add(s)}
 }
 show()
}
if(path.startsWith('/product/')&&(!q.has('edit')||edit))product(path.split('/')[2])
const sum=()=>cart.reduce((n,i)=>n+total(i.s)*i.qty,0)
let removed
function basket(){
 if(cart.some(i=>conflict(i.s)))return empty('Изменилось наличие. Проверьте комплект','/builder?edit='+cart.find(i=>conflict(i.s)).id,'Подобрать замену')
 save('cart',cart);header()
 if(!cart.length&&!removed)return empty('Корзина пуста')
 main.innerHTML=`<div class="page cart"><h1>Корзина</h1>${removed?'<button id="restore">Вернуть удалённое ↶</button>':''}
 ${cart.map(({s,id,qty},i)=>`<div class="item">${bed(s,s.only)}<div><div class="split"><h2>${s.only?parts[s.only].name:'Ваш комплект'}</h2>${rub(total(s)*qty)}</div>
 ${lines(s).map(k=>`<p>${parts[k].name} · ${design(s[k]).label}<small>${size(s.sizes[k])} см · ${rub(price(s,k))}</small></p>`).join('')}
 <button data-n="${i}" data-d="-1" aria-label="Меньше" ${qty===1?'disabled':''}>−</button> ${qty} <button data-n="${i}" data-d="1" aria-label="Больше">+</button>
 <div class="tools"><a class="under" href="/${s.only?'product/'+s.only:'builder'}?edit=${id}">Изменить</a><button data-n="${i}" data-d="0">Удалить</button></div></div></div>`).join('')}
 ${cart.length?`<h2>Итого · ${rub(sum())}</h2><a class="buy" href="/checkout">Оформить заказ</a>`:'<a class="buy" href="/catalog">В каталог</a>'}</div>`
 main.onclick=e=>{
 const b=e.target
 if(b.id==='restore'){cart.splice(removed.i,0,removed.item);removed=null}
 else if(b.dataset.n){
 const i=+b.dataset.n,d=+b.dataset.d
 if(d)cart[i].qty+=d
 else removed={i,item:cart.splice(i,1)[0]}
 }else return
 basket()
 }
}
if(path==='/cart')basket()
function checkout(){
 if(cart.some(i=>conflict(i.s)))return empty('Проверьте наличие','/cart','В корзину')
 if(!cart.length)return empty('Корзина пуста')
 main.innerHTML=`<form class="page detail" novalidate><h1>Оформление заказа</h1><p>Тестовый режим. Используйте вымышленные данные. Оплаты и отправки не будет.</p>
 <label>Имя<input required pattern=".*\\S.*"><small class="error"></small></label>
 <label>Электронная почта<input required type="email"><small class="error"></small></label>
 <label>Получение<select><option>Самовывоз</option><option>Доставка</option></select></label>
 <label hidden id="address">Адрес<input disabled required pattern=".*\\S.*"><small class="error"></small></label>
 <h2>Итого · ${rub(sum())}</h2><button class="buy">Подтвердить тестовый заказ</button></form>`
 $('select').onchange=e=>$('#address').hidden=$('#address input').disabled=!e.target.selectedIndex
 $('form').onsubmit=e=>{
 e.preventDefault()
 for(const i of document.querySelectorAll('input'))i.nextElementSibling.textContent=i.validity.valid?'':'Проверьте поле'
 if($('input:invalid'))return $('input:invalid').focus()
 sessionStorage.receipt=rub(sum());save('cart',[]);location.replace('/thanks')
 }
}
if(path==='/checkout')checkout()
if(path==='/thanks')empty(sessionStorage.receipt?'DEMO · Тестовый заказ на '+esc(sessionStorage.receipt)+' подтверждён':'DEMO')
window.addEventListener('pageshow',e=>{if(e.persisted&&JSON.stringify(cart)!==JSON.stringify(read('cart',[])))location.reload()})

