// App consent is separate from WeChat's own privacy contract and OS permissions.
const key='club.privacy'
const revision='3.1.3'
const sections=[
 ['谁在提供服务','桌游社原生小程序由微信公示的运营主体和社团负责人提供服务。浏览仓库、查看商城和访客体验无需登录。请不要在昵称、地点或备注中填写电话、住址等私密信息。'],
 ['登录与账号关联','微信登录使用临时登录凭证和微信身份标识（OpenID）核验身份、查找绑定关系。登录服务可能生成云端用户记录。邮箱登录使用你填写的邮箱和验证码核验身份。绑定微信需单独确认，绑定后在网页和小程序共用社员资料。我们不读取微信通讯录、微信昵称或微信头像。'],
 ['预约与社团展示','我们保存你填写的昵称、所选头像、组局时间、地点、备注、预约和候补信息。已登录社员能看到活动详情及参与者昵称、头像。分享邀请会带上组局编号。订阅、通知和兑换记录用于提醒及展示个人权益。管理员可以查看社员昵称、头像、社员编号和发放记录，用于管理 rc 和补录头像。'],
 ['可选的系统权限','仅在访客体验中点击「选择本机封面」后，才请求选择相册图片。所选图片仅作本次本机预览，不上传。仅在你点击「加入日历」后，才请求把活动时间、地点和备注写入手机日历，不读取日历内容。拒绝任一权限不影响其他功能。复制链接或绑定码只写入剪贴板。'],
 ['独立测试账号','登录时使用微信临时凭证取得腾讯云访问权限，再提交专用测试账号和密码进行校验。无需绑定社员，桌游社不保存测试密码明文。测试使用虚拟社员、模拟场次和模拟 rc，不产生真实预约或可领取奖品。测试操作保存在本次页面内存中，退出测试或页面销毁即重置。'],
 ['存储、共享与安全','我们通过 HTTPS 使用腾讯云 CloudBase 在中国境内提供身份验证、数据存储和服务运行。微信和腾讯云会为安全与排障处理必要的网络和请求日志。除上述服务、你选择的分享和依法需要外，不对外提供个人信息，不出售个人信息。'],
 ['保存期限','社员资料和业务记录仅在提供服务、维护活动历史、处理争议或履行法定义务所需期限内保留。超出期限后删除或匿名化。登录状态和同意版本可能保存在本机。退出登录会清除本机登录状态，已写入的日历事项可自行在系统日历删除。'],
 ['你的选择与联系我们','可在「我的」查看预约、订阅和兑换记录，在「个人设置」更正资料。使用邮箱登录可管理微信绑定。在本页可撤回同意并退出，系统权限可在微信或手机设置中关闭。撤回不影响之前已完成的处理，也不会自动删除云端记录。如需查询、复制、更正、删除信息、注销账号或投诉，请联系社团负责人，或通过下方微信平台隐私指引公示的联系方式提出。我们核实身份后依法处理。'],
 ['未成年人及指引更新','未成年人请在监护人指导下使用。不满十四周岁的用户请勿自行注册或提交个人信息。监护人可按上述方式联系我们申请删除。若处理目的、方式或信息范围有重大变化，我们将更新指引并重新征求同意。']
].map(([title,body])=>({title,body}))
const initial={privacyPage:'',privacyAgreed:false,privacyVersion:revision,privacySections:sections}
function accepted(){
 try{return wx.getStorageSync(key)===revision}catch{return false}
}
const methods={
 requireConsent(next){
  if(this.data.privacyAgreed)return false
  if(!this.data.privacyPage){
   this.resumeConsent=next
   this.setData({privacyPage:'ask'})
  }
  return true
 },
 readPrivacy(){this.setData({privacyPage:'guide'})},
 backPrivacy(){this.setData({privacyPage:this.resumeConsent?'ask':''})},
 declinePrivacy(){
  this.resumeConsent=null
  this.setData({privacyPage:''})
 },
 acceptPrivacy(){
  if(this.data.privacyPage!=='ask'||!this.resumeConsent)return
  const resume=this.resumeConsent
  this.resumeConsent=null
  try{wx.setStorageSync(key,revision)}catch{}
  this.setData({privacyAgreed:true,privacyPage:''})
  return resume()
 },
 platformGuide(){
  const fail=()=>wx.showToast({title:'平台指引暂不可用，请联系社团负责人',icon:'none'})
  if(!wx.openPrivacyContract)return fail()
  wx.openPrivacyContract({fail})
 },
 withdrawPrivacy(){
  if(this.data.busy||!this.data.privacyAgreed)return
  wx.showModal({title:'撤回隐私授权？',content:'将退出登录并清除本机的登录状态和体验数据。云端记录会保留，如需删除请联系社团负责人。',confirmText:'撤回授权',success:r=>{
   if(!r.confirm||this.disposed||this.data.busy)return
   try{wx.removeStorageSync(key)}catch{
    return wx.showToast({title:'保存失败，请清除小程序本地数据',icon:'none'})
   }
   this.resumeConsent=null
   this.localSample=null
   this.setData({privacyAgreed:false,privacyPage:'',demo:false})
   this.logout()
  }})
 },
 // Let WeChat present its own contract when required. A local acceptance
 // never substitutes for the platform or the phone's permission prompt.
 optionalPrivacy(fn){
  if(this.requireConsent(()=>this.optionalPrivacy(fn)))return
  const success=()=>{if(!this.disposed&&this.data.privacyAgreed)fn()}
  const fail=()=>wx.showToast({title:'未授权，仍可使用其他功能',icon:'none'})
  if(!wx.requirePrivacyAuthorize)return wx.showToast({title:'请升级微信后再使用此功能',icon:'none'})
  wx.requirePrivacyAuthorize({success,fail})
 }
}
module.exports={initial,methods,accepted}
