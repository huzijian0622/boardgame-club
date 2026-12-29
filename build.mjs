import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {versions} from './scripts/club-art.mjs'
import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises'
await mkdir('dist',{recursive:true})
const files={}
const allowed=[...Object.keys(versions).map(p=>p.slice(1)),'heavy.otf','cinzel.woff2','berkshire-swash.woff2','oswald.woff2','OFL.txt','berkshire-swash-OFL.txt','cinzel-OFL.txt','oswald-OFL.txt']
for(const f of allowed){
 await copyFile('public/'+f,'dist/'+f)
 const mime={otf:'font/otf',woff2:'font/woff2',webp:'image/webp',svg:'image/svg+xml'}[f.split('.').pop()]
 if(mime)files['/'+f]='data:'+mime+';base64,'+(await readFile('public/'+f)).toString('base64')
}
const tag=source=>createHash('sha256').update(source).digest('hex').slice(0,16)
const {outputFiles}=await build({entryPoints:['src/app.jsx'],bundle:true,write:false,outdir:'dist',target:'es2021',jsx:'automatic',minify:true,external:['/*.otf','/*.woff2','/*.webp']})
const js=outputFiles.find(f=>f.path.endsWith('.js')).text,css=outputFiles.find(f=>f.path.endsWith('.css')).text
const webJS='const clubMedia='+JSON.stringify(versions)+';function clubAsset(p){return clubMedia[p]?p+"?v="+clubMedia[p]:p}\n'+js
await writeFile('dist/app.js',webJS)
await writeFile('dist/app.css',css)
// Replace the old public SDK entry point so old pages can't restart a session.
await writeFile('dist/cloud.js','/* Retired in 3.2.0 */\n')
const html=await readFile('public/index.html','utf8')
const published=html.replace('href="/logo.svg"','href="'+files['/logo.svg']+'"').replace(/(\/app\.(js|css))\?v=[^"]+/g,(_,path,ext)=>path+'?v='+tag(ext==='js'?webJS:css))
 .replace(/href="(\/[^"]+\.(?:webp|svg))"/g,(attr,path)=>versions[path]?'href="'+path+'?v='+versions[path]+'"':attr)
await writeFile('dist/index.html',published)
let offline=html.replace(/connect-src [^;]+/,"connect-src 'none'").replace(/<link .*?>|<script .*?<\/script>/g,'').replace('</head>',()=>'<style>'+css.replace(/url\(["']?(\/[^"')]+)["']?\)/g,(_,p)=>'url('+files[p]+')')+'</style></head>')
offline=offline.replace('</body>',()=>'<script>const files='+JSON.stringify(files)+';function clubAsset(p){if(files[p]?.startsWith("data:")&&URL.createObjectURL){const [hdr,raw]=files[p].split(",");files[p]=URL.createObjectURL(new Blob([Uint8Array.from(atob(raw),x=>x.charCodeAt(0))],{type:hdr.slice(5,-7)}))}return files[p]||p};'+js.replaceAll('</script','<\\/script')+'</script></body>')
await writeFile('dist/offline.html',offline)
import {configuration} from './scripts/public-client.mjs'
await configuration()
await writeFile('dist/invitation-client.json',JSON.stringify({key:''}))
await copyFile('dist/index.html','dist/join.html')

// Admin authentication is bundled separately, never in the member site or native app.
const adminBuild=await build({entryPoints:['src/admin.jsx'],bundle:true,write:false,outdir:'dist',
 target:'es2021',jsx:'automatic',minify:true,external:['/*.otf','/*.webp']})
let adminPage=await readFile('public/admin.html','utf8')
for(const file of adminBuild.outputFiles){
 const name='admin.'+file.path.split('.').at(-1)
 const contents=name.endsWith('.js')?'const clubAsset=p=>p;\n'+file.text:file.text
 await writeFile('dist/'+name,contents)
 adminPage=adminPage.replace('/'+name+'"','/'+name+'?v='+tag(contents)+'"')
}
await writeFile('dist/admin.html',adminPage)
