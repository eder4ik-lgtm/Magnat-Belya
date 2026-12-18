import {sets,keys,parts,designs,fresh,step,code,decode,total,sku,layers,conflict} from './site/model.mjs'
import assert from 'node:assert/strict'
import {existsSync,writeFileSync} from 'node:fs'
const s=fresh(),set=(h,s)=>step(h,'set',s)
let h={now:s,back:[],next:[]}
assert.equal(total(s),12900)
h=set(h,{...s,sizes:{...s.sizes,sheet:'180x200'}})
assert.equal(total(h.now),13300)
h=set(h,{...h.now,quilt:'ice'})
assert.equal(total(h.now),22200)
for(const act of ['undo','redo']){
 h=step(step(h,act),act);assert.equal(total(h.now),act==='undo'?12900:22200)
}
assert.equal(step(step(h,'undo'),'set',s).next.length,0)
assert.equal(conflict(decode(code(s).replace('collage','none'))),'duvet')
const manifest={}
for(const i of sets.keys())for(const sheet of Object.keys(parts.sheet.sizes))for(const duvet of Object.keys(parts.duvet.sizes))for(const quilt of [null,'milk']){
 const t=fresh(i);Object.assign(t.sizes,{sheet,duvet});t.quilt=quilt
 assert.equal(code(decode(code(t))),code(t))
 assert.equal(layers(t).length,2*(keys.filter(k=>t[k]).length+1))
 for(const {id,only} of designs){
 for(const k of keys)t[k]=only&&only!==k?"milk":id
 const stack=layers(t)
 stack.forEach(({src,piece,k},z)=>{
 if(!k||only&&only!==k)return
 const geometry=sheet.slice(0,3),model=k==='duvet'?t.model:'base'
 const key=[geometry,model,piece,sku(t,k)].join('/')
 const item={geometry,model,piece,size:t.sizes[k],designId:id,z:10*(z+1),sku:sku(t,k),mask:'alpha',version:3,srcset:{},shadow:{}}
 for(const w of [800,1200,2000]){
 item.srcset[w]='linen/'+src+'-'+w+'.webp'
 item.shadow[w]='linen/'+stack[z-1].src+'-'+w+'.webp'
 for(const file of [item.srcset[w],item.shadow[w]])assert(existsSync('site/'+file),file)
 }
 if(manifest[key])assert.deepEqual(manifest[key],item)
 manifest[key]=item
 })
 }
}
writeFileSync('site/manifest.json',JSON.stringify(manifest))
console.log('PASS prices, history, links, 80 combinations, layers:',Object.keys(manifest).length)

