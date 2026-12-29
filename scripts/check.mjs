import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {games,places,searchGames,makeInvite,draft,readInvite,dateOptions,choose} from '../src/invite.js'
import {versions} from './club-art.mjs'
const read=file=>readFileSync('dist/'+file,'utf8')
const html=read('index.html')
assert.match(html,/桌游仓库与预约/)
assert.match(html,/connect-src https:\/\/insufficient-quail-d2c4637511257-1559374724\.tcloudbaseapp\.com https:\/\/insufficient-quail-d2c4637511257\.api\.tcloudbasegateway\.com;/)
assert.equal(read('join.html'),html)
assert.deepEqual(Object.keys(JSON.parse(read('invitation-client.json'))),['key'])
for(const path of Object.keys(versions))assert.ok(statSync('dist'+path).size>0)
for(const file of ['index.html','app.js','offline.html','cloud.js']){
 const data=read(file)
 assert.doesNotMatch(data,/WECHAT_APP_SECRET|CLOUDBASE_APIKEY|clubCloud|微信绑定|邮箱验证|测试账号|接收验证码|navigator\.clipboard|club\.session/)
}
assert.equal(read('cloud.js').trim(),'/* Retired in 3.2.0 */')
assert.deepEqual(games.map(g=>g.name),['卡坦岛','阿瓦隆','猎巫镇','狼人杀','箱庭喵喵','富饶之城','我是大老板'])
for(const name of ['荣耀之城','富饶之城','CiTadeLs','富饒之城'])assert.deepEqual(searchGames(name).map(g=>g.id),['g15'])
assert.equal(searchGames('','推理').length,3)
const now=Date.UTC(2026,11,31,15,56)
assert.equal(dateOptions(now).min,'2026-12-31')
for(const g of games){
 const form=draft(g,now)
 assert.equal(form.date,'2027-01-01')
 if(g.pending)assert.match(makeInvite(form,now).error,/人数/)
 for(let place=0;place<places.length;place++){
  const value={...form,cap:g.max||5,minutes:g.minutes||90,time:'23:59',place}
  const card=makeInvite({...value,email:'not-in-card',location:'not-in-card'},now)
  assert.equal(card.error,undefined)
  assert.match(card.span,/次日/)
  assert.deepEqual(readInvite(card.token,now),card)
  assert.equal(readInvite(card.token,card.start).expired,true)
  assert.equal(readInvite(card.token,card.end).ended,true)
  assert.doesNotMatch(JSON.stringify(card),/not-in-card/)
  assert.ok(makeInvite(value,card.start).error)
  assert.ok(makeInvite({...value,cap:31},now).error)
  assert.equal(choose(value,games[0]).cap,4)
 }
}
for(const bad of ['','v1.g0.20270230.1900.4.90.0','v1.g0.20270101.2400.4.90.0','v1.g0.20270101.1900.4.90.8','v1.g0.20270101.1900.8.90.1','v1.g0.20270101.1900.4.90.0?name=test','v1.g99.20270101.1900.4.90.0',{},null])assert.ok(readInvite(bad,now).error)
console.log('PASS static web, offline, seven games, alias, invitation format, expiry, malformed data and Beijing date boundaries')
