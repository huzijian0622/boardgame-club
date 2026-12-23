const expired='邮箱登录已过期，请重新获取验证码'
function failure(message,kind=''){
 const e=new Error(message)
 e.kind=kind
 return e
}

function post(url,data,token){
 const wxLogin=url.includes('/provider/token?')||url.includes('/signin/with/provider?')
 const header={'Content-Type':'application/json','Accept-Language':'zh-CN'}
 if(token)header.Authorization='Bearer '+token
 return new Promise((resolve,reject)=>{
  const fail=e=>reject(failure(/domain list|合法域名|url not in/i.test(e?.errMsg||'')
   ?'请管理员将 CloudBase 网关添加到微信公众平台的 request 合法域名'
   :'网络连接失败，请检查网络后重试','network'))
  try{
   wx.request({url,method:'POST',data,header,timeout:18000,fail,
    success({data:body,statusCode}){
     if(typeof body==='string'){
      try{body=JSON.parse(body)}catch{body=null}
     }
     const code=String(body?.code||body?.error_code||body?.error||'').toUpperCase()
     if(statusCode===429||/EXCEED|TOO_MANY|RATE_LIMIT|FREQUENT/.test(code))
      return reject(failure('操作太频繁，请稍后再试'))
     if(/CAPTCHA/.test(code))return reject(failure('需要额外安全验证，请稍后重试或使用网页版'))
     if(token){
      if(statusCode===401||/^(AUTH_EXPIRED|AUTH_INPUT|AUTH_UNVERIFIED|AUTH_GUEST|ACCESS_TOKEN_EXPIRED|INVALID_ACCESS_TOKEN|ACCESS_TOKEN_INVALID|UNAUTHENTICATED|TOKEN_EXPIRED|INVALID_CREDENTIALS)$/.test(code))
       return reject(failure(expired,'expired'))
      if(code==='WX_EXPIRED'||code==='WX_PROOF')return reject(failure('微信登录已失效，请重新验证微信','wxExpired'))
      if(code==='WX_PROVIDER')return reject(failure('未核实当前小程序的微信身份，请联系社长（WX_PROVIDER）','wxProvider'))
      if(code==='NO_MEMBER')return reject(failure('该邮箱还没有社员记录，请选择注册新社员','member'))
      if(statusCode===403)return reject(failure('共享大厅访问被拒绝，请联系社长'))
      if(statusCode>=200&&statusCode<300&&body&&typeof body==='object')return resolve(body)
      return reject(failure('共享大厅连接失败，请稍后重试'))
     }
     if((statusCode>=200&&statusCode<300)&&!body?.error&&!body?.error_code&&!body?.code)return resolve(body||{})
     if(wxLogin){
      if(/PROVIDER_NOT_FOUND|PROVIDER_NOT_ENABLED|LOGIN_TYPE_DISABLED|LOGIN_METHOD_DISABLED|PROVIDER_NOT_EXIST/.test(code)||statusCode===404&&url.includes('/provider/token?'))
       return reject(failure('请管理员启用当前小程序的微信 OpenID 登录（WX_SETUP）','wxSetup'))
      if(/USER_NOT_EXIST|SIGNUP_DISABLED|NOT_REGISTERED|USER_NOT_REGISTERED/.test(code))
       return reject(failure('请管理员允许首次微信登录（WX_FIRST_LOGIN）','wxSetup'))
      const stage=url.includes('/provider/token?')?'WX_GRANT':'WX_SIGNIN'
      const reason=/^[A-Z_]{2,36}$/.test(code)?code:statusCode
      return reject(failure('微信验证未成功，请重新点击微信登录（'+stage+' · '+reason+'）'))
     }
     if(statusCode>=500||statusCode===408)return reject(failure('邮箱服务暂时不可用，请稍后重试','network'))
     if(url.includes('/token?'))return reject(failure(expired,'expired'))
     reject(failure(url.includes('/verification?')?'发送失败，请使用网页端已注册的邮箱或稍后重试':'验证码无效或已过期，请使用最新验证码'))
    }
   })
  }catch{fail()}
 })
}

module.exports={post,failure,expired}
