import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {versions} from './scripts/club-art.mjs'
import {cp,readFile,readdir,writeFile} from 'node:fs/promises'
await cp('public','dist',{recursive:true})
const files={}
for(const f of await readdir('public')){
 const mime={otf:'font/otf',woff2:'font/woff2',webp:'image/webp',svg:'image/svg+xml'}[f.split('.').pop()]
 if(mime&&f!=='dice.webp')files['/'+f]='data:'+mime+';base64,'+(await readFile('public/'+f)).toString('base64')
}
const tag=source=>createHash('sha256').update(source).digest('hex').slice(0,16)
await build({entryPoints:['src/cloud.js'],bundle:true,minify:true,target:'es2021',outfile:'dist/cloud.js',define:{__CLUB_ENV__:JSON.stringify(process.env.TCB_ENV_ID||'insufficient-quail-d2c4637511257'),__CLUB_REGION__:JSON.stringify(process.env.TCB_REGION||'ap-shanghai')}})
const clientURL='/cloud.js?v='+tag(await readFile('dist/cloud.js'))
const {outputFiles}=await build({define:{__CLUB_CLOUD_URL__:JSON.stringify(clientURL)},entryPoints:['src/app.jsx'],bundle:true,write:false,outdir:'dist',target:'es2021',jsx:'automatic',minify:true,external:['/*.otf','/*.woff2','/*.webp']})
const js=outputFiles.find(f=>f.path.endsWith('.js')).text,css=outputFiles.find(f=>f.path.endsWith('.css')).text
const webJS='const clubMedia='+JSON.stringify(versions)+';function clubAsset(p){return clubMedia[p]?p+"?v="+clubMedia[p]:p}\n'+js
await writeFile('dist/app.js',webJS)
await writeFile('dist/app.css',css)
const html=await readFile('public/index.html','utf8')
// Version image preloads and entry files alongside their actual content.
const published=html.replace(/(\/app\.(js|css))\?v=[^"]+/g,(_,path,ext)=>path+'?v='+tag(ext==='js'?webJS:css))
 .replace(/href="(\/[^"]+\.(?:webp|svg))"/g,(attr,path)=>versions[path]?'href="'+path+'?v='+versions[path]+'"':attr)
await writeFile('dist/index.html',published)
let offline=html.replace(/<link .*?>|<script .*?<\/script>/g,'').replace('</head>',()=>'<style>'+css.replace(/url\(["']?(\/[^"')]+)["']?\)/g,(_,p)=>'url('+files[p]+')')+'a[href="/qr.png"]{display:none}</style></head>')
offline=offline.replace('</body>',()=>'<script>const files='+JSON.stringify(files)+';function clubAsset(p){if(files[p]?.startsWith("data:")&&URL.createObjectURL){const [hdr,raw]=files[p].split(",");files[p]=URL.createObjectURL(new Blob([Uint8Array.from(atob(raw),x=>x.charCodeAt(0))],{type:hdr.slice(5,-7)}))}return files[p]||p};'+js.replaceAll('</script','<\\/script')+'</script></body>')
await writeFile('dist/offline.html',offline)
