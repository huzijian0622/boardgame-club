import {build} from 'esbuild'
import {writeFile} from 'node:fs/promises'
await build({entryPoints:['worker/function.js'],platform:'node',format:'cjs',bundle:true,minify:true,target:'node18',outfile:'.function/index.js'})
await writeFile('.function/package.json',JSON.stringify({type:'commonjs',main:'index.js'}))
