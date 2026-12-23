// Keep the H5 catalog paths as stable IDs. The WeChat packager skips .webp.
// This file is shared with the build step so packaged and hosted names match.
function nativePath(source){
 if(!source.endsWith('.webp'))return source
 return source.slice(0,-5)+(source==='/tumble.webp'||source.startsWith('/intro-')?'.png':'.jpg')
}
function hostedPath(source){
 return source.endsWith('.webp')?'/wx-'+nativePath(source).slice(1):source
}
module.exports={nativePath,hostedPath}
