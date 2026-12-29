import {jpeg,coverId} from './catalog.js'
export function catalogClient(call,storage){
 // Public metadata and the last 16 cover images are cached separately.
 const catalogKey='club.catalog.v1',cacheKey='club.covers.v1'
 const cached=key=>{try{return JSON.parse(storage.get(key)||'null')}catch{return null}}
 const write=(key,value)=>{try{storage.set(key,JSON.stringify(value))}catch{}}
 const pendingArt=new Map()
 function cachedCatalog(){
  const data=cached(catalogKey)
  if(Number.isSafeInteger(data?.rev)&&Array.isArray(data?.items)&&Array.isArray(data.tags)&&data.items.every(g=>typeof g?.name==='string'&&typeof g?.id==='string'))return data
 }
 async function loadCover(id){
  const key='club.cover.'+id
  try{const value=storage.get(key);if(jpeg(value))return value}catch{}
  const {image}=await call({op:'cover',id})
  if(!jpeg(image))throw Error('无法读取封面。')
  try{
   const keys=cached(cacheKey)||[]
   while(keys.length>=16)storage.remove('club.cover.'+keys.shift())
   storage.set(key,image)
   write(cacheKey,[...keys.filter(k=>k!==id),id])
  }catch{}
  return image
 }
 return {
  cachedCatalog,
  async catalog(rev){
   const result=await call({op:'catalog',rev})
   if(result.unchanged)return null
   if(!Array.isArray(result.items)||!Array.isArray(result.tags))throw Error('暂时无法同步仓库。')
   write(catalogKey,result)
   return result
  },
  cover(id){
   if(!coverId(id))return Promise.reject(Error('封面编号无效。'))
   if(!pendingArt.has(id))pendingArt.set(id,loadCover(id).finally(()=>pendingArt.delete(id)))
   return pendingArt.get(id)
  },
 }
}
