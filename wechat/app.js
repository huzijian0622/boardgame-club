const settings=require('./settings')
const env='insufficient-quail-d2c4637511257'
App({
  onLaunch(){
    let appId=''
    try{appId=wx.getAccountInfoSync().miniProgram.appId}catch(_){}
    this.demo=!settings.appId
    this.mismatch=!this.demo&&appId!==settings.appId
    if(!this.demo&&!this.mismatch&&wx.cloud)wx.cloud.init({env,traceUser:false})
  },
  async request(action,revision){
    if(this.demo)throw Error('当前是本地体验模式')
    if(this.mismatch)throw Error('小程序 AppID 不匹配，请联系社长')
    if(!wx.cloud)throw Error('请升级微信后再试')
    let result
    try{
      const data={channel:'wechat'}
      if(action)data.action=action
      else if(revision)data.revision=revision
      // An old function must reject the first read instead of enrolling a
      // second user from the runtime's fallback identity.
      else data.action={type:'wx.login'}
      result=(await wx.cloud.callFunction({name:'boardclubV2',data})).result
    }catch(e){
      const code=String(e?.errCode||'')
      const hint=/^-?[0-9]{1,9}$/.test(code)?'（'+code+'）':''
      throw Error('无法连接桌游社，请检查网络和微信公众平台账号关联'+hint)
    }
    if(!result)throw Error('未收到云端响应')
    if(result.error)throw Error(result.error)
    if(result.unchanged&&revision&&!action)return result
    if(result.me&&result.me.admin!==false)throw Error('请先更新桌游社云函数')
    if(!result.me&&!['unbound','pending'].includes(result.status))throw Error('请检查微信接入配置')
    return result
  }
})
