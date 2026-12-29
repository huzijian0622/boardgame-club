import {configURL,functionURL,isRoom,readInvite,seatView,roomTitle} from './invite.js'
const noAccess='组局服务尚未配置好。可以先生成群聊邀请，群内接龙。'
const offline='连接失败，请检查网络并刷新。'
export function client(transport,storage){
 let publicKey
 async function available(){
  if(publicKey)return true
  const settings=await transport(configURL)
  publicKey=settings?.key
  return !!publicKey
 }
 async function call(params){
  if(!await available())throw Error(noAccess)
  const response=await transport(functionURL,{channel:'club-room-1',...params},publicKey)
  if(response?.code==='RULE_ONLY')return response
  if(response?.error&&typeof response.error==='string'&&/[\u3400-\u9fff]/.test(response.error)){
   throw Object.assign(Error(response.error),{code:response.code})
  }
  if(!response||response.code)throw Error('暂时无法连接组局服务，请稍后刷新。')
  return response
 }
 const prefix='club.seat.'
 const get=key=>storage.get(prefix+key)||''
 function save(key,value){
  try{
   storage.set(prefix+key,value)
   if(get(key)!==value)throw Error()
  }catch{throw Error('无法保存本机席位，请允许设备存储后重试。')}
 }
 async function ticket(){
  const {secret}=await call({op:'ticket'})
  if(!/^[a-f0-9]{48}$/.test(secret))throw Error(offline)
  return secret
 }
 function view(result){
  const card=readInvite(result.token)
  if(!isRoom(result.key)||card.error||!Array.isArray(result.seats))throw Error(offline)
  return {...result,...seatView(result),card:{...card,title:roomTitle(card)}}
 }
 return {
  available,
  async create(token,name){
   const pending='draft.'+token
   const secret=get(pending)||await ticket()
   save(pending,secret)
   const state=view(await call({op:'create',token,secret,name}))
   save(state.key,secret)
   storage.remove(prefix+pending)
   return state
  },
  async update(key,op='read',name){
   if(!isRoom(key))throw Error('邀请卡无效')
   let secret=get(key)
   if(op==='join'&&!secret){secret=await ticket();save(key,secret)}
   const state=view(await call({op,key,secret,name}))
   if(state.key!==key)throw Error(offline)
   if(op==='leave'||state.closed)storage.remove(prefix+key)
   return state
  },
  async code(key){
   const result=await call({op:'code',key})
   if(result.code==='RULE_ONLY')return null
   if(!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(result.image))throw Error(offline)
   return result
  }
 }
}
