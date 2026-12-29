import {reader} from './reader.js'
import {useEffect,useState} from 'react'
export const standalone=location.pathname.endsWith('/offline.html')||location.protocol==='file:'
export const service=reader(async(url,data,key)=>{
 if(!key&&standalone)return {key:''}
 let response
 try{
  response=await fetch(url,{method:key?'POST':'GET',cache:'no-store',redirect:'error',credentials:'omit',
   headers:key?{'Content-Type':'application/json',Authorization:'Bearer '+key}:{},
   body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(15000)})
 }catch{throw Error('连接失败，请检查网络并刷新。')}
 if(!response.ok)throw Error('仓库暂时不可用，请稍后重试。')
 return response.json()
},{get:k=>localStorage.getItem(k),set:(k,v)=>localStorage.setItem(k,v),remove:k=>localStorage.removeItem(k)})

export function useCover(game,fetchCover=service.cover){
 const [art,setArt]=useState(null)
 const id=game?.cover
 useEffect(()=>{
  if(!id)return
  let active=true
  fetchCover(id).then(image=>{if(active)setArt({id,image})}).catch(()=>{})
  return ()=>{active=false}
 },[id,fetchCover])
 return id&&art?.id===id?art.image:game?clubAsset(game.art):''
}
