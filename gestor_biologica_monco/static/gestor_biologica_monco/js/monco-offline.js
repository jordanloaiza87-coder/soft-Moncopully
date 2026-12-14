/*
 * Modo sin conexión de Agrícola Moncopulli (lado de la página).
 *
 * - Registra el service worker (/sw.js).
 * - Muestra un indicador: "Sin conexión", "N cambios por sincronizar", errores.
 * - Cuando vuelve la red, envía al servidor los formularios guardados sin conexión, en orden.
 * - Con conexión, guarda en el dispositivo las páginas principales para usarlas sin internet.
 */
(function () {
    'use strict';
    if (!('serviceWorker' in navigator) || !window.indexedDB) return;

    var DB_NOMBRE = 'monco-offline';
    var DB_STORE = 'pendientes';
    var PRECARGA_CADA_MS = 6 * 60 * 60 * 1000; // refrescar copias guardadas cada 6 horas
    var PAGINAS_PRINCIPALES = [
        '/inicio/', '/rendimiento/', '/inseminacion/', '/inseminacion/nueva/', '/inseminacion/masiva/',
        '/inseminacion/diagnostico/', '/linaje/', '/pajuelas/', '/pajuelas/nueva/', '/bovino/nuevo/',
        '/verificar/', '/informes/', '/informes/ingreso-masivo/', '/usuarios/'
    ];
    var NOMBRES = {
        '/inseminacion/nueva/': 'Nueva inseminación',
        '/inseminacion/masiva/': 'Inseminación masiva',
        '/inseminacion/diagnostico/': 'Diagnóstico de preñez',
        '/inseminacion/': 'Inseminación',
        '/pajuelas/nueva/': 'Nuevo lote de pajuelas',
        '/pajuelas/': 'Pajuelas',
        '/bovino/nuevo/': 'Nuevo bovino',
        '/linaje/': 'Linaje',
        '/rendimiento/': 'Rendimiento',
        '/verificar/': 'Verificación',
        '/usuarios/': 'Usuarios',
        '/informes/ingreso-masivo/': 'Ingreso masivo'
    };
    var sincronizando = false;
    var esLogin = location.pathname.indexOf('/login') === 0;

    // ---------- Instalar como aplicación (PC, Android, iPhone) ----------
    var eventoInstalar = null;
    var esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    function yaInstalada() {
        return window.matchMedia('(display-mode: standalone)').matches ||
            window.matchMedia('(display-mode: window-controls-overlay)').matches ||
            navigator.standalone === true;
    }
    window.addEventListener('beforeinstallprompt', function (ev) {
        ev.preventDefault();          // mostramos nuestro propio botón
        eventoInstalar = ev;
        pintarInstalar();
    });
    window.addEventListener('appinstalled', function () {
        eventoInstalar = null;
        pintarInstalar();
        mostrarToast('✓ Moncopulli quedó instalada. Ábrela desde el escritorio o el menú Inicio.', 7000);
    });

    // ---------- IndexedDB ----------
    function abrirDB() {
        return new Promise(function (resolve, reject) {
            var req = indexedDB.open(DB_NOMBRE, 1);
            req.onupgradeneeded = function () {
                req.result.createObjectStore(DB_STORE, { keyPath: 'id', autoIncrement: true });
            };
            req.onsuccess = function () { resolve(req.result); };
            req.onerror = function () { reject(req.error); };
        });
    }
    function operar(modo, fn) {
        return abrirDB().then(function (db) {
            return new Promise(function (resolve, reject) {
                var tx = db.transaction(DB_STORE, modo);
                var resultado = fn(tx.objectStore(DB_STORE));
                tx.oncomplete = function () { resolve(resultado && resultado.result); };
                tx.onerror = function () { reject(tx.error); };
            });
        });
    }
    function listar() { return operar('readonly', function (s) { return s.getAll(); }); }
    function borrar(id) { return operar('readwrite', function (s) { s.delete(id); }); }
    function actualizar(item) { return operar('readwrite', function (s) { s.put(item); }); }
    function borrarTodo() { return operar('readwrite', function (s) { s.clear(); }); }

    // ---------- Utilidades ----------
    function cookie(nombre) {
        var m = document.cookie.match('(^|;)\\s*' + nombre + '=([^;]*)');
        return m ? decodeURIComponent(m[2]) : '';
    }
    function esc(t) {
        return String(t).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function describir(item) {
        var ruta = new URL(item.url).pathname;
        var nombre = NOMBRES[ruta] || 'Cambio en ' + ruta;
        var accion = '';
        (item.campos || []).forEach(function (c) { if (c[0] === 'accion' && typeof c[1] === 'string') accion = c[1]; });
        if (accion) nombre += ' (' + accion.replace(/_/g, ' ') + ')';
        return nombre;
    }
    function hora(ms) {
        var d = new Date(ms);
        return d.toLocaleDateString('es-CL') + ' ' + d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    }
    function sinConexion() { return !navigator.onLine || window.MONCO_DESDE_CACHE === true; }

    // ---------- Interfaz ----------
    var estilos = document.createElement('style');
    estilos.textContent = [
        '#moncoOff{position:fixed;left:12px;bottom:12px;z-index:99999;font:600 13px system-ui,sans-serif;display:none}',
        '#moncoOff .pill{display:flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:9px 14px;cursor:pointer;',
        'box-shadow:0 4px 14px rgba(0,0,0,.22);color:#fff;background:#0f2f1c}',
        '#moncoOff .pill.off{background:#8a2b1d}#moncoOff .pill.pend{background:#b7791f}#moncoOff .pill.err{background:#9b1c1c}',
        '#moncoOff .dot{width:9px;height:9px;border-radius:50%;background:#fff;opacity:.85}',
        '#moncoOffPanel{display:none;position:absolute;left:0;bottom:48px;width:min(92vw,380px);max-height:60vh;overflow:auto;',
        'background:#fff;color:#1d2b22;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.25);padding:14px;font-weight:400}',
        '#moncoOffPanel h4{margin:0 0 6px;font-size:15px}#moncoOffPanel p{margin:4px 0 10px;font-size:13px;color:#4a5a50}',
        '#moncoOffPanel .it{border-top:1px solid #eee;padding:8px 0;font-size:13px}',
        '#moncoOffPanel .it small{color:#6b7a70;display:block}#moncoOffPanel .it .e{color:#9b1c1c;display:block;margin-top:3px}',
        '#moncoOffPanel button{border:0;border-radius:7px;padding:6px 10px;cursor:pointer;font-size:12px;margin:4px 6px 0 0}',
        '#moncoOffPanel .b1{background:#0f2f1c;color:#fff}#moncoOffPanel .b2{background:#eee;color:#333}',
        '#moncoInstalar{position:fixed;right:14px;bottom:14px;z-index:99999;display:none;align-items:center;gap:8px;',
        'border:0;border-radius:999px;padding:11px 18px;cursor:pointer;font:700 14px system-ui,sans-serif;color:#fff;',
        'background:linear-gradient(135deg,#1f6b3a,#0f2f1c);box-shadow:0 6px 18px rgba(15,47,28,.35)}',
        '#moncoInstalar:hover{filter:brightness(1.1)}#moncoInstalar svg{width:18px;height:18px}',
        '#moncoToast{position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:99999;background:#0f2f1c;color:#fff;',
        'padding:11px 16px;border-radius:10px;font:500 14px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);',
        'max-width:90vw;text-align:center;display:none}'
    ].join('');
    document.head.appendChild(estilos);

    var raiz = document.createElement('div');
    raiz.id = 'moncoOff';
    raiz.innerHTML = '<div id="moncoOffPanel"></div><button type="button" class="pill"><span class="dot"></span><span class="txt"></span></button>';
    var toast = document.createElement('div');
    toast.id = 'moncoToast';

    function mostrarToast(texto, ms) {
        toast.textContent = texto;
        toast.style.display = 'block';
        clearTimeout(mostrarToast.t);
        mostrarToast.t = setTimeout(function () { toast.style.display = 'none'; }, ms || 4500);
    }

    var botonInstalar = document.createElement('button');
    botonInstalar.id = 'moncoInstalar';
    botonInstalar.type = 'button';
    botonInstalar.title = 'Instalar Moncopulli en este equipo';
    botonInstalar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" ' +
        'stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>' +
        '<span>Instalar app</span>';
    botonInstalar.addEventListener('click', function () {
        if (eventoInstalar) {
            eventoInstalar.prompt();
            eventoInstalar.userChoice.then(function () { eventoInstalar = null; pintarInstalar(); });
        } else if (esIOS) {
            alert('Para instalar Moncopulli en el iPhone o iPad:\n\n1. Toca el botón Compartir (cuadrado con flecha hacia arriba).\n' +
                '2. Elige "Agregar a pantalla de inicio".\n3. Toca "Agregar".');
        }
    });
    function pintarInstalar() {
        var visible = !yaInstalada() && (eventoInstalar || esIOS);
        botonInstalar.style.display = visible ? 'flex' : 'none';
    }

    function pintar() {
        return listar().then(function (items) {
            var pendientes = items.filter(function (i) { return i.estado === 'pendiente'; });
            var errores = items.filter(function (i) { return i.estado === 'error'; });
            var pill = raiz.querySelector('.pill');
            var txt = raiz.querySelector('.txt');
            pill.className = 'pill';
            if (errores.length) {
                pill.className += ' err';
                txt.textContent = errores.length + (errores.length === 1 ? ' cambio con error' : ' cambios con error');
            } else if (pendientes.length) {
                pill.className += ' pend';
                txt.textContent = (sincronizando ? 'Sincronizando… ' : '') + pendientes.length +
                    (pendientes.length === 1 ? ' cambio por sincronizar' : ' cambios por sincronizar');
            } else if (sinConexion()) {
                pill.className += ' off';
                txt.textContent = 'Sin conexión · datos guardados';
            }
            raiz.style.display = (errores.length || pendientes.length || sinConexion()) ? 'block' : 'none';
            pintarPanel(items);
            return items;
        }).catch(function () {});
    }

    function pintarPanel(items) {
        var panel = document.getElementById('moncoOffPanel');
        var html = '';
        if (sinConexion()) {
            html += '<h4>Sin conexión</h4><p>Puedes seguir trabajando: las páginas que ya abriste se muestran desde este ' +
                'dispositivo y lo que guardes se enviará automáticamente cuando vuelva la red.' +
                (esLogin ? ' Si ya habías iniciado sesión en este dispositivo, entra directo a <a href="/inicio/">Inicio</a>.' : '') +
                '</p>';
        }
        if (items.length) {
            html += '<h4>Cambios guardados en el dispositivo</h4>';
            items.forEach(function (it) {
                html += '<div class="it"><strong>' + esc(describir(it)) + '</strong><small>' + hora(it.creado) +
                    (it.estado === 'pendiente' ? ' · pendiente' : '') + '</small>' +
                    (it.estado === 'error' ? '<span class="e">No se pudo guardar: ' + esc(it.error || 'error desconocido') +
                        '</span><button class="b1" data-reintentar="' + it.id + '">Reintentar</button>' : '') +
                    '<button class="b2" data-borrar="' + it.id + '">Descartar</button></div>';
            });
            html += '<button class="b1" data-sincronizar="1">Sincronizar ahora</button>';
        }
        panel.innerHTML = html;
    }

    raiz.addEventListener('click', function (ev) {
        var t = ev.target;
        var panel = document.getElementById('moncoOffPanel');
        if (t.closest('.pill')) {
            panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
            return;
        }
        if (t.dataset.borrar) {
            if (confirm('¿Descartar este cambio? No se enviará al servidor.')) borrar(Number(t.dataset.borrar)).then(pintar);
        } else if (t.dataset.reintentar) {
            listar().then(function (items) {
                var it = items.filter(function (i) { return i.id === Number(t.dataset.reintentar); })[0];
                if (!it) return;
                it.estado = 'pendiente';
                delete it.error;
                return actualizar(it);
            }).then(sincronizar);
        } else if (t.dataset.sincronizar) {
            sincronizar();
        }
    });

    // ---------- Sincronización ----------
    function sincronizar() {
        if (sincronizando || !navigator.onLine) return Promise.resolve();
        var trabajo = function () { return enviarPendientes(); };
        if (navigator.locks && navigator.locks.request) {
            return navigator.locks.request('monco-sincronizar', { ifAvailable: true }, function (lock) {
                return lock ? trabajo() : null;
            });
        }
        return trabajo();
    }

    function enviarPendientes() {
        sincronizando = true;
        var enviados = 0, fallidos = 0, detenido = false;
        return listar().then(function (items) {
            var cola = items.filter(function (i) { return i.estado === 'pendiente'; }).sort(function (a, b) { return a.id - b.id; });
            if (!cola.length) return;
            pintar();
            return cola.reduce(function (cadena, item) {
                return cadena.then(function () {
                    if (detenido) return;
                    return enviarUno(item).then(function (r) {
                        if (r === 'ok') { enviados++; return borrar(item.id); }
                        if (r === 'sin-red' || r === 'sin-sesion') { detenido = r; return; }
                        fallidos++;
                        item.estado = 'error';
                        item.error = r;
                        return actualizar(item);
                    });
                });
            }, Promise.resolve());
        }).then(function () {
            sincronizando = false;
            if (enviados) mostrarToast('✓ ' + enviados + (enviados === 1 ? ' cambio sincronizado' : ' cambios sincronizados') +
                ' con el servidor. Recarga la página para verlos.', 6000);
            if (fallidos) mostrarToast(fallidos + ' cambio(s) no se pudieron guardar. Toca el indicador para ver el detalle.', 7000);
            if (detenido === 'sin-sesion') mostrarToast('Tu sesión expiró: inicia sesión para enviar los cambios pendientes.', 7000);
            return pintar();
        }).catch(function () { sincronizando = false; pintar(); });
    }

    function asegurarTokenCsrf(item) {
        if (cookie('csrftoken')) return Promise.resolve();
        // Sin cookie de seguridad: abrir la página del formulario la vuelve a crear
        return fetch(item.origen || item.url, { credentials: 'same-origin' }).catch(function () {});
    }

    function enviarUno(item) {
        return asegurarTokenCsrf(item).then(function () {
            var datos = new FormData();
            (item.campos || []).forEach(function (c) {
                if (c[0] === 'csrfmiddlewaretoken') return;
                if (c[1] instanceof Blob) datos.append(c[0], c[1], c[1].name || 'archivo');
                else datos.append(c[0], c[1]);
            });
            return fetch(item.url, {
                method: 'POST',
                body: datos,
                credentials: 'same-origin',
                headers: { 'X-CSRFToken': cookie('csrftoken') }
            });
        }).then(function (resp) {
            var ruta = new URL(resp.url).pathname;
            if (ruta.indexOf('/login') === 0 || ruta.indexOf('/esperando-permisos') === 0) return 'sin-sesion';
            if (resp.status === 403) return 'el servidor rechazó el envío (permiso o seguridad vencida).';
            if (resp.status >= 500) return 'error del servidor (' + resp.status + ').';
            if (resp.redirected) return 'ok';
            return resp.text().then(function (html) {
                var doc = new DOMParser().parseFromString(html, 'text/html');
                var alerta = doc.querySelector('.alert-danger');
                var texto = alerta ? alerta.textContent.trim() : '';
                return texto ? texto : 'ok';
            });
        }).catch(function () { return 'sin-red'; });
    }

    // ---------- Precarga de páginas para usarlas sin conexión ----------
    function precargar() {
        if (esLogin || sinConexion() || !navigator.serviceWorker.controller) return;
        var ultima = Number(localStorage.getItem('moncoPrecarga') || 0);
        if (Date.now() - ultima < PRECARGA_CADA_MS) return;
        localStorage.setItem('moncoPrecarga', String(Date.now()));
        navigator.serviceWorker.controller.postMessage({ tipo: 'precargar', urls: PAGINAS_PRINCIPALES });
    }

    // ---------- Cerrar sesión ----------
    document.addEventListener('click', function (ev) {
        var enlace = ev.target.closest && ev.target.closest('a[href*="logout=1"]');
        if (!enlace) return;
        if (!navigator.onLine) {
            ev.preventDefault();
            alert('Sin conexión: para cerrar sesión necesitas internet. Tu sesión sigue guardada en este dispositivo.');
            return;
        }
        ev.preventDefault();
        listar().then(function (items) {
            var pend = items.filter(function (i) { return i.estado === 'pendiente'; }).length;
            if (pend && !confirm('Tienes ' + pend + ' cambio(s) sin sincronizar. Si cierras sesión se descartarán. ¿Cerrar sesión igual?')) return;
            return borrarTodo().then(function () {
                localStorage.removeItem('moncoPrecarga');
                location.href = enlace.href;
            });
        }).catch(function () { location.href = enlace.href; });
    }, true);

    // ---------- Arranque ----------
    function iniciar() {
        document.body.appendChild(raiz);
        document.body.appendChild(toast);
        document.body.appendChild(botonInstalar);
        pintarInstalar();

        // Aviso del formulario recién guardado sin conexión
        listar().then(function (items) {
            var nuevos = items.filter(function (i) { return !i.avisado; });
            if (nuevos.length) {
                mostrarToast('Guardado sin conexión. Se enviará automáticamente cuando vuelva la red.', 6000);
                nuevos.forEach(function (i) { i.avisado = true; actualizar(i); });
            }
        }).catch(function () {});

        pintar().then(function () { sincronizar(); });
        navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function () {
            return navigator.serviceWorker.ready;
        }).then(function () {
            // Precargar recién cuando el usuario lleva un rato en la app (no compite con el inicio de sesión)
            setTimeout(function () {
                if (window.requestIdleCallback) requestIdleCallback(precargar, { timeout: 10000 });
                else precargar();
            }, 45000);
        }).catch(function () {});

        navigator.serviceWorker.addEventListener('message', function (ev) {
            if (ev.data && ev.data.tipo === 'pendiente-guardado') pintar();
        });
        window.addEventListener('online', function () {
            window.MONCO_DESDE_CACHE = false;
            pintar();
            sincronizar();
        });
        window.addEventListener('offline', pintar);
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible') sincronizar();
        });
        setInterval(function () {
            listar().then(function (items) {
                if (items.some(function (i) { return i.estado === 'pendiente'; })) sincronizar();
            }).catch(function () {});
        }, 30000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();
