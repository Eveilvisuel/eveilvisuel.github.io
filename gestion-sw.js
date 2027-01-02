const C="gestion-3ad63db9";
addEventListener("install",e=>{skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(["gestion","assets/fonts/montserrat.woff2"])))});
addEventListener("activate",e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith("gestion-")&&k!=C).map(k=>caches.delete(k)))).then(()=>clients.claim())));
addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!="GET")return;
 if(e.request.mode=="navigate"&&u.pathname=="/gestion")return e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put("gestion",k)))}return r}).catch(()=>caches.match("gestion")));
 if(u.host=="www.gstatic.com"&&u.pathname.startsWith("/firebasejs/")||u.pathname.endsWith("/montserrat.woff2"))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r})))});
