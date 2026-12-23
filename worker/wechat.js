import {createHash,randomBytes,randomInt} from 'node:crypto'
import {Rule} from './club.js'

const hash=value=>createHash('sha256').update(value).digest('hex')
const invalid='绑定码无效或已过期，请在网页版重新生成'
const ttl=5*60*1000
const check=(test,message)=>{if(!test)throw new Rule(message)}
const webOps=['wx.begin','wx.confirm','wx.cancel','wx.unlink']
const miniOps=['create','join','leave','cancel','sub','read']
export const allowedInMini=action=>!action||miniOps.includes(action.type)
export const configured=id=>/^wx[a-f0-9]{16}$/.test(id)

// Only the trusted function runtime provides this context. There is no HTTP
// header, event property or client-supplied OpenID fallback.
export function wechatKey(runtime,appId){
 const {WX_APPID,WX_OPENID}=runtime
 if(!configured(appId)||WX_APPID!==appId||typeof WX_OPENID!=='string'||!WX_OPENID.trim())return null
 return hash('boardclub:wechat:v1:'+appId+':'+WX_OPENID)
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

export function resolveMini(state,key,action,now){
 const members=Object.entries(state.members)
 const found=members.find(([,m])=>m.wechatKey===key)
 if(found){
  check(allowedInMini(action),'请在网页版管理账号和商城')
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
