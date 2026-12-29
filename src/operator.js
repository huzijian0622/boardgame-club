import {functionURL,configURL} from './entry.js'

const gateway=new URL(functionURL)
const authBase=gateway.origin+'/auth/v1/'
const env=gateway.hostname.split('.')[0]
// Session and email challenge live in this tab's memory only.
let access=''
async function auth(path,data){
 let response,body
 try{
  response=await fetch(authBase+path+'?client_id='+env,{method:'POST',redirect:'error',credentials:'omit',cache:'no-store',
   headers:{'Content-Type':'application/json','Accept-Language':'zh-CN','X-SDK-Version':'@cloudbase/js-sdk/4.2.2'},
   body:JSON.stringify(data),signal:AbortSignal.timeout(15000)})
  body=await response.json()
 }catch{throw Error('暂时无法连接邮箱验证服务，请检查网络。')}
 if(response.status===429)throw Error('请求过于频繁，请稍后再试。')
 if(!response.ok||body.error||body.code||body.error_code)throw Error(path==='verification'?'无法发送验证码，请确认是已注册的管理员邮箱。':'验证未通过，请使用最新验证码。')
 return body
}
export async function sendCode(email){
 const r=await auth('verification',{email,usage:'email',target:'USER'})
 if(!r.verification_id||r.is_user===false)throw Error('请使用已注册的管理员邮箱。')
 return async code=>{
  const ticket=await auth('verification/verify',{verification_id:r.verification_id,verification_code:code})
  if(!ticket.verification_token)throw Error('验证码已失效，请重新获取。')
  const account=await auth('signin',{username:email,verification_token:ticket.verification_token})
  if(!account.access_token)throw Error('登录未成功，请重新验证。')
  access=account.access_token
  try{return await request('manage')}catch(e){logout();throw e}
 }
}
export async function request(op,params={}){
 const config=await fetch(configURL,{redirect:'error',cache:'no-store',credentials:'omit'})
 const {key}=await config.json()
 if(!key)throw Error('仓库尚未配置，请检查云端设置。')
 let response,result
 try{
  response=await fetch(functionURL,{method:'POST',redirect:'error',cache:'no-store',credentials:'omit',
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
   body:JSON.stringify({...params,channel:'club-operator-1',op,operatorToken:access}),signal:AbortSignal.timeout(20000)})
  result=await response.json()
 }catch{throw Error('无法连接仓库，请检查网络并刷新核对。')}
 if(!response.ok)throw Error('暂时无法访问仓库，请检查云端配置。')
 if(result?.error&&typeof result.error==='string')throw Object.assign(Error(result.error),{code:result.code})
 if(op==='preview'&&result?.image)return result
 if(!Array.isArray(result?.items)||!Array.isArray(result?.tags))throw Error('无法读取仓库，请稍后重试。')
 return result
}
const previews=new Map()
export function privateCover(id){
 if(!previews.has(id)){
  const load=request('preview',{id}).then(r=>r.image).catch(e=>{previews.delete(id);throw e})
  previews.set(id,load)
 }
 return previews.get(id)
}
export function logout(){
 previews.clear()
 const token=access
 access=''
 if(token)auth('revoke',{token}).catch(()=>{})
}
export async function compress(file){
 if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>12*1024*1024)throw Error('请选择 12 MB 以内的 JPG、PNG 或 WebP 图片。')
 const source=new Image()
 const url=URL.createObjectURL(file)
 try{
  source.src=url
  await source.decode()
  if(!source.naturalWidth||!source.naturalHeight||source.naturalWidth*source.naturalHeight>50000000)throw Error()
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  for(const side of [800,640,480,320]){
   const scale=Math.min(1,side/Math.max(source.naturalWidth,source.naturalHeight))
   canvas.width=Math.max(1,Math.round(source.naturalWidth*scale))
   canvas.height=Math.max(1,Math.round(source.naturalHeight*scale))
   ctx.fillStyle='#172435';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(source,0,0,canvas.width,canvas.height)
   for(const quality of [.87,.74,.6]){
    const image=canvas.toDataURL('image/jpeg',quality)
    if(image.length<=140000)return image
   }
  }
  throw Error()
 }catch{throw Error('无法处理这张图片，试试更小的 JPG。')}
 finally{URL.revokeObjectURL(url)}
}
