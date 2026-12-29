import {isRoom} from '../src/entry.js'
const endpoint='https://api.weixin.qq.com'
const codes=new Map()
let token,until=0
async function post(path,body){
 const response=await fetch(endpoint+path,{method:'POST',redirect:'error',signal:AbortSignal.timeout(4800),
  headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!response.ok)throw Error('WX_HTTP')
 return response
}
async function access(){
 if(token&&Date.now()<until)return token
 const auth=await (await post('/cgi-bin/stable_token',{grant_type:'client_credential',
  appid:'wx062d164fec94d586',secret:process.env.WECHAT_APP_SECRET,force_refresh:false})).json()
 if(!auth.access_token)throw Error('WX_AUTH_'+Number(auth.errcode))
 until=Date.now()+(Number(auth.expires_in)-240)*1000
 token=auth.access_token
 return token
}
export async function getCode(key){
 if(!isRoom(key))throw Error('INVALID')
 if(!process.env.WECHAT_APP_SECRET)return {code:'RULE_ONLY'}
 const version=process.env.WECHAT_CODE_VERSION==='release'?'release':'trial'
 const id=version+key
 if(codes.has(id))return codes.get(id)
 const response=await post('/wxa/getwxacodeunlimit?access_token='+encodeURIComponent(await access()),{
  scene:key,page:'pages/club/index',check_path:version==='release',env_version:version,width:430})
 const image=Buffer.from(await response.arrayBuffer())
 const mime=image[0]===255&&image[1]===216?'jpeg':image.readUInt32BE(0)===0x89504e47?'png':''
 if(!mime){
  const code=Number(JSON.parse(image.toString()).errcode)
  if([40001,42001,40014].includes(code))until=0
  throw Error('WX_CODE_'+code)
 }
 if(image.length>256000)throw Error('WX_SIZE')
 const result={version,image:'data:image/'+mime+';base64,'+image.toString('base64')}
 if(codes.size>=24)codes.delete(codes.keys().next().value)
 codes.set(id,result)
 return result
}
