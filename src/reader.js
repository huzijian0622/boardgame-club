import {configURL,functionURL} from './entry.js'
import {catalogClient} from './catalog-client.js'
export * from './library.js'

// This package can only request read-only catalog data and artwork.
export function reader(transport,storage){
 let key
 return catalogClient(async params=>{
  if(!key)key=(await transport(configURL)).key
  if(!key)throw Error('暂时无法更新仓库。')
  const response=await transport(functionURL,{channel:'club-library-1',...params},key)
  if(!response||response.code)throw Error('暂时无法更新仓库。')
  return response
 },storage)
}
