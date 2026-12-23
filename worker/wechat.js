import {createHash,randomBytes,randomInt} from 'node:crypto'
import {Rule} from './club.js'

const hash=value=>createHash('sha256').update(value).digest('hex')
const invalid='绑定码无效或已过期，请在网页版重新生成'
const ttl=5*60*1000
const check=(test,message)=>{if(!test)throw new Rule(message)}
const webOps=['wx.begin','wx.confirm','wx.cancel','wx.unlink']
const miniOps=['create','join','leave','cancel','sub','read']
const memberOps=[...miniOps,'add','profile','redeem','equip']
export const allowedInMini=(action,full=false)=>!action||(full?memberOps:miniOps).includes(action.type)
export const configured=id=>/^wx[a-f0-9]{16}$/.test(id)

// Inputs come from the runtime or a server-verified CloudBase provider.
export function wechatKey(runtime,appId){
 const {WX_APPID,WX_OPENID}=runtime
 if(!configured(appId)||WX_APPID!==appId||typeof WX_OPENID!=='string'||!WX_OPENID.trim())return null
 return hash('boardclub:wechat:v1:'+appId+':'+WX_OPENID)
}

// A club UID, display name or email is not a WeChat identifier. Use the same
// AppID + OpenID key as the original native entry to preserve prior bindings.
export function providerKey(profile,appId){
 if(!configured(appId))return null
 const providers=profile?.providers??profile?.identities
 if(!Array.isArray(providers))return null
 const matches=providers.filter(p=>(p?.id??p?.provider_id??p?.provider)===appId&&p?.bind!==false)
 if(matches.length!==1)return null
 const provider=matches[0]
 const openid=provider.provider_user_id||provider.providerUserId||profile.open_id
 if(typeof openid!=='string'||!/^[A-Za-z0-9_-]{8,128}$/.test(openid))return null
 return wechatKey({WX_APPID:appId,WX_OPENID:openid},appId)
}

// Both identities are verified outside the transaction. Re-check membership,
// uniqueness and pending confirmations on every compare-and-swap attempt.
export function linkCurrentWechat(state,uid,key,now){
 const member=state.members[uid]
 check(member&&key,'请先登录已有社员账号')
 check(!member.wechatKey||member.wechatKey===key,'当前社员已绑定其他微信，请先在网页版解除绑定')
 for(const [other,m] of Object.entries(state.members)){
  if(other!==uid)check(m.wechatKey!==key,'此微信已关联另一位社员')
  const t=m.wechatTicket
  if(t?.key&&t.expires>now&&(other===uid||t.key===key)){
   check(other===uid&&t.key===key,'已有待确认的绑定，请在网页取消或稍后再试')
  }
 }
 member.wechatKey=key
 delete member.wechatTicket
}

export function linkState(member,now){
 if(member.wechatKey)return {status:'linked'}
 const ticket=member.wechatTicket
 if(!ticket||ticket.expires<=now)return {status:'idle'}
 const {expires,checkCode}=ticket
 return checkCode?{status:'pending',expires,checkCode}:{status:'ready',expires}
}

// Web login starts a short-lived ticket. Only the original response contains
// the entry code. Confirming the comparison number requires a web session.
export function webLink(state,uid,action,now,canLink){
 if(!webOps.includes(action.type))return false
 check(canLink,'请使用网页版邮箱账号管理微信绑定')
 const member=state.members[uid]
 if(action.type==='wx.unlink'){
  check(member.wechatKey,'当前账号尚未绑定微信')
  delete member.wechatKey
  delete member.wechatTicket
  return {}
 }
 check(!member.wechatKey,'当前账号已绑定微信，请先解除绑定')
 if(action.type==='wx.cancel'){
  delete member.wechatTicket
  return {}
 }
 if(action.type==='wx.begin'){
  const pairCode=randomBytes(8).toString('hex').toUpperCase()
  member.wechatTicket={digest:hash(pairCode),expires:now+ttl}
  return {pairCode}
 }
 const ticket=member.wechatTicket
 check(ticket?.key&&ticket.expires>now&&ticket.checkCode===action.checkCode,'绑定请求已失效，请重新核对')
 check(!Object.values(state.members).some(m=>m.wechatKey===ticket.key),'此微信已关联另一位社员')
 member.wechatKey=ticket.key
 delete member.wechatTicket
 return {}
}

export function resolveMini(state,key,action,now,full=false){
 const members=Object.entries(state.members)
 const found=members.find(([,m])=>m.wechatKey===key)
 if(found){
  check(allowedInMini(action,full),'此操作需使用有权限的邮箱账号登录')
  return {uid:found[0]}
 }
 const pending=members.find(([,m])=>m.wechatTicket?.key===key&&m.wechatTicket.expires>now)
 if(pending){
  const {expires,checkCode}=pending[1].wechatTicket
  return {reply:{status:'pending',expires,checkCode}}
 }
 if(action?.type!=='wx.claim')return {reply:{status:'unbound'}}
 check(typeof action.code==='string'&&/^[0-9A-F]{16}$/.test(action.code),invalid)
 const digest=hash(action.code)
 const match=members.find(([,m])=>m.wechatTicket?.digest===digest&&m.wechatTicket.expires>now)
 check(match,invalid)
 const target=match[1]
 const ticket={key,expires:target.wechatTicket.expires,checkCode:String(randomInt(100000,1000000))}
 target.wechatTicket=ticket
 return {write:true,reply:{status:'pending',expires:ticket.expires,checkCode:ticket.checkCode}}
}
