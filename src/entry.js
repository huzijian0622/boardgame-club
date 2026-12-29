// Native shares use i, official unlimited codes use scene, and WeChat
// forwards the full HTTPS URL of a registered ordinary QR rule in q.
export const home='https://insufficient-quail-d2c4637511257-1559374724.tcloudbaseapp.com/'
export const scanBase=home+'join.html'
export function scanURL(key){return scanBase+'?i='+key}
export function entryKey(query={}){
 const {i,scene,q}=query||{}
 const inputs=[i,scene,q].filter(v=>v!==undefined)
 if(!inputs.length)return undefined
 if(inputs.length!==1||typeof inputs[0]!=='string'||inputs[0].length>512)return ''
 try{
  if(q!==undefined){
   const url=decodeURIComponent(q)
   const prefix=scanURL('')
   return url.startsWith(prefix)?url.slice(prefix.length):''
  }
  return scene!==undefined?decodeURIComponent(scene):i
 }catch{return ''}
}

export const functionURL='https://insufficient-quail-d2c4637511257.api.tcloudbasegateway.com/v1/functions/boardclubV2'
export const configURL=home+'invitation-client.json'
export function isRoom(key){return typeof key==='string'&&/^r1[A-Za-z0-9_-]{22}$/.test(key)}
export function validName(value){
 return typeof value==='string'&&/^[\u3400-\u9fffA-Za-z0-9_·-]{1,12}$/.test(value)&&!/[0-9]{6}/.test(value)
}
export const nameTip='请用 1–12 个汉字、字母、数字或 _ · -，请勿填联系方式。'
export const nameNotice='昵称对持有邀请的人可见，无需真名。退出后从名单移除。'
export function displayName(){
 const list=['山雀','黑猫','飞鱼','星星','橘子','白熊','阿狸','竹子','可乐','方糖','青柠','小鹿']
 return list[Math.floor(Math.random()*list.length)]+String(Math.floor(100+Math.random()*900))
}
export function roomTitle(card){return card.when+' '+card.form.time+'｜《'+card.game.name+'》'+card.form.cap+' 人局，来占座'}
export function seatView(state){
 const mine=state.seats.find(s=>s.mine)
 const remaining=state.capacity-state.seats.length
 return {mine:mine?.name||'',host:!!mine?.host,remaining,full:remaining===0,
  label:state.cancelled?'本局已取消':state.closed?'报名已截止':remaining===0?'已满员':remaining+' 个空位',
  slots:state.seats.concat(Array.from({length:remaining},()=>({name:''}))).map((s,i)=>({...s,no:i+1}))}
}
