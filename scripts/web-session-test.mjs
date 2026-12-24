import assert from 'node:assert/strict'
import {createClient} from '../src/web-session.js'

function fixture({token,refresh,call,logout}={}){
 const calls={read:0,write:0,refresh:0}
 const auth={
  async getAccessToken(){return token?token():{accessToken:'fixture'}},
  async refreshSession(){
   calls.refresh++
   return refresh?refresh():{data:{session:true}}
  },
  async signOut(){return logout?.()}
 }
 const client=createClient({
  auth:()=>auth,
  async callFunction({data}){
   calls[data.action?'write':'read']++
   return call?call(calls,data):{result:{unchanged:true}}
  }
 })
 return {client,calls}
}
const stale={error:'unauthenticated',error_description:'credentials not found'}
const rejected={code:'INVALID_ACCESS_TOKEN'}
const deny=error=>()=>{throw error}
for(const [value,code] of [
 [stale,'SESSION_GATEWAY'],[{error:'invalid_grant'},'SESSION_GATEWAY'],
 [new Error('Failed to fetch'),'NETWORK'],[{error:'network_error'},'NETWORK'],
 [new Error('timeout'),'TIMEOUT'],[new Error('temporary service failure'),'IDENTITY_SERVICE']
]){
 const {client,calls}=fixture({token:deny(value)})
 assert.equal((await client.sync()).code,code)
 assert.deepEqual(calls,{read:0,write:0,refresh:0})
}
assert.equal((await fixture({token:()=>null}).client.sync()).code,'SESSION_EMPTY')
for(const failure of [deny(rejected),()=>({result:{code:'AUTH_EXPIRED'}})]){
 const {client,calls}=fixture({call:counts=>counts.read===1?failure():{result:{unchanged:true}}})
 assert.deepEqual(await client.sync(undefined,{rev:1}),{unchanged:true})
 assert.deepEqual(calls,{read:2,write:0,refresh:1})
 const recurring=fixture({call:failure})
 assert.ok(['SESSION_GATEWAY','AUTH_EXPIRED'].includes((await recurring.client.sync()).code))
 assert.deepEqual(recurring.calls,{read:2,write:0,refresh:1})
 for(const type of ['join','grantRC','redeem']){
  const mutation=fixture({call:failure})
  assert.ok((await mutation.client.sync({type})).error)
  assert.deepEqual(mutation.calls,{read:0,write:1,refresh:0})
 }
}
for(const [value,code] of [
 [{error:{code:'invalid_grant'}},'SESSION_GATEWAY'],[{data:{session:null}},'SESSION_GATEWAY'],
 [{error:{message:'Failed to fetch'}},'NETWORK'],[{error:{code:'SYS_TEMPORARY'}},'IDENTITY_SERVICE']
]){
 const {client,calls}=fixture({call:deny(rejected),refresh:()=>value})
 assert.equal((await client.sync()).code,code)
 assert.deepEqual(calls,{read:1,write:0,refresh:1})
}
{
 const {client,calls}=fixture({call:n=>n.read<=2?deny(rejected)():{result:{unchanged:true}}})
 const both=await Promise.all([client.sync(),client.sync()])
 assert.ok(both.every(v=>v.unchanged))
 assert.equal(calls.refresh,1)
}
await fixture({logout:()=>({error:{code:'unauthenticated'}})}).client.logout()
await assert.rejects(fixture({logout:deny(new Error('network error'))}).client.logout(),/network error/)
const classified=await fixture({call:deny({code:'FUNCTIONS_EXECUTE_FAIL',message:'sensitive value'})}).client.sync()
assert.equal(classified.code,'FUNCTION')
assert.doesNotMatch(classified.error,/sensitive value/)
console.log('PASS web session expiry, transport errors, bounded refresh, safe sign-out and no duplicate writes')
