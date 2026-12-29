import {catalog} from './catalog.js'
// Catalog reads and operator mutations are disjoint. No operation can read
// member records or access the preserved legacy reservation document.
export async function main(event){
 const admin=event?.channel==='club-operator-1'&&['manage','preview','saveGame','status','tag'].includes(event.op)
 const library=event?.channel==='club-library-1'&&['catalog','cover','health'].includes(event.op)
 if(!library&&!admin)return {code:'SERVICE_RETIRED',error:'桌游社已更新，请重新打开桌游仓库。'}
 try{
  if(event.op==='health'){
   const {rev}=await catalog.load()
   return {ready:rev>0,mode:'library',rev}
  }
  return await catalog.run(event)
 }catch{
  return {code:'BUSY',error:admin?'云端暂时不可用，请刷新仓库核对保存结果。':'暂时无法同步仓库，请稍后刷新。'}
 }
}
