import manager from '@cloudbase/manager-node'
import sdk from '@cloudbase/node-sdk'
const {TCB_ENV_ID:env,TENCENTCLOUD_SECRET_ID:secretId,TENCENTCLOUD_SECRET_KEY:secretKey,TCB_REGION:region}=process.env
if(!env||!secretId||!secretKey)throw Error('Missing deployment config')
const config={secretId,secretKey,...(region?{region}:{})}
const api=manager.init({...config,envId:env})
const fn='boardclubV2'
// Only report predefined error categories. Never print raw events, SDK responses or logs.
function classify(value){
 return [...new Set(String(value).match(/INVALID_PARAMS|env must|env not|MODULE_NOT_FOUND|Cannot find module|permission|unauthorized|not allowed|not found|invalid signature|invalid request|access denied|timeout|timed out|TypeError|ReferenceError|SyntaxError|not defined|cannot read properties|is not a function|collection does not exist|function not exist|internal error|function error|not supported|ECONNRESET|ENOTFOUND|超时|未授权|权限|不存在|调用失败|初始化失败|鉴权失败|没有开通|tcb:[A-Z][a-zA-Z]+/ig)||[])]
}
async function check(label,work){
 try{console.log(label,await work())}
 catch(e){console.log(label,'failed',/^[a-zA-Z0-9_.-]{1,55}$/.test(e.code||'')?e.code:'unknown',classify(e.message))}
}
await check('status',async()=>{
 const {Status,Runtime,Handler,Timeout,CodeSize}=await api.functions.getFunctionDetail(fn)
 return {Status,Runtime,Handler,Timeout,CodeSize}
})
await check('recent function errors',async()=>{
 const time=offset=>new Date(Date.now()+offset*3600000).toISOString().slice(0,19).replace('T',' ')
 const {LogResults}=await api.log.searchClsLog({queryString:'"boardclubV2"',StartTime:time(-16),EndTime:time(8),Limit:50})
 return {count:LogResults.Results.length,categories:classify(LogResults.Results.map(row=>row.Content))}
})
await check('function call',async()=>{
 const client=sdk.init({...config,env})
 const {result}=await client.callFunction({name:fn,data:{action:{type:'health'}}})
 return result?.health|| (result?.error==='请重新登录会员账号'?'login required':'response received')
})
process.exit()
