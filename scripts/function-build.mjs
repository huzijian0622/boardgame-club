import {build} from 'esbuild'
await build({entryPoints:['worker/function.js'],platform:'node',format:'cjs',bundle:true,minify:true,target:'node18',outfile:'.function/index.js'})
import {writeFile} from 'node:fs/promises'
await writeFile('.function/package.json',JSON.stringify({type:'commonjs',main:'index.js'}))
