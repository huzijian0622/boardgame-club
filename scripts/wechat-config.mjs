import {readFileSync,writeFileSync} from 'node:fs'
const appId=process.argv[2]==='demo'?'':process.argv[2]
if(appId!==''&&!/^wx[a-f0-9]{16}$/.test(appId))throw Error('仅填写微信小程序 AppID，格式为 wx 加 16 位十六进制字符')
const file='wechat/project.config.json'
const config=JSON.parse(readFileSync(file,'utf8'))
config.appid=appId||'touristappid'
writeFileSync(file,JSON.stringify(config,null,2)+'\n')
writeFileSync('project.config.json',JSON.stringify({...config,miniprogramRoot:'wechat/'},null,2)+'\n')
console.log('已更新小程序 AppID 配置')
