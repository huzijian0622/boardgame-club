import CloudBase from '@cloudbase/manager-node'
const {TCB_ENV_ID:envId,TENCENTCLOUD_SECRET_ID:secretId,TENCENTCLOUD_SECRET_KEY:secretKey,TCB_REGION:region}=process.env
if(!envId||!secretId||!secretKey){
 console.log('::warning::未配置全部腾讯云 Secrets，仅完成构建，未发布。')
 process.exit(0)
}
const app=CloudBase.init({envId,secretId,secretKey,...(region?{region}:{})})
let failed=false
try{
 await app.hosting.uploadFiles({localPath:'dist',cloudPath:'/',entryFiles:['index.html'],parallel:4,prune:false,onFileFinish(err){if(err)failed=true}})
 if(failed)throw Error()
 console.log('CloudBase 上传完成，请打开托管域名验收。')
}catch(e){
 console.error('上传失败，请检查环境、地域和子用户权限。',String(e.code||'').replace(/[^a-zA-Z0-9_.-]/g,'').slice(0,60))
 process.exitCode=1
}
