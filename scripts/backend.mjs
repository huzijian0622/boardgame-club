import CloudBase from '@cloudbase/manager-node'
const {TCB_ENV_ID:envId,TENCENTCLOUD_SECRET_ID:secretId,TENCENTCLOUD_SECRET_KEY:secretKey,TCB_REGION:region}=process.env
if(!envId||!secretId||!secretKey)throw Error('CloudBase configuration required')
const app=CloudBase.init({envId,secretId,secretKey,...(region?{region}:{})})
const name='boardclub_v2',fn='boardclubV2'
async function run(task,work){
 try{await work();console.log(task,'OK')}
 catch(e){console.error(task,String(e.code||'failed').slice(0,80),String(e.message).match(/(?:tcb|scf|cos|cam|flexdb):[a-z]+/ig)||[]);process.exitCode=1}
}
await run('database',async()=>{
 const db=app.database
 if(!(await db.checkCollectionExists(name)).Exists)await db.createCollection(name)
 await app.permission.modifyResourcePermission({resourceType:'collection',resource:name,permission:'ADMINONLY'})
})
await run('function lookup',async()=>{
 try{await app.functions.getFunctionDetail(fn)}
 catch(e){if(!/ResourceNotFound|FunctionNotFound|not exist|不存在/i.test(e.code+' '+e.message))throw e}
})
