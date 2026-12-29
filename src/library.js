import {initialCatalog,listing} from './catalog.js'
export {listing}
export const {games,categories}=listing(initialCatalog())
export const version='3.4.0'
const clean=s=>s.toLowerCase().replace(/\s+/g,'')
export function searchGames(search='',category='全部',pool=games){
 const key=clean(search)
 const size=/^(\d{1,2})人$/.exec(key),duration=/^(\d{1,3})分钟$/.exec(key)
 return pool.filter(g=>{
  if(category!=='全部'&&category!==g.tag)return false
  if(size)return !!g.min&&g.min<=+size[1]&&g.max>=+size[1]
  if(duration)return g.minutes===+duration[1]
  return [g.name,g.en,...(g.aliases||[])].some(name=>clean(name).includes(key))
 })
}
