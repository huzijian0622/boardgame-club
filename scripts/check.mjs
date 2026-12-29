import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {games,searchGames,version} from '../src/library.js'
import {versions} from './club-art.mjs'
const read=file=>readFileSync('dist/'+file,'utf8')
const html=read('index.html')
assert.match(html,/云端桌游仓库/)
assert.match(html,/connect-src https:\/\/insufficient-quail-d2c4637511257-1559374724\.tcloudbaseapp\.com https:\/\/insufficient-quail-d2c4637511257\.api\.tcloudbasegateway\.com;/)
assert.equal(read('join.html'),html)
assert.deepEqual(Object.keys(JSON.parse(read('catalog-client.json'))),['key'])
assert.deepEqual(JSON.parse(read('invitation-client.json')),{key:''})
for(const path of Object.keys(versions))assert.ok(statSync('dist'+path).size>0)
const decode=s=>s.replace(/\\u([0-9a-f]{4})/gi,(_,n)=>String.fromCharCode(parseInt(n,16)))
for(const file of ['index.html','app.js','offline.html','cloud.js','admin.html','admin.js']){
 const data=decode(read(file))
 assert.doesNotMatch(data,/WECHAT_APP_SECRET|CLOUDBASE_APIKEY|clubCloud|微信绑定|测试账号|navigator\.clipboard|club\.session|club-room-1|预约|邀请卡|组局|报名|昵称|@qq\.com/)
 if(!file.startsWith('admin'))assert.doesNotMatch(data,/验证码|管理员邮箱|operatorToken|club-operator-1|\/auth\/v1/)
}
assert.match(read('admin.html'),/admin\.js\?v=[0-9a-f]{16}/)
assert.match(read('admin.js'),/club-operator-1/)
assert.match(read('app.js'),/club-library-1/)
assert.equal(JSON.parse(readFileSync('package.json')).version,version)
assert.deepEqual(games.map(g=>g.name),['卡坦岛','阿瓦隆','猎巫镇','狼人杀','箱庭喵喵','富饶之城','我是大老板'])
for(const name of ['荣耀之城','富饶之城','CiTadeLs','富饒之城'])assert.deepEqual(searchGames(name).map(g=>g.id),['g15'])
assert.equal(searchGames('','推理').length,3)
assert.deepEqual(searchGames('4人').map(g=>g.id),['g0','g12','g16'])
assert.deepEqual(searchGames('90 分钟').map(g=>g.id),['g0'])
console.log('PASS separate public, offline and admin builds, seven games, filters, no social or account features in library')
