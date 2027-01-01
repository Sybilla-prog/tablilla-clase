'use strict';
// Cada versión conserva solo los archivos públicos del despacho.
const prefijo='catherine-despacho-';
const nombre=prefijo+'v1';
const raiz=self.registration.scope;
const recursos=['./','manifest.webmanifest','llave-32.png','llave-180.png','llave-192.png',
  'llave-512.png','llave-adaptable.png','llave.svg'];
const rutas=new Set(recursos.map(r=>new URL(r,raiz).href));

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(nombre);
    await cache.addAll([...rutas].map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const antiguas=(await caches.keys()).filter(k=>k.startsWith(prefijo)&&k!==nombre);
    await Promise.all(antiguas.map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  const peticion=event.request;
  if(peticion.method!=='GET')return;
  const url=new URL(peticion.url);
  url.search='';
  const clave=url.href===raiz+'index.html'?raiz:url.href;
  if(!rutas.has(clave))return;
  // Consulta primero la web para que las mejoras lleguen al volver a abrir.
  event.respondWith((async()=>{
    const cache=await caches.open(nombre);
    try{
      const resp=await fetch(peticion);
      if(resp.ok && !resp.redirected){
        await cache.put(clave,resp.clone()).catch(()=>{});
      }
      if(resp.status>=500)return (await cache.match(clave))||resp;
      return resp;
    }catch{
      return (await cache.match(clave))||Response.error();
    }
  })());
});
