/* =====================================================================
   Agrícola Moncopulli — Buscador de animales y escáner de arete
   ---------------------------------------------------------------------
   · moncoEscaner.abrir(cfg)      Cámara a pantalla completa que lee el
                                  código de barras / QR del arete o el
                                  número impreso (reconocimiento de texto).
   · moncoBuscador(select, op)    Convierte un <select> largo en un
                                  buscador con botón "Escanear arete".
   · moncoBotonEscanear(input, op) Agrega el botón de cámara a un campo.
   · moncoCoincidencias(texto, items) Cruza lo leído con los códigos.
   Las librerías de la cámara se descargan solo al abrir el escáner.
   ===================================================================== */
(function() {
    'use strict';

    const LIB_CODIGOS = 'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js';
    const LIB_TEXTO = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    const ICONO_ESCANER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8v8"/><path d="M11 8v8"/><path d="M15 8v8"/><path d="M18 8v8"/></svg>';
    const ICONO_BUSCAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
    const ICONO_EDITAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    const ICONO_TEXTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V4h3"/><path d="M17 4h3v3"/><path d="M20 17v3h-3"/><path d="M7 20H4v-3"/><path d="M9 9h6"/><path d="M12 9v7"/></svg>';

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    // Para comparar códigos se ignoran guiones, espacios y mayúsculas
    function norm(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
    function vibrar(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
    function cargarScript(src) {
        return new Promise(function(ok, falla) {
            const previo = document.querySelector('script[src="' + src + '"]');
            if (previo) {
                if (previo.dataset.cargado) return ok();
                previo.addEventListener('load', ok);
                previo.addEventListener('error', falla);
                return;
            }
            const s = document.createElement('script');
            s.src = src;
            s.onload = function() { s.dataset.cargado = '1'; ok(); };
            s.onerror = falla;
            document.head.appendChild(s);
        });
    }

    /* Cruza un texto leído (código de barras, QR o número impreso) con una lista
       de elementos { codigo }. Devuelve las coincidencias, la exacta primero. */
    function coincidencias(texto, items) {
        const t = norm(texto);
        if (!t) return [];
        items.forEach(function(it) {
            if (it._n === undefined) {
                it._n = norm(it.codigo);
                it._num = (String(it.codigo).match(/\d+/g) || []).join('');
            }
        });
        const exacta = items.filter(function(it) { return it._n === t; });
        if (exacta.length) return exacta;
        // Primero: el texto leído completo (sin espacios) dentro del código. Ej.: "58 713" -> DE-08-140-58713
        if (t.length >= 4) {
            const fuertes = items.filter(function(it) { return it._n.indexOf(t) !== -1 || t.indexOf(it._n) !== -1; });
            if (fuertes.length) return fuertes.slice(0, 8);
        }
        // Si no, por cada número de 3 o más dígitos leído en el arete
        const numeros = String(texto).match(/\d{3,}/g) || [];
        return items.filter(function(it) {
            return numeros.some(function(n) {
                return it._num === n || it._num.endsWith(n) || (it._num.length >= 3 && n.endsWith(it._num));
            });
        }).slice(0, 8);
    }

    /* =================================================================
       LECTURA DEL NÚMERO IMPRESO EN EL ARETE (con votación)
       ---------------------------------------------------------------
       En fotos reales el arete suele estar inclinado, con números
       chicos y texto escrito a mano alrededor: ninguna lectura sale
       completa. Por eso se lee varias veces (girando la imagen y con
       distintos modos), se juntan todos los números captados y cada
       animal recibe puntaje según cuántos de esos números contiene su
       código. Se detiene apenas hay un ganador claro.
       ================================================================= */
    function prepararImagen(origen, grados, binario) {
        // Ampliar: el lector funciona mejor con números de ~60 px de alto o más
        const escala = Math.max(1, Math.min(3, 330 / origen.height));
        const W = Math.round(origen.width * escala), H = Math.round(origen.height * escala);
        const c = document.createElement('canvas');
        c.width = W; c.height = H;
        const x = c.getContext('2d');
        x.fillStyle = '#fff';
        x.fillRect(0, 0, W, H);
        x.translate(W / 2, H / 2);
        x.rotate(grados * Math.PI / 180);
        x.filter = 'grayscale(1) contrast(1.8)';
        x.drawImage(origen, -W / 2, -H / 2, W, H);
        if (binario) {
            x.setTransform(1, 0, 0, 1, 0, 0);
            const d = x.getImageData(0, 0, W, H), p = d.data;
            let suma = 0;
            for (let i = 0; i < p.length; i += 4) suma += p[i];
            const umbral = (suma / (p.length / 4)) * 0.7;
            for (let i = 0; i < p.length; i += 4) { const g = p[i] < umbral ? 0 : 255; p[i] = p[i + 1] = p[i + 2] = g; }
            x.putImageData(d, 0, 0);
        }
        return c;
    }
    // Puntaje: suma de los largos de los números leídos (3+ dígitos) presentes en el código del animal
    function puntuar(items, fragmentos) {
        items.forEach(function(it) {
            if (it._num === undefined) { it._n = norm(it.codigo); it._num = (String(it.codigo).match(/\d+/g) || []).join(''); }
        });
        const largos = Object.keys(fragmentos).filter(function(f) { return f.length >= 3; });
        const cortos = Object.keys(fragmentos).filter(function(f) { return f.length === 2; });
        return items.map(function(it) {
            let p = 0;
            largos.forEach(function(f) { if (it._num.indexOf(f) !== -1) p += f.length * (it._num.endsWith(f) ? 1.2 : 1); });
            if (p > 0) cortos.forEach(function(f) { if (it._num.indexOf(f) !== -1) p += 0.3; });
            return { item: it, puntaje: p };
        }).filter(function(x) { return x.puntaje > 0; }).sort(function(a, b) { return b.puntaje - a.puntaje; });
    }
    function esGanadorClaro(rk) {
        if (!rk.length || rk[0].puntaje < 4) return false;
        return rk.length === 1 || rk[0].puntaje >= rk[1].puntaje * 1.6;
    }
    async function leerArete(canvas, items, alProgreso) {
        await cargarScript(LIB_TEXTO);
        if (!window._moncoOcr) {
            window._moncoOcr = await window.Tesseract.createWorker('eng');
            await window._moncoOcr.setParameters({ tessedit_char_whitelist: '0123456789 ' });
        }
        const w = window._moncoOcr;
        // Orden elegido probando con fotos reales de aretes (inclinados en ambos sentidos)
        const variantes = [
            [0, false, '7'], [0, false, '6'], [12, false, '11'], [-12, false, '11'],
            [12, false, '6'], [-12, false, '6'], [16, false, '11'], [-16, false, '11'],
            [8, true, '11'], [-8, true, '11'], [0, true, '6']
        ];
        const fragmentos = {};
        let mejorTexto = '';
        let ranking = [];
        for (let i = 0; i < variantes.length; i++) {
            if (alProgreso) alProgreso(i + 1, variantes.length);
            const v = variantes[i];
            await w.setParameters({ tessedit_pageseg_mode: v[2] });
            const res = await w.recognize(prepararImagen(canvas, v[0], v[1]));
            const texto = (res.data.text || '').replace(/\s+/g, ' ').trim();
            (texto.match(/\d+/g) || []).forEach(function(n) { if (n.length >= 2) fragmentos[n] = (fragmentos[n] || 0) + 1; });
            // También los pares de números separados por un espacio ("58 713" -> "58713")
            (texto.match(/\d{2,}\s\d{2,}/g) || []).forEach(function(par) { fragmentos[par.replace(/\s/g, '')] = 1; });
            const digitos = (texto.match(/\d{3,}/g) || []).join(' ');
            if (digitos.replace(/\s/g, '').length > mejorTexto.replace(/\s/g, '').length) mejorTexto = digitos;
            if (items) {
                ranking = puntuar(items, fragmentos);
                if (i >= 1 && esGanadorClaro(ranking)) break;
            } else if (mejorTexto.replace(/\s/g, '').length >= 4) {
                break;
            }
        }
        return { texto: mejorTexto, fragmentos: Object.keys(fragmentos), ranking: ranking };
    }

    /* =================================================================
       ESCÁNER (cámara a pantalla completa)
       cfg = {
         titulo, subtitulo,
         items: [{ codigo, titulo, meta, avatar }]   // contra qué se compara
         alElegir(item) -> texto opcional             // al reconocer un elemento
         directo(texto) -> { ok, msg }                // sin lista: usa lo leído tal cual
         continuo: true                               // seguir escaneando (escaneo masivo)
       }
       ================================================================= */
    const escaner = (function() {
        let modal = null, lector = null, cfg = null, leyendo = false;
        let leidos = {};     // evita procesar el mismo código varias veces seguidas
        let contador = 0;

        function crear() {
            if (modal) return;
            modal = document.createElement('div');
            modal.className = 'scan-modal';
            modal.hidden = true;
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.innerHTML =
                '<div class="scan-top"><div><strong class="scan-titulo"></strong><small class="scan-sub"></small></div>' +
                    '<span class="scan-contador" hidden></span>' +
                    '<button type="button" class="scan-cerrar" aria-label="Cerrar">✕</button></div>' +
                '<div class="scan-view"><div id="monco-scan-video"></div><div class="scan-marco"><span></span></div></div>' +
                '<div class="scan-panel">' +
                    '<div class="scan-estado">Iniciando cámara…</div>' +
                    '<div class="scan-candidatos"></div>' +
                    '<div class="scan-botones">' +
                        '<button type="button" class="btn-primary scan-ocr">' + ICONO_TEXTO + 'Leer número impreso</button>' +
                        '<button type="button" class="mc-btn scan-listo" hidden>Listo</button>' +
                    '</div>' +
                '</div>';
            document.body.appendChild(modal);
            modal.querySelector('.scan-cerrar').addEventListener('click', cerrar);
            modal.querySelector('.scan-listo').addEventListener('click', cerrar);
            modal.querySelector('.scan-ocr').addEventListener('click', leerNumero);
            modal.querySelector('.scan-candidatos').addEventListener('click', function(e) {
                const b = e.target.closest('button[data-i]');
                if (!b) return;
                const it = this._lista[parseInt(b.getAttribute('data-i'), 10)];
                elegido(it);
            });
            document.addEventListener('keydown', function(e) { if (e.key === 'Escape' && modal && !modal.hidden) cerrar(); });
        }
        function estado(txt, tipo) {
            const el = modal.querySelector('.scan-estado');
            el.textContent = txt;
            el.className = 'scan-estado' + (tipo ? ' ' + tipo : '');
            if (tipo === 'ok') { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
        }
        function candidatos(lista) {
            const el = modal.querySelector('.scan-candidatos');
            el._lista = lista || [];
            el.innerHTML = (lista || []).map(function(it, i) {
                return '<button type="button" data-i="' + i + '"><span class="mc-avatar">' + esc(it.avatar || '♀') + '</span>' +
                    '<strong>' + esc(it.titulo || it.codigo) + '</strong><small>' + esc(it.meta || '') + '</small></button>';
            }).join('');
        }
        function actualizarContador() {
            const el = modal.querySelector('.scan-contador');
            el.hidden = !cfg.continuo || contador === 0;
            el.textContent = contador + (contador === 1 ? ' agregada' : ' agregadas');
        }
        function elegido(it) {
            vibrar(70);
            candidatos([]);
            const msg = cfg.alElegir ? cfg.alElegir(it) : null;
            if (cfg.continuo) {
                if (msg && msg.ok === false) { estado(msg.msg, 'error'); return; }
                contador++;
                actualizarContador();
                const texto = ((msg && msg.msg) || (it.titulo || it.codigo) + ' agregada').replace(/[.\s]+$/, '');
                estado('✓ ' + texto + '. Escanee la siguiente.', 'ok');
            } else {
                estado('Encontrada: ' + (it.titulo || it.codigo), 'ok');
                setTimeout(cerrar, 350);
            }
        }
        function procesar(texto) {
            texto = String(texto || '').trim();
            if (!texto) return;
            const clave = norm(texto);
            if (leidos[clave] && Date.now() - leidos[clave] < 4000) return;
            leidos[clave] = Date.now();
            vibrar(35);
            if (!cfg.items) {
                const r = cfg.directo ? cfg.directo(texto) : { ok: true, msg: texto };
                if (r.ok) { contador++; actualizarContador(); }
                estado((r.ok ? '✓ ' : '') + r.msg, r.ok ? 'ok' : 'error');
                if (!cfg.continuo && r.ok) setTimeout(cerrar, 350);
                return;
            }
            const lista = coincidencias(texto, cfg.items);
            if (lista.length === 1) return elegido(lista[0]);
            if (!lista.length) {
                candidatos([]);
                estado('Se leyó "' + texto + '", pero no coincide con ningún registro. Intente de nuevo.', 'error');
                return;
            }
            estado('Se leyó "' + texto + '". Toque la correcta:', 'ok');
            candidatos(lista);
        }
        async function leerNumero() {
            const video = modal.querySelector('#monco-scan-video video');
            const btn = modal.querySelector('.scan-ocr');
            if (!video || leyendo) return;
            leyendo = true;
            btn.disabled = true;
            estado('Leyendo el número… (la primera vez tarda unos segundos)');
            try {
                // Recorta del video exactamente lo que la persona ve dentro del marco verde.
                // El video se muestra con "object-fit: cover", así que se convierte la posición
                // del marco en pantalla a coordenadas del video.
                const vw = video.videoWidth, vh = video.videoHeight;
                const rv = video.getBoundingClientRect();
                const rm = modal.querySelector('.scan-marco').getBoundingClientRect();
                const escala = Math.max(rv.width / vw, rv.height / vh);
                const despX = (rv.width - vw * escala) / 2, despY = (rv.height - vh * escala) / 2;
                let sx = (rm.left - rv.left - despX) / escala, sy = (rm.top - rv.top - despY) / escala;
                let sw = rm.width / escala, sh = rm.height / escala;
                sx = Math.max(0, sx); sy = Math.max(0, sy);
                sw = Math.min(vw - sx, sw); sh = Math.min(vh - sy, sh);
                if (!(sw > 20 && sh > 20)) { sw = vw * 0.85; sh = vh * 0.4; sx = (vw - sw) / 2; sy = (vh - sh) / 2; }
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(sw); canvas.height = Math.round(sh);
                canvas.getContext('2d').drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

                const r = await leerArete(canvas, cfg.items, function(n, total) {
                    estado('Leyendo el número… (' + n + '/' + total + ')');
                });
                if (cfg.items) {
                    const rk = r.ranking;
                    if (rk.length && esGanadorClaro(rk)) {
                        elegido(rk[0].item);
                    } else if (rk.length) {
                        estado('Números leídos: ' + r.texto + '. Toque la correcta:', 'ok');
                        candidatos(rk.slice(0, 5).map(function(x) { return x.item; }));
                    } else {
                        estado(r.texto
                            ? 'Se leyó "' + r.texto + '", pero no coincide con ningún registro. Acerque el arete y vuelva a intentar.'
                            : 'No se distinguió ningún número. Acerque el arete, que quede derecho dentro del marco y vuelva a intentar.', 'error');
                    }
                } else if (!r.texto) {
                    estado('No se distinguió ningún número. Acerque el arete y vuelva a intentar.', 'error');
                } else {
                    delete leidos[norm(r.texto)];
                    procesar(r.texto);
                }
            } catch (e) {
                estado('No se pudo leer el número. Revise la conexión a internet e intente de nuevo.', 'error');
            }
            leyendo = false;
            btn.disabled = false;
        }
        async function abrir(config) {
            cfg = config || {};
            crear();
            if (!window.isSecureContext || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
                alert('La cámara solo funciona si la página se abre con https (por ejemplo, el link del túnel de Cloudflare) o en localhost.');
                return;
            }
            leidos = {};
            contador = 0;
            modal.querySelector('.scan-titulo').textContent = cfg.titulo || 'Escanear arete';
            modal.querySelector('.scan-sub').textContent = cfg.subtitulo || 'Apunte al código de barras, QR o número impreso';
            modal.querySelector('.scan-listo').hidden = !cfg.continuo;
            candidatos([]);
            actualizarContador();
            modal.hidden = false;
            document.body.classList.add('scan-abierto');
            estado('Iniciando cámara…');
            try {
                await cargarScript(LIB_CODIGOS);
                lector = new window.Html5Qrcode('monco-scan-video', { verbose: false, experimentalFeatures: { useBarCodeDetectorIfSupported: true } });
                await lector.start(
                    { facingMode: 'environment' },
                    { fps: 12, qrbox: function(w, h) { return { width: Math.round(w * 0.8), height: Math.round(Math.min(h * 0.45, w * 0.5)) }; } },
                    procesar,
                    function() {}
                );
                estado(cfg.continuo
                    ? 'Escanee los aretes uno tras otro. Si solo tienen número impreso, toque "Leer número impreso".'
                    : 'Apunte al código de barras o QR del arete. Si solo tiene número impreso, toque "Leer número impreso".');
            } catch (err) {
                estado('No se pudo abrir la cámara. Revise que el navegador tenga permiso para usarla.', 'error');
            }
        }
        async function cerrar() {
            if (!modal) return;
            modal.hidden = true;
            document.body.classList.remove('scan-abierto');
            if (lector) {
                try { if (lector.isScanning) await lector.stop(); lector.clear(); } catch (e) {}
                lector = null;
            }
            if (cfg && cfg.alCerrar) cfg.alCerrar(contador);
        }
        return { abrir: abrir, cerrar: cerrar };
    })();

    /* =================================================================
       BUSCADOR: reemplaza un <select> largo por un campo de búsqueda.
       Las <option> pueden tener data-codigo (lo que se busca/escanea)
       y data-meta (texto secundario). El <select> queda oculto y sigue
       enviando el valor, así que la vista de Django no cambia.
       op = { placeholder, escanear, avatar, tituloEscaner, vacio }
       ================================================================= */
    function buscador(select, op) {
        if (!select || select._moncoBuscador) return select && select._moncoBuscador;
        op = op || {};
        const items = Array.from(select.options).filter(function(o) { return o.value; }).map(function(o) {
            const codigo = o.getAttribute('data-codigo') || o.textContent.trim();
            return {
                id: o.value,
                codigo: codigo,
                titulo: o.getAttribute('data-titulo') || codigo,
                meta: o.getAttribute('data-meta') || '',
                avatar: o.getAttribute('data-avatar') || op.avatar || '•',
                _buscar: norm(codigo + ' ' + (o.getAttribute('data-meta') || '') + ' ' + o.textContent)
            };
        });

        // El <select> sigue en la página (para el formulario) pero no se ve
        select.classList.add('nb-oculto');
        select.setAttribute('tabindex', '-1');
        const requerido = { valor: select.required };
        select.required = false;

        const caja = document.createElement('div');
        caja.className = 'nb-buscador';
        caja.innerHTML =
            '<div class="nb-elegida" hidden><div class="nb-pick">' +
                '<span class="mc-avatar"></span>' +
                '<div class="nb-pick-info"><strong></strong><small></small></div>' +
                '<button type="button" class="mc-icon-btn nb-cambiar" title="Cambiar" aria-label="Cambiar">' + ICONO_EDITAR + '</button>' +
            '</div></div>' +
            '<div class="nb-combo">' +
                '<div class="nb-combo-row">' +
                    '<div class="mc-search">' + ICONO_BUSCAR + '<input type="text" autocomplete="off" inputmode="search"></div>' +
                    (op.escanear ? '<button type="button" class="btn-primary nb-scan-btn">' + ICONO_ESCANER + '<span>Escanear arete</span></button>' : '') +
                '</div>' +
                '<div class="nb-results" role="listbox"></div>' +
            '</div>';
        select.parentNode.insertBefore(caja, select.nextSibling);

        const input = caja.querySelector('input');
        input.placeholder = op.placeholder || 'Buscar…';
        const lista = caja.querySelector('.nb-results');
        const combo = caja.querySelector('.nb-combo');
        const elegidaEl = caja.querySelector('.nb-elegida');
        let resultados = [], resaltado = 0;

        function mostrarElegido(it) {
            elegidaEl.querySelector('.mc-avatar').textContent = it.avatar;
            elegidaEl.querySelector('strong').textContent = it.titulo;
            elegidaEl.querySelector('small').textContent = it.meta;
            combo.hidden = true;
            elegidaEl.hidden = false;
            const pick = elegidaEl.querySelector('.nb-pick');
            pick.classList.remove('nb-pop'); void pick.offsetWidth; pick.classList.add('nb-pop');
        }
        function elegir(it, silencioso) {
            select.value = it.id;
            mostrarElegido(it);
            lista.classList.remove('open');
            caja.classList.remove('nb-error');
            if (!silencioso) {
                vibrar(50);
                select.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }
        function limpiar() {
            select.value = '';
            elegidaEl.hidden = true;
            combo.hidden = false;
            input.value = '';
            select.dispatchEvent(new Event('change', { bubbles: true }));
        }
        function pintar() {
            const q = norm(input.value);
            resultados = (q ? items.filter(function(it) { return it._buscar.indexOf(q) !== -1; }) : items).slice(0, 8);
            resaltado = 0;
            lista.innerHTML = resultados.length
                ? resultados.map(function(it, i) {
                    return '<button type="button" data-i="' + i + '" class="' + (i === 0 ? 'hl' : '') + '">' +
                        '<span class="mc-avatar">' + esc(it.avatar) + '</span><strong>' + esc(it.titulo) + '</strong><small>' + esc(it.meta) + '</small></button>';
                }).join('')
                : '<div class="nb-none">' + esc(op.vacio || 'Sin resultados.') + '</div>';
            lista.classList.add('open');
        }
        input.addEventListener('input', pintar);
        input.addEventListener('focus', pintar);
        input.addEventListener('keydown', function(e) {
            const b = lista.querySelectorAll('button');
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (!b.length) return;
                resaltado = (resaltado + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length;
                b.forEach(function(x, i) { x.classList.toggle('hl', i === resaltado); });
                b[resaltado].scrollIntoView({ block: 'nearest' });
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (resultados[resaltado]) elegir(resultados[resaltado]);
            } else if (e.key === 'Escape') {
                lista.classList.remove('open');
            }
        });
        lista.addEventListener('click', function(e) {
            const b = e.target.closest('button[data-i]');
            if (b) elegir(resultados[parseInt(b.getAttribute('data-i'), 10)]);
        });
        document.addEventListener('click', function(e) { if (!combo.contains(e.target)) lista.classList.remove('open'); });
        caja.querySelector('.nb-cambiar').addEventListener('click', function() { limpiar(); input.focus(); });
        const btnScan = caja.querySelector('.nb-scan-btn');
        if (btnScan) {
            btnScan.addEventListener('click', function() {
                escaner.abrir({ titulo: op.tituloEscaner || 'Escanear arete', items: items, alElegir: function(it) { elegir(it); } });
            });
        }

        // Mostrar/ocultar junto al <select> (otras funciones de la página lo habilitan o deshabilitan)
        function sincronizar() {
            if (select.hasAttribute('required')) { requerido.valor = true; select.required = false; }
            caja.hidden = select.disabled;
        }
        new MutationObserver(sincronizar).observe(select, { attributes: true, attributeFilter: ['disabled', 'required'] });
        sincronizar();

        // Validación: el <select> está oculto, así que se revisa al enviar el formulario
        if (select.form) {
            select.form.addEventListener('submit', function(e) {
                if (requerido.valor && !select.disabled && !select.value) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    combo.hidden = false;
                    elegidaEl.hidden = true;
                    caja.classList.remove('nb-error'); void caja.offsetWidth; caja.classList.add('nb-error');
                    caja.scrollIntoView({ block: 'center', behavior: 'smooth' });
                    setTimeout(function() { input.focus({ preventScroll: true }); }, 300);
                }
            }, true);
        }

        // Si ya venía un valor elegido, mostrarlo
        if (select.value) {
            const inicial = items.find(function(it) { return it.id === select.value; });
            if (inicial) mostrarElegido(inicial);
        }

        const api = { elegir: function(id) { const it = items.find(function(x) { return x.id === String(id); }); if (it) elegir(it); }, limpiar: limpiar, items: items };
        select._moncoBuscador = api;
        return api;
    }

    /* =================================================================
       Botón "Escanear" junto a un campo de texto (búsquedas y colas)
       op = { titulo, texto, continuo, items, alElegir, directo }
       ================================================================= */
    function botonEscanear(input, op) {
        if (!input || input._moncoBotonEscanear) return;
        input._moncoBotonEscanear = true;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = (op.claseBoton || 'mc-btn') + ' nb-scan-inline';
        btn.innerHTML = ICONO_ESCANER + '<span>' + esc(op.texto || 'Escanear') + '</span>';
        btn.title = 'Escanear el arete con la cámara';
        const ancla = op.despuesDe || input;
        ancla.parentNode.insertBefore(btn, ancla.nextSibling);
        btn.addEventListener('click', function() {
            escaner.abrir({
                titulo: op.titulo,
                subtitulo: op.subtitulo,
                continuo: !!op.continuo,
                items: typeof op.items === 'function' ? op.items() : op.items,
                alElegir: op.alElegir,
                directo: op.directo,
                alCerrar: op.alCerrar
            });
        });
        return btn;
    }

    /* =================================================================
       Lista corta (2–4 opciones) -> botones. El <select> queda oculto
       y recibe el valor, disparando su "change" (y su onchange).
       ================================================================= */
    function segmentado(select) {
        if (!select || select._moncoSegmentado) return;
        select._moncoSegmentado = true;
        const grupo = document.createElement('div');
        grupo.className = 'mc-seg nb-seg';
        grupo.setAttribute('role', 'group');
        Array.from(select.options).forEach(function(o) {
            if (!o.value) return;
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = o.textContent.trim();
            b.dataset.valor = o.value;
            b.classList.toggle('active', o.value === select.value);
            grupo.appendChild(b);
        });
        grupo.addEventListener('click', function(e) {
            const b = e.target.closest('button[data-valor]');
            if (!b || select.value === b.dataset.valor) return;
            select.value = b.dataset.valor;
            grupo.querySelectorAll('button').forEach(function(x) { x.classList.toggle('active', x === b); });
            select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        select.classList.add('nb-oculto');
        select.setAttribute('tabindex', '-1');
        select.parentNode.insertBefore(grupo, select.nextSibling);
    }

    window.moncoLeerArete = leerArete;
    window.moncoSegmentado = segmentado;
    window.moncoEscaner = escaner;
    window.moncoBuscador = buscador;
    window.moncoBotonEscanear = botonEscanear;
    window.moncoCoincidencias = coincidencias;
    window.moncoNorm = norm;
})();
