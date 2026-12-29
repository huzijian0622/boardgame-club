// The legacy "club" document is intentionally inaccessible from every operation.
const id='invitation_rooms_v1'
const endpoint='https://insufficient-quail-d2c4637511257.api.tcloudbasegateway.com/v1/database/instances/(default)/databases/(default)/collections/boardclub_v2/documents'
const number=n=>({$numberInt:String(n)})
async function send(method,input){
 if(!process.env.CLOUDBASE_APIKEY)throw Error('STORE_CONFIG')
 const query=method==='GET'?'?limit=1&query='+encodeURIComponent(JSON.stringify({_id:{$in:[id]}})):''
 const response=await fetch(endpoint+query,{method,redirect:'error',signal:AbortSignal.timeout(5000),
  headers:{Authorization:'Bearer '+process.env.CLOUDBASE_APIKEY,'Content-Type':'application/json','X-SDK-Version':'@cloudbase/js-sdk/4.2.2'},
  body:input?JSON.stringify(input):undefined})
 const result=await response.json()
 if(!response.ok||result.error||result.code)throw Error('STORE_UNAVAILABLE')
 return result
}
export const store={
 async read(){
  const result=await send('GET')
  const rows=result.list??result.data??result.documents??(result.list===null?[]:undefined)
  if(!Array.isArray(rows))throw Error('STORE_INVALID')
  if(!rows.length)return {rev:0,rooms:[]}
  const row=rows[0],rev=Number(row.rev?.$numberInt??row.rev)
  if(row._id!==id||!Number.isSafeInteger(rev)||rev<1)throw Error('STORE_INVALID')
  const rooms=JSON.parse(row.payload)
  if(!Array.isArray(rooms))throw Error('STORE_INVALID')
  return {rev,rooms}
 },
 async save(rev,rooms){
  const data={rev:number(rev+1),payload:JSON.stringify(rooms)}
  if(rev)return (await send('PATCH',{query:{_id:id,rev:number(rev)},data:{$set:data},multi:true,upsert:false,replaceMode:false})).updated===1
  try{await send('POST',{data:[{_id:id,...data}]});return true}
  catch(e){if((await this.read()).rev)return false;throw e}
 }
}
