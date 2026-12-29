import {library,cats,levels} from './data.js'

// Built-in covers are also available in the phone package. New art is identified
// by an immutable content ID, never an operator-supplied URL.
export const seed=library.map(({id,name,en,category,min,max,minutes,level,desc,aliases=[]})=>({
 id,name,en,tag:cats[category]||'',min,max,minutes,level,desc,aliases,
 status:'active',feature:'',cover:''
}))
export const initialCatalog=()=>({next:17,tags:cats.slice(1),items:seed.map(g=>({...g}))})
export const featureNames={week:'本周推荐',hot:'热门'}
export const coverId=value=>typeof value==='string'&&/^c[a-f0-9]{28}$/.test(value)
export const jpeg=value=>typeof value==='string'&&value.length<=140000&&/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(value)
export function displayGame(item){
 const original=library.find(g=>g.id===item.id)
 const {min,max,minutes,level}=item
 return {...item,tag:item.tag||'待确认',difficulty:levels[level]||'待确认',
  pending:!minutes||!min,players:min?min+'–'+max+' 人':'人数待确认',length:minutes?minutes+' 分钟':'时长待确认',
  badge:featureNames[item.feature]||'',art:original?.art||'/intro-die.webp',
  image:original?'/assets/'+original.art.slice(1,-5)+'.jpg':'/assets/intro-die.png'}
}
export function listing(data){
 const priority={week:0,hot:1,'':2}
 const games=data.items.filter(g=>g.status==='active').sort((a,b)=>priority[a.feature]-priority[b.feature]).map(displayGame)
 const categories=['全部',...[...data.tags,'待确认'].filter(tag=>games.some(g=>g.tag===tag))]
 return {games,categories}
}
