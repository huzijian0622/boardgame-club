const settings=require('./settings')
const emailClient=require('./email')
const wechatClient=require('./wechat-auth')
const env='insufficient-quail-d2c4637511257'

// DevTools often reports -1 at the top level. Look for the SDK's more
// specific error without displaying request payloads, credentials or IDs.
function cloudFailure(e){
 const details=[e?.errMsg,e?.message,e?.cause?.errMsg,e?.cause?.message].filter(v=>typeof v==='string').join(' ')
 const codes=[e?.errCode,e?.code,e?.cause?.errCode]
 const pattern=/\b(?:errCode|errorCode|code)["']?\s*[:=]\s*["']?(-?\d{1,9})\b/ig
 let match
 while((match=pattern.exec(details)))codes.push(match[1])
 const numbers=codes.map(String).filter(v=>/^-?\d{1,9}$/.test(v))
 const code=numbers.find(v=>v!=='-1'&&v!=='0')||numbers[0]||'WX_CALL'
 let tip='微信云调用失败，请检查开发者工具的云开发日志'
 if(/invalid env|env[_ -]?(?:not[_ -]?found|invalid)|环境不存在|环境无效|environment.*not found/i.test(details))
  tip='微信未找到云环境，请改用社员邮箱登录'
 else if(code==='-601034'||/permission|unauthori[sz]ed|access denied|forbidden|无权限|权限不足|未授权|无权访问/i.test(details))
  tip='微信云调用被拒绝，请检查账号关联和云函数调用权限'
 else if(/function[_ -]?not[_ -]?found|function.*does not exist|云函数不存在/i.test(details))
  tip='当前环境找不到 boardclubV2 云函数'
 else if(/timeout|timed out|超时|network|网络|ENOTFOUND|connection reset/i.test(details))
  tip='微信云请求超时或网络异常，请检查网络后再刷新'
 else if(/not init|尚未初始化|未初始化/i.test(details))
  tip='微信云开发尚未初始化，请重新编译'
 return new Error(tip+'（'+code+'）')
}

App({
  onLaunch(){
    let appId=''
    try{appId=wx.getAccountInfoSync().miniProgram.appId}catch(_){}
    this.demo=!settings.appId
    this.mismatch=!this.demo&&appId!==settings.appId
    this.email=emailClient(env)
    this.wechat=wechatClient(env,settings.appId)
    this.nativeReady=false
  },
  async request(action,revision){
    if(this.demo)throw Error('当前是本地体验模式')
    if(this.mismatch)throw Error('小程序 AppID 不匹配，请联系社长')
    if(action?.type==='wx.link')return this.wechat.bind(this.email)
    if(this.email.active())return this.email.sync(action,revision)
    // Prefer authenticated HTTPS. Retain the legacy login only for installations
    // without the new provider. Never send a failed write to a second endpoint.
    let setupError
    if(!this.nativeReady&&wx.login&&wx.request){
      try{return await this.wechat.sync(action,revision)}
      catch(e){
        if(e.kind!=='wxSetup'||action||revision||!wx.cloud)throw e
        setupError=e
      }
    }
    if(!wx.cloud)throw Error('请升级微信后再试')
    let result
    try{
      if(!this.nativeReady){
        wx.cloud.init({env,traceUser:false})
        this.nativeReady=true
      }
      const data={channel:'wechat',client:'club-v3'}
      if(action)data.action=action
      else if(revision)data.revision=revision
      // An old function must reject the first read instead of enrolling a
      // second user from the runtime's fallback identity.
      else data.action={type:'wx.login'}
      result=(await wx.cloud.callFunction({name:'boardclubV2',config:{env},data})).result
    }catch(e){
      if(setupError)this.nativeReady=false
      throw setupError||cloudFailure(e)
    }
    if(typeof result==='string'){
      try{result=JSON.parse(result)}catch{throw Error('微信云函数返回异常（WX_RESPONSE）')}
    }
    if(!result)throw Error('未收到云端响应')
    if(result.error)throw Error(result.error)
    if(result.unchanged&&revision&&!action)return result
    if(result.me&&result.me.admin!==false)throw Error('请先更新桌游社云函数')
    if(!result.me&&!['unbound','pending'].includes(result.status))throw Error('请检查微信接入配置')
    return result
  }
})
