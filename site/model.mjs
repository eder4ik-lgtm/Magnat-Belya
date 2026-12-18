import data from './collection.json' with {type:'json'}
export const {sets,designs,parts,defaultSizes}=data,keys=Object.keys(parts)
export const design=id=>designs.find(d=>d.id===id)
export const fresh=(i=0)=>({...sets[i],sizes:{...defaultSizes}})
export const normalize=s=>({...fresh(),...s,sizes:{...defaultSizes,...s.sizes}})
export const blank=()=>({...fresh(4),...Object.fromEntries(keys.map(k=>[k,null]))})
export const missing=s=>keys.find(k=>!parts[k].optional&&!s[k])
export const sku=(s,k)=>[k,s.sizes[k],s[k]].join('-')
export const lines=s=>keys.filter(k=>s[k]&&(!s.only||s.only===k))
export const price=(s,k)=>parts[k].sizes[s.sizes[k]]
export const total=s=>lines(s).reduce((n,k)=>n+price(s,k),0)
export const code=s=>['v2',s.model,...keys.map(k=>(s[k]||'_')+'~'+s.sizes[k])].join('.')
export function decode(str){
 const [v,model,...values]=str.split('.'),s=fresh()
 if(!['v1','v2'].includes(v)||!['loose','straight','relaxed'].includes(model)||values.length!==(v==='v1'?4:6))throw Error('Ссылка устарела')
 s.model=model
 keys.forEach((k,i)=>{
 if(!values[i])return
 const [id,size]=values[i].split('~')
 s[k]=id==='_'?null:id;s.sizes[k]=size
 })
 return s
}
export function conflict(s){
 for(const k of keys)if(s[k]!=null&&(!design(s[k])||(design(s[k]).only&&design(s[k]).only!==k)||!Object.hasOwn(parts[k].sizes,s.sizes[k])||data.unavailable?.includes(sku(s,k))))return k
}
export function layers(s,lift=false){
 const w=s.sizes.sheet.split('x')[0]
 return ['sheet','left','right','duvet','quilt','roll','round'].flatMap(piece=>{
 const k=['left','right'].includes(piece)?'pair':piece
 if(!s[k]||k==='quilt'&&lift)return []
 const id=w+'-'+(k==='duvet'?s.model+s.sizes.duvet.slice(0,3):piece)
 return [{src:id+'-shadow'},{src:id+'-'+s[k],k,piece}]
 })
}
export function step(h,action,s){
 let {back,now,next}=h
 if(action==='undo'&&back.length)return {back:back.slice(0,-1),now:back.at(-1),next:[now,...next]}
 if(action==='redo'&&next.length)return {back:[...back,now],now:next[0],next:next.slice(1)}
 if(action==='set'&&code(now)!==code(s))return {back:[...back.slice(-49),now],now:s,next:[]}
 return h
}
