// Keep only the student shell and local reader assets. Never cache API or admin responses.
const assets=['/','/paperone.png','/students.webp','/exams.webp',
  '/notes/n-1.pdf','/notes/n-2.pdf','/notes/n-3.pdf','/notes/n-4.pdf',
  '/reader/pdf.min.mjs','/reader/pdf.worker.min.mjs'];
const name='paperone-reader-v3';
self.addEventListener('install',e=>e.waitUntil(
  caches.open(name).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil(Promise.all([caches.delete('paperone-reader-v1'), caches.delete('paperone-reader-v2'), self.clients.claim()])));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==self.location.origin||(!assets.includes(url.pathname) && !/^\/reader\/(cmaps|standard_fonts|wasm)\//.test(url.pathname)))return;
  e.respondWith((async()=>{
    const cache=await caches.open(name);
    try{
      const response=await fetch(e.request);
      if(response.ok)await cache.put(url.pathname,response.clone()).catch(()=>{});
      return response;
    }catch{return await cache.match(url.pathname) || Response.error();}
  })());
});
