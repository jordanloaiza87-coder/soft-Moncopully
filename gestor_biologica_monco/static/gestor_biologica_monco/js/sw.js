/*
 * Service worker de Agrícola Moncopulli: modo sin conexión.
 *
 * - Páginas (GET): primero la red; si no hay red, la última copia guardada en el dispositivo.
 * - Archivos estáticos (CSS, JS, íconos): desde la copia guardada, actualizándose en segundo plano.
 * - Formularios (POST) sin red: se guardan en la cola "pendientes" (IndexedDB) y se vuelve a la
 *   página del formulario. monco-offline.js los envía al servidor cuando vuelve la conexión.
 *
 * Se entrega desde /sw.js (vista service_worker) para que controle toda la app.
 */
const VERSION = 'v3';
const CACHE_PAGINAS = 'monco-paginas-' + VERSION;
const CACHE_ESTATICOS = 'monco-estaticos-' + VERSION;
const ESPERA_RED_MS = 10000; // con señal débil, pasados 10 s se muestra la copia guardada

const DB_NOMBRE = 'monco-offline';
const DB_STORE = 'pendientes';

// Páginas que no se guardan (descargas, comprobaciones en vivo, administración)
function noSeGuarda(url) {
    return url.pathname.startsWith('/exportar/')
        || url.pathname.startsWith('/admin')
        || url.pathname === '/sw.js'
        || url.searchParams.has('check');
}

// ---------- IndexedDB ----------
function abrirDB() {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NOMBRE, 1);
        req.onupgradeneeded = () => {
            req.result.createObjectStore(DB_STORE, { keyPath: 'id', autoIncrement: true });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

async function guardarPendiente(item) {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).add(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// ---------- Ciclo de vida ----------
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const vigentes = [CACHE_PAGINAS, CACHE_ESTATICOS];
        for (const nombre of await caches.keys()) {
            if (nombre.startsWith('monco-') && !vigentes.includes(nombre)) await caches.delete(nombre);
        }
        await self.clients.claim();
    })());
});

// ---------- Peticiones ----------
self.addEventListener('fetch', (event) => {
    const req = event.request;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    if (req.method === 'POST') {
        // Solo formularios normales (navegación). El login y los fetch() de la app van directo.
        if (req.mode === 'navigate' && !url.pathname.startsWith('/login')) {
            event.respondWith(enviarOGuardar(req));
        }
        return;
    }
    if (req.method !== 'GET' || noSeGuarda(url)) return;

    if (url.pathname.startsWith('/static/')) {
        event.respondWith(estaticoDesdeCache(req));
        return;
    }
    if (url.searchParams.get('logout') === '1') {
        // Cerrar sesión: borrar las páginas guardadas de este usuario
        event.respondWith(fetch(req).then(async (resp) => {
            await caches.delete(CACHE_PAGINAS);
            return resp;
        }));
        return;
    }
    event.respondWith(redPrimero(req));
});

async function estaticoDesdeCache(req) {
    const cache = await caches.open(CACHE_ESTATICOS);
    const guardado = await cache.match(req);
    const deRed = fetch(req).then((resp) => {
        if (resp.ok) cache.put(req, resp.clone());
        return resp;
    }).catch(() => null);
    return guardado || (await deRed) || new Response('', { status: 504 });
}

function esGuardable(resp) {
    // Solo respuestas 200 propias: nunca una redirección al login guardada como si fuera la página
    return resp && resp.ok && resp.type === 'basic' && !resp.redirected;
}

async function buscarGuardado(cache, req) {
    const url = new URL(req.url);
    let resp = await cache.match(req.url);
    // Una búsqueda/filtro nunca abierto: mostrar la versión sin filtros de esa misma página
    if (!resp && url.search && req.mode === 'navigate') resp = await cache.match(url.origin + url.pathname);
    return resp;
}

async function redPrimero(req) {
    const cache = await caches.open(CACHE_PAGINAS);
    const deRed = fetch(req).then((resp) => {
        if (esGuardable(resp)) cache.put(req.url, resp.clone());
        return resp;
    });
    deRed.catch(() => {}); // evita avisos de "promesa no atendida" cuando gana la copia guardada

    // Si la red tarda mucho y hay copia guardada, mostrar la copia (la red igual actualiza la copia)
    const guardadoPromesa = buscarGuardado(cache, req);
    const tiempoAgotado = new Promise((resolve) => setTimeout(() => resolve('tarde'), ESPERA_RED_MS));
    try {
        const primero = await Promise.race([deRed, tiempoAgotado]);
        if (primero !== 'tarde') return primero;
        const guardado = await guardadoPromesa;
        if (guardado) return marcarSinConexion(guardado, req);
        return await deRed;
    } catch (e) {
        const guardado = await guardadoPromesa;
        if (guardado) return marcarSinConexion(guardado, req);
        if (req.mode === 'navigate') return paginaNoGuardada(req);
        return new Response('', { status: 503, statusText: 'Sin conexión' });
    }
}

// Marca la página servida desde el dispositivo para que monco-offline.js muestre el aviso
async function marcarSinConexion(resp, req) {
    if (req.mode !== 'navigate') return resp;
    const html = await resp.clone().text();
    const marca = '<script>window.MONCO_DESDE_CACHE = true;</script>';
    const nuevo = html.includes('<head>') ? html.replace('<head>', '<head>' + marca) : marca + html;
    return new Response(nuevo, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

function paginaNoGuardada(req) {
    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sin conexión · Moncopulli</title>
<style>body{font-family:system-ui,sans-serif;background:#f5e3cb;color:#0f2f1c;display:flex;min-height:100vh;
align-items:center;justify-content:center;margin:0;padding:20px;text-align:center}
.c{background:#fff;border-radius:14px;padding:28px;max-width:420px;box-shadow:0 6px 24px rgba(0,0,0,.12)}
a{display:inline-block;margin-top:14px;background:#0f2f1c;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none}</style>
</head><body><div class="c"><h2>Sin conexión</h2>
<p>Esta página todavía no está guardada en este dispositivo. Ábrela una vez con internet y después funcionará sin conexión.</p>
<a href="/inicio/">Ir a Inicio</a></div></body></html>`;
    return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

// Formularios: si no hay red, se guardan en la cola y se vuelve a la página del formulario
async function enviarOGuardar(req) {
    const copia = req.clone();
    try {
        return await fetch(req);
    } catch (e) {
        const datos = await copia.formData();
        const campos = [];
        for (const [clave, valor] of datos.entries()) campos.push([clave, valor]);
        await guardarPendiente({
            url: req.url,
            origen: req.referrer || req.url,
            campos,
            creado: Date.now(),
            estado: 'pendiente',
            avisado: false,
        });
        avisarClientes({ tipo: 'pendiente-guardado' });
        return Response.redirect(req.referrer || req.url, 303);
    }
}

async function avisarClientes(mensaje) {
    for (const cliente of await self.clients.matchAll({ includeUncontrolled: true })) cliente.postMessage(mensaje);
}

// ---------- Precarga de páginas (la pide monco-offline.js con conexión) ----------
self.addEventListener('message', (event) => {
    const datos = event.data || {};
    if (datos.tipo === 'precargar' && Array.isArray(datos.urls)) {
        event.waitUntil(precargar(datos.urls));
    }
});

async function precargar(urls) {
    const cache = await caches.open(CACHE_PAGINAS);
    for (const ruta of urls) {
        // Pausa entre páginas: el servidor gratis tiene poca CPU y el usuario tiene prioridad
        await new Promise((resolve) => setTimeout(resolve, 2500));
        try {
            const resp = await fetch(ruta, { credentials: 'same-origin' });
            if (esGuardable(resp)) await cache.put(new URL(ruta, self.location.origin).href, resp);
        } catch (e) {
            return; // sin red: se intentará en la próxima visita
        }
    }
}
