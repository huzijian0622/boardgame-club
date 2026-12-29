import {verifyGateway} from './public-client.mjs'
import assert from 'node:assert/strict'
import {functionURL} from '../src/entry.js'
const secret='fake.'+Buffer.from('{"role":"anon"}').toString('base64url')+'.client'
let calls=0
function setup(status,payload){
 globalThis.fetch=async(url,init)=>{
  calls++
  assert.equal(url,functionURL)
  assert.equal(init.headers.Authorization,'Bearer '+secret)
  assert.equal(JSON.parse(init.body).channel,'club-library-1')
  assert.equal(JSON.parse(init.body).op,'health')
  return Response.json(payload,{status})
 }
 calls=0
}
delete process.env.TCB_PUBLISHABLE_KEY
setup(403,{code:'ACCESS_DENIED',message:'private'})
await verifyGateway()
assert.equal(calls,0)
process.env.TCB_PUBLISHABLE_KEY=secret
for(const beforeDeploy of [true,false]){
 calls=0
 await assert.rejects(verifyGateway({beforeDeploy}),e=>e.message.includes('OPA')&&!e.message.includes('private')&&!e.message.includes(secret))
 assert.equal(calls,1)
}
setup(401,{code:'ACCESS_TOKEN_EXPIRED'})
await assert.rejects(verifyGateway({beforeDeploy:true}),/401/)
setup(200,{code:'STORE_INVALID'})
await verifyGateway({beforeDeploy:true})
setup(200,{ready:true,mode:'library'})
await verifyGateway({beforeDeploy:true})
await verifyGateway()
assert.equal(calls,2)
console.log('PASS missing configuration, access denial, function update and post-deploy health gate')
