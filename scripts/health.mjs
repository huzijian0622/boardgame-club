import manager from '@cloudbase/manager-node'
import sdk from '@cloudbase/node-sdk'
const {TCB_ENV_ID:env,TENCENTCLOUD_SECRET_ID:secretId,TENCENTCLOUD_SECRET_KEY:secretKey,TCB_REGION:region}=process.env
if(!env||!secretId||!secretKey)throw Error('Missing deployment config')
const config={secretId,secretKey,...(region?{region}:{})}
const api=manager.init({...config,envId:env})
const fn='boardclubV2'
// Only report predefined error categories. Never print raw events, SDK responses or logs.
function classify(value){
 return [...new Set(String(value).match(/Body is unusable|already been read|Body has already|Failed to parse URL|Cannot convert argument|Headers.append|Invalid URL|Cannot convert|non ISO-8859-1|byteString|fetch failed|Missing credentials|MISSING_CREDENTIALS|INVALID_PARAMS|env must|env not|MODULE_NOT_FOUND|Cannot find module|permission|unauthorized|not allowed|not found|invalid signature|invalid request|access denied|timeout|timed out|TypeError|ReferenceError|SyntaxError|not defined|cannot read properties|is not a function|collection does not exist|function not exist|internal error|function error|not supported|ECONNRESET|ENOTFOUND|超时|未授权|权限|不存在|调用失败|初始化失败|鉴权失败|没有开通|tcb:[A-Z][a-zA-Z]+/ig)||[])]
}
async function check(label,work){
 try{console.log(label,await work())}
 catch(e){
  let parsed
  try{parsed=JSON.parse(e.message)}catch{}
  const codes=[e.name,e.code,e.cause?.code,parsed?.code,e.status,e.statusCode].filter(s=>/^[a-zA-Z0-9_.-]{1,55}$/.test(s||''))
  console.log(label,'failed',codes,/^[a-zA-Z0-9_.-]{1,55}$/.test(e.code||'')?e.code:'unknown',classify(e.message),String(e.stack).split('\n').slice(1,4).map(line=>line.match(/^ +at ([\w.]+)/)?.[1]))}
}
await check('status',async()=>{
 const info=await api.functions.getFunctionDetail(fn)
 const {Status,Runtime,Handler,Timeout,CodeSize}=info
 console.log('API key injection',info.Environment?.Variables?.some(v=>v.Key==='CLOUDBASE_APIKEY')??'unspecified',Object.keys(info).filter(n=>/env|apiKey|auth|version|traffic/i.test(n)))
 return {Status,Runtime,Handler,Timeout,CodeSize}
})
await check('function call',async()=>{
 const client=sdk.init({...config,env})
 const {result}=await client.callFunction({name:fn,data:{action:{type:'health'}}})
 return result?.code==='AUTH'||result?.error==='请重新登录会员账号'?'login required':'response received'
})
process.exit()
