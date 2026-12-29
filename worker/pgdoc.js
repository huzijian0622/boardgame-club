// Only server-owned keys are accepted. The legacy club document is never read.
const endpoint='https://insufficient-quail-d2c4637511257.api.tcloudbasegateway.com/v1/database/instances/(default)/databases/(default)/collections/boardclub_v2/documents'
const number=n=>({$numberInt:String(n)})
async function send(id,method,input){
 if(!process.env.CLOUDBASE_APIKEY)throw Error('STORE_CONFIG')
 const query=method==='GET'?'?limit=1&query='+encodeURIComponent(JSON.stringify({_id:{$in:[id]}})):''
 const response=await fetch(endpoint+query,{method,redirect:'error',signal:AbortSignal.timeout(5000),
  headers:{Authorization:'Bearer '+process.env.CLOUDBASE_APIKEY,'Content-Type':'application/json','X-SDK-Version':'@cloudbase/js-sdk/4.2.2'},
  body:input?JSON.stringify(input):undefined})
 const result=await response.json()
 if(!response.ok||result.error||result.code)throw Error('STORE_UNAVAILABLE')
 return result
}
export function documentStore(id){
 if(!/^(game_catalog_v1|c[a-f0-9]{28})$/.test(id))throw Error('STORE_INVALID')
 async function read(){
  const result=await send(id,'GET')
  const rows=result.list??result.data??result.documents??(result.list===null?[]:undefined)
  if(!Array.isArray(rows))throw Error('STORE_INVALID')
  if(!rows.length)return {rev:0}
  const row=rows[0],rev=Number(row.rev?.$numberInt??row.rev)
  if(row._id!==id||!Number.isSafeInteger(rev)||rev<1)throw Error('STORE_INVALID')
  return {rev,value:JSON.parse(row.payload)}
 }
 async function save(rev,value){
  const data={rev:number(rev+1),payload:JSON.stringify(value)}
  if(rev)return (await send(id,'PATCH',{query:{_id:id,rev:number(rev)},data:{$set:data},multi:true,upsert:false,replaceMode:false})).updated===1
  try{await send(id,'POST',{data:[{_id:id,...data}]});return true}
  catch(e){if((await read()).rev)return false;throw e}
 }
 return {read,save}
}
