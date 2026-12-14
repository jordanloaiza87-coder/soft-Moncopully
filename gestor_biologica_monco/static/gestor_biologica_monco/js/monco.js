/* Comportamiento global de Agrícola Moncopulli (antes en _parcela_decoracion.html) */
    (function() {
        const CTX = window.MONCO_CTX || {};
        const rolActual = CTX.rol_actual;
        const rolTitulo = CTX.rol_titulo;
        const nombreActivo = CTX.nombre;
        const idEmpleadoActivo = CTX.id_empleado || '';
        const esAdmin = CTX.es_admin;
        const puedeRendimiento = CTX.puede_rendimiento;
        const puedeInseminacion = CTX.puede_inseminacion;
        const puedeLinaje = CTX.puede_linaje;
        const puedePajuelas = CTX.puede_pajuelas;
        const puedeInformes = CTX.puede_informes;
        const puedeBovinoNuevo = CTX.puede_bovino_nuevo;
        const pendientesCount = CTX.pendientes;

        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.documentElement.classList.add('js-anim');

        function onReady(fn) {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', fn);
            } else {
                setTimeout(fn, 0);
            }
        }

        function escapeHtml(s) {
            return String(s).replace(/[&<>"']/g, function(c) {
                return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
            });
        }

        /* ------------------------------------------------------------
           Íconos (trazos simples estilo línea)
           ------------------------------------------------------------ */
        const ICONOS = {
            inicio: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
            rendimiento: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
            inseminacion: '<path d="m18 2 4 4"/><path d="m17 7 3-3"/><path d="M19 9 8.7 19.3a2.4 2.4 0 0 1-3.4 0l-.6-.6a2.4 2.4 0 0 1 0-3.4L15 5"/><path d="m9 11 4 4"/><path d="m5 19-3 3"/>',
            linaje: '<circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="5" r="2.5"/><circle cx="12" cy="19" r="2.5"/><path d="M6 7.5v2a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3v-2"/><path d="M12 12.5v4"/>',
            pajuelas: '<path d="M9 2h6"/><path d="M10 2v14a2 2 0 0 0 4 0V2"/><path d="M10 9h4"/><path d="M7 22h10"/>',
            informes: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/>',
            usuarios: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
            logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
            vaca: '<path d="M4 8c0-2 1-4 3-4l2 2h6l2-2c2 0 3 2 3 4"/><path d="M6 8v6a6 6 0 0 0 12 0V8"/><circle cx="10" cy="13" r=".8" fill="currentColor"/><circle cx="14" cy="13" r=".8" fill="currentColor"/><path d="M10 17.5h4"/>',
            alerta: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
            parto: '<path d="M12 21s-7-4.5-7-11a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 6.5-7 11-7 11z"/>',
            usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
            cambiar: '<path d="M16 3h5v5"/><path d="M21 3l-7 7"/><path d="M8 21H3v-5"/><path d="m3 21 7-7"/>',
            caret: '<path d="m6 9 6 6 6-6"/>',
            editar: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
            bloquear: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
            pausa: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6"/><path d="M14 9v6"/>',
            escudo: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
            mas: '<path d="M12 5v14"/><path d="M5 12h14"/>',
            flecha: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
            atras: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
            descarga: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
            check: '<path d="M20 6 9 17l-5-5"/>',
            reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
            ojo: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
            escaner: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8v8"/><path d="M11 8v8"/><path d="M15 8v8"/><path d="M18 8v8"/>',
            buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'
        };
        function svgIcon(nombre, extra) {
            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '>' + (ICONOS[nombre] || '') + '</svg>';
        }
        window.moncoIcon = svgIcon;

        /* ------------------------------------------------------------
           Chip compacto de usuario con menú desplegable
           ------------------------------------------------------------ */
        const userStatusEl = document.querySelector('.user-status');
        if (userStatusEl) {
            const partes = nombreActivo.trim().split(/\s+/).filter(Boolean);
            const iniciales = ((partes[0] || 'U')[0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
            const primerNombre = partes[0] || nombreActivo;
            userStatusEl.innerHTML =
                '<span class="user-avatar">' + escapeHtml(iniciales) + '<span class="status-dot"></span></span>' +
                '<span class="user-chip-name">' + escapeHtml(primerNombre) + '</span>' +
                '<svg class="user-chip-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + ICONOS.caret + '</svg>' +
                '<div class="user-menu" role="menu">' +
                    '<div class="user-menu-head">' +
                        '<strong>' + escapeHtml(nombreActivo) + '</strong>' +
                        (idEmpleadoActivo ? '<small>ID de empleado ' + escapeHtml(idEmpleadoActivo) + '</small>' : '') +
                        '<span class="user-menu-role">' + escapeHtml(rolTitulo) + '</span>' +
                    '</div>' +
                    '<a href="/login/?logout=1">' + svgIcon('cambiar') + 'Cambiar usuario</a>' +
                    '<a href="/login/?logout=1" class="danger">' + svgIcon('logout') + 'Cerrar sesión</a>' +
                '</div>';
            userStatusEl.setAttribute('tabindex', '0');
            userStatusEl.setAttribute('title', nombreActivo + ' · ' + rolTitulo);
            userStatusEl.addEventListener('click', function(e) {
                if (e.target.closest('.user-menu a')) return;
                e.stopPropagation();
                userStatusEl.classList.toggle('open');
            });
            userStatusEl.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); userStatusEl.classList.toggle('open'); }
                if (e.key === 'Escape') userStatusEl.classList.remove('open');
            });
            document.addEventListener('click', function() { userStatusEl.classList.remove('open'); });
        }

        /* ------------------------------------------------------------
           Botón hamburguesa animado
           ------------------------------------------------------------ */
        const menuToggle = document.querySelector('.menu-toggle');
        if (menuToggle && !menuToggle.querySelector('.burger')) {
            Array.from(menuToggle.childNodes).forEach(function(n) {
                if (n.nodeType === 3) n.textContent = '';
            });
            const burger = document.createElement('span');
            burger.className = 'burger';
            burger.innerHTML = '<i></i><i></i><i></i>';
            menuToggle.insertBefore(burger, menuToggle.firstChild);
            menuToggle.setAttribute('aria-label', 'Mostrar u ocultar menú');
        }
        const sidebarEl = document.getElementById('sidebar');
        function syncSidebarState() {
            if (sidebarEl) document.body.classList.toggle('sidebar-is-collapsed', sidebarEl.classList.contains('collapsed'));
        }
        if (sidebarEl && window.MutationObserver) {
            new MutationObserver(syncSidebarState).observe(sidebarEl, { attributes: true, attributeFilter: ['class'] });
            syncSidebarState();
        }

        /* ------------------------------------------------------------
           Celular: el menú lateral se desliza encima del contenido
           ------------------------------------------------------------ */
        const esCelular = window.matchMedia('(max-width: 900px)');
        const fondoMenu = document.createElement('div');
        fondoMenu.className = 'monco-menu-backdrop';
        document.body.appendChild(fondoMenu);
        function abrirMenuCelular(abrir) {
            if (!sidebarEl) return;
            sidebarEl.classList.toggle('mobile-open', abrir);
            fondoMenu.classList.toggle('open', abrir);
            document.body.classList.toggle('sidebar-is-collapsed', !abrir);
        }
        // Se captura antes que el onclick de cada página para no alterar el estado guardado de escritorio
        document.addEventListener('click', function(e) {
            if (!esCelular.matches) return;
            const boton = e.target.closest('.menu-toggle');
            if (!boton) return;
            e.preventDefault();
            e.stopPropagation();
            abrirMenuCelular(!sidebarEl.classList.contains('mobile-open'));
        }, true);
        fondoMenu.addEventListener('click', function() { abrirMenuCelular(false); });
        document.addEventListener('keydown', function(e) { if (e.key === 'Escape') abrirMenuCelular(false); });
        if (sidebarEl) {
            sidebarEl.addEventListener('click', function(e) { if (esCelular.matches && e.target.closest('a[href]')) abrirMenuCelular(false); });
            // Deslizar hacia la izquierda para cerrar
            let inicioX = null;
            sidebarEl.addEventListener('touchstart', function(e) { inicioX = e.touches[0].clientX; }, { passive: true });
            sidebarEl.addEventListener('touchmove', function(e) {
                if (inicioX === null) return;
                const dx = e.touches[0].clientX - inicioX;
                if (dx < -60) { abrirMenuCelular(false); inicioX = null; }
            }, { passive: true });
        }
        esCelular.addEventListener && esCelular.addEventListener('change', function() { abrirMenuCelular(false); syncSidebarState(); });

        /* Tablas en celular: cada celda lleva el nombre de su columna para mostrarse como tarjeta */
        function etiquetarFila(tr, titulos, clave) {
            let col = 0;
            Array.from(tr.children).forEach(function(td) {
                if (td.tagName !== 'TD') return;
                if (!td.hasAttribute('colspan') && !td.hasAttribute('data-label')) {
                    td.setAttribute('data-label', titulos[col] || '');
                }
                // Columna clave: es el único dato que se muestra en la tarjeta compacta del celular
                if (clave && col === clave - 1) td.classList.add('m-key');
                col += parseInt(td.getAttribute('colspan') || '1', 10);
            });
        }
        function etiquetarTabla(tabla) {
            const titulos = Array.from(tabla.querySelectorAll('thead th')).map(function(th) { return (th.textContent || '').trim(); });
            if (!titulos.length) return;
            tabla._moncoTitulos = titulos;
            const padre = tabla.parentElement;
            if (padre && !padre.classList.contains('table-container')) padre.classList.add('table-container');
            tabla._moncoClave = parseInt(tabla.getAttribute('data-mclave') || '0', 10);
            tabla.querySelectorAll('tbody tr').forEach(function(tr) { etiquetarFila(tr, titulos, tabla._moncoClave); });
        }
        onReady(function() {
            document.querySelectorAll('.main-content table').forEach(etiquetarTabla);
            const main = document.querySelector('.main-content');
            if (main && window.MutationObserver) {
                new MutationObserver(function(muts) {
                    muts.forEach(function(m) {
                        m.addedNodes.forEach(function(n) {
                            if (n.nodeType !== 1) return;
                            const filas = n.tagName === 'TR' ? [n] : Array.from(n.querySelectorAll ? n.querySelectorAll('tr') : []);
                            filas.forEach(function(tr) {
                                const tabla = tr.closest('table');
                                if (!tabla) return;
                                if (!tabla._moncoTitulos) etiquetarTabla(tabla);
                                else etiquetarFila(tr, tabla._moncoTitulos, tabla._moncoClave);
                            });
                        });
                    });
                }).observe(main, { childList: true, subtree: true });
            }
        });

        // Agregar enlace "Roles y Permisos" en el menú lateral si es Administrador y aún no está presente
        const mainMenuList = document.querySelector('.sidebar > .menu-links');
        if (mainMenuList && esAdmin && !mainMenuList.querySelector('a[href="/usuarios/"]')) {
            const liUsuarios = document.createElement('li');
            const aUsuarios = document.createElement('a');
            aUsuarios.href = '/usuarios/';
            aUsuarios.innerHTML = 'Roles y Permisos' + (pendientesCount > 0 ? ' <span style="background:#fbbf24;color:#1b2e21;padding:1px 7px;border-radius:10px;font-size:0.7rem;font-weight:800;margin-left:auto;">' + pendientesCount + '</span>' : '');
            if (window.location.pathname.indexOf('/usuarios') === 0) {
                aUsuarios.classList.add('active');
            }
            liUsuarios.appendChild(aUsuarios);
            mainMenuList.appendChild(liUsuarios);
        }

        // Mostrar "Diagnóstico de Preñez" únicamente cuando esté seleccionada la sección Inseminación
        const enSeccionInseminacion = window.location.pathname.indexOf('/inseminacion') === 0;
        document.querySelectorAll('.sidebar .menu-links a[href="/inseminacion/diagnostico/"]').forEach(function(diagLink) {
            const subUl = diagLink.closest('ul');
            const subLi = diagLink.closest('li');
            if (!enSeccionInseminacion) {
                if (subUl && !subUl.classList.contains('menu-links')) {
                    subUl.style.display = 'none';
                } else if (subLi) {
                    subLi.style.display = 'none';
                }
            }
            if (window.location.pathname.indexOf('/inseminacion/diagnostico') === 0) {
                diagLink.classList.add('active');
            }
        });

        // Mostrar "Ingreso Masivo" debajo de Informes únicamente cuando esté seleccionada la sección Informes
        const enSeccionInformes = window.location.pathname.indexOf('/informes') === 0;
        const linkInformes = document.querySelector('.sidebar > .menu-links > li > a[href="/informes/"]');
        if (linkInformes && enSeccionInformes && puedeInformes) {
            const liInformes = linkInformes.closest('li');
            if (liInformes && !liInformes.querySelector('a[href="/informes/ingreso-masivo/"]')) {
                const subUlInf = document.createElement('ul');
                const subLiInf = document.createElement('li');
                const subAInf = document.createElement('a');
                subAInf.href = '/informes/ingreso-masivo/';
                subAInf.textContent = 'Ingreso Masivo';
                subLiInf.appendChild(subAInf);
                subUlInf.appendChild(subLiInf);
                liInformes.appendChild(subUlInf);
            }
        }
        document.querySelectorAll('.sidebar .menu-links a[href="/informes/ingreso-masivo/"]').forEach(function(infSubLink) {
            const subUl = infSubLink.closest('ul');
            if (!enSeccionInformes && subUl && !subUl.classList.contains('menu-links')) {
                subUl.style.display = 'none';
            }
            if (window.location.pathname.indexOf('/informes/ingreso-masivo') === 0) {
                infSubLink.classList.add('active');
            }
        });

        // Mostrar "Verificar Compatibilidad" debajo de Linaje únicamente cuando esté seleccionada la sección Linaje
        const enSeccionLinaje = window.location.pathname.indexOf('/linaje') === 0 || window.location.pathname.indexOf('/verificar') === 0;
        const linkLinaje = document.querySelector('.sidebar > .menu-links > li > a[href="/linaje/"]');
        if (linkLinaje && enSeccionLinaje && puedeLinaje) {
            const liLinaje = linkLinaje.closest('li');
            if (liLinaje && !liLinaje.querySelector('a[href="/verificar/"]')) {
                const subUlLin = document.createElement('ul');
                const subLiLin = document.createElement('li');
                const subALin = document.createElement('a');
                subALin.href = '/verificar/';
                subALin.textContent = 'Verificar Compatibilidad';
                if (window.location.pathname.indexOf('/verificar') === 0) {
                    subALin.classList.add('active');
                    linkLinaje.classList.add('active');
                }
                subLiLin.appendChild(subALin);
                subUlLin.appendChild(subLiLin);
                liLinaje.appendChild(subUlLin);
            }
        }

        /* ------------------------------------------------------------
           Íconos y textos cortos en el menú lateral
           ------------------------------------------------------------ */
        const RUTAS_ICONO = [
            ['/inicio', 'inicio'], ['/rendimiento', 'rendimiento'], ['/inseminacion', 'inseminacion'],
            ['/linaje', 'linaje'], ['/pajuelas', 'pajuelas'], ['/informes', 'informes'],
            ['/usuarios', 'usuarios'], ['/login', 'logout']
        ];
        const TEXTOS_CORTOS = {
            '/rendimiento/': 'Ficha y Rendimiento',
            '/pajuelas/': 'Pajuelas',
            '/linaje/': 'Linaje',
            '/inseminacion/diagnostico/': 'Diagnóstico de Preñez',
            '/informes/ingreso-masivo/': 'Ingreso Masivo'
        };
        document.querySelectorAll('.sidebar .menu-links a').forEach(function(a) {
            const href = a.getAttribute('href') || '';
            const esSub = !!a.closest('li ul li') && !a.closest('.logout');
            // Quitar flechas "↳" de los submenús
            Array.from(a.childNodes).forEach(function(n) {
                if (n.nodeType === 3) n.textContent = n.textContent.replace(/^\s*↳\s*/, '');
            });
            if (TEXTOS_CORTOS[href] && a.childNodes.length === 1 && a.firstChild.nodeType === 3) {
                a.textContent = TEXTOS_CORTOS[href];
            }
            if (esSub || a.querySelector('.nav-ico')) return;
            for (let i = 0; i < RUTAS_ICONO.length; i++) {
                if (href.indexOf(RUTAS_ICONO[i][0]) === 0) {
                    const ico = document.createElement('span');
                    ico.className = 'nav-ico';
                    ico.innerHTML = svgIcon(RUTAS_ICONO[i][1]);
                    a.insertBefore(ico, a.firstChild);
                    break;
                }
            }
        });

        // Animación al Iniciar Sesión: Cabeza de Vaca diciendo "¡MUUUU!" y mostrando el software completo
        if (window.location.search.indexOf('bienvenida=1') !== -1) {
            const overlay = document.createElement('div');
            overlay.className = 'monco-welcome-overlay';
            overlay.innerHTML =
                '<div class="cow-welcome-stage">' +
                    '<div class="moo-speech-bubble">&iexcl;MUUUU!</div>' +
                    '<svg class="cow-head-svg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">' +
                        '<path d="M58,52 C42,30 30,36 36,56 C40,64 52,64 58,58 Z" fill="#fef3c7" stroke="#1e293b" stroke-width="3.5"/>' +
                        '<path d="M142,52 C158,30 170,36 164,56 C160,64 148,64 142,58 Z" fill="#fef3c7" stroke="#1e293b" stroke-width="3.5"/>' +
                        '<g class="cow-ear-left">' +
                            '<ellipse cx="32" cy="82" rx="24" ry="13" transform="rotate(-20 32 82)" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
                            '<ellipse cx="33" cy="83" rx="14" ry="6.5" transform="rotate(-20 33 83)" fill="#fda4af"/>' +
                        '</g>' +
                        '<g class="cow-ear-right">' +
                            '<ellipse cx="168" cy="82" rx="24" ry="13" transform="rotate(20 168 82)" fill="#ffffff" stroke="#1e293b" stroke-width="3"/>' +
                            '<ellipse cx="167" cy="83" rx="14" ry="6.5" transform="rotate(20 167 83)" fill="#fda4af"/>' +
                        '</g>' +
                        '<rect x="46" y="45" width="108" height="106" rx="46" fill="#ffffff" stroke="#1e293b" stroke-width="4"/>' +
                        '<path d="M50,62 C78,52 92,76 80,102 C66,112 48,100 47,78 Z" fill="#1e293b"/>' +
                        '<path d="M124,50 C145,54 154,75 148,94 C132,96 118,80 124,50 Z" fill="#1e293b"/>' +
                        '<circle cx="74" cy="92" r="9" fill="#ffffff"/>' +
                        '<circle cx="75" cy="92" r="6" fill="#0f172a"/>' +
                        '<circle cx="73" cy="89" r="2.2" fill="#ffffff"/>' +
                        '<circle cx="126" cy="92" r="9" fill="#ffffff" stroke="#1e293b" stroke-width="1.5"/>' +
                        '<circle cx="125" cy="92" r="6" fill="#0f172a"/>' +
                        '<circle cx="123" cy="89" r="2.2" fill="#ffffff"/>' +
                        '<g class="cow-jaw-anim">' +
                            '<ellipse cx="100" cy="154" rx="34" ry="20" fill="#fb7185" stroke="#1e293b" stroke-width="3.5"/>' +
                            '<ellipse cx="100" cy="153" rx="20" ry="11" fill="#881337"/>' +
                            '<ellipse cx="100" cy="158" rx="13" ry="6" fill="#fda4af"/>' +
                        '</g>' +
                        '<ellipse cx="100" cy="132" rx="48" ry="26" fill="#fecdd3" stroke="#1e293b" stroke-width="3.8"/>' +
                        '<ellipse cx="80" cy="130" rx="7" ry="10" transform="rotate(-15 80 130)" fill="#1e293b"/>' +
                        '<ellipse cx="120" cy="130" rx="7" ry="10" transform="rotate(15 120 130)" fill="#1e293b"/>' +
                    '</svg>' +
                    '<div class="cow-welcome-title">Bienvenido, ' + escapeHtml(nombreActivo) + '</div>' +
                    '<div class="cow-welcome-sub">Agrícola Moncopulli · Gestión Ganadera</div>' +
                    '<div class="cow-welcome-progress"></div>' +
                '</div>';

            document.body.appendChild(overlay);

            function cerrarBienvenida() {
                if (!overlay.classList.contains('revelar-software')) {
                    overlay.classList.add('revelar-software');
                    setTimeout(function() {
                        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
                    }, 700);
                }
            }

            overlay.addEventListener('click', cerrarBienvenida);
            setTimeout(cerrarBienvenida, 2600);

            if (window.history && window.history.replaceState) {
                const urlLimpia = window.location.pathname + window.location.search.replace(/([?&])bienvenida=1(&|$)/, '$1').replace(/[?&]$/, '');
                window.history.replaceState({}, document.title, urlLimpia);
            }
        }

        // Asegurar que el botón "Cerrar Sesión" siempre cierre la sesión activa y envíe al Login
        document.querySelectorAll('.sidebar .logout a').forEach(function(logoutLink) {
            logoutLink.setAttribute('href', '/login/?logout=1');
        });

        // Filtrar enlaces del menú lateral según permisos del usuario en la base de datos
        const sidebarLinks = document.querySelectorAll('.sidebar .menu-links a');
        sidebarLinks.forEach(function(link) {
            const href = link.getAttribute('href') || '';
            const li = link.closest('li');
            if (!li) return;

            if (href.indexOf('/usuarios') === 0 && !esAdmin) {
                li.style.display = 'none';
            } else if (href.indexOf('/rendimiento') === 0 && !puedeRendimiento) {
                li.style.display = 'none';
            } else if (href.indexOf('/inseminacion') === 0 && !puedeInseminacion) {
                li.style.display = 'none';
            } else if (href.indexOf('/linaje') === 0 && !puedeLinaje) {
                li.style.display = 'none';
            } else if (href.indexOf('/pajuelas') === 0 && !puedePajuelas) {
                li.style.display = 'none';
            } else if (href.indexOf('/informes') === 0 && !puedeInformes) {
                li.style.display = 'none';
            }
        });

        // Ocultar accesos rápidos no permitidos (se ejecuta cuando todo el contenido está cargado)
        onReady(function() {
            document.querySelectorAll('.main-content a').forEach(function(a) {
                const href = a.getAttribute('href') || '';
                if (href.indexOf('/linaje') === 0 && !puedeLinaje) {
                    a.style.display = 'none';
                } else if (href.indexOf('/informes') === 0 && !puedeInformes) {
                    a.style.display = 'none';
                } else if (href.indexOf('/pajuelas') === 0 && !puedePajuelas) {
                    a.style.display = 'none';
                }
            });

            const formNuevoBovino = document.querySelector('form[action="/bovino/nuevo/"]');
            if (formNuevoBovino && !puedeBovinoNuevo) {
                const cardContenedor = formNuevoBovino.closest('.panel-card');
                if (cardContenedor) cardContenedor.style.display = 'none';
            }
        });

        /* ------------------------------------------------------------
           Paginación universal (1, 2, 3, 4...) con filas animadas
           ------------------------------------------------------------ */
        const paginadoresActivos = [];

        function animarFilas(filas) {
            if (reduceMotion) return;
            filas.slice(0, 30).forEach(function(tr, i) {
                tr.classList.remove('row-anim');
                tr.style.setProperty('--i', i);
                void tr.offsetWidth;
                tr.classList.add('row-anim');
            });
        }
        window.moncoAnimarFilas = animarFilas;

        function construirRangoPaginas(actual, total) {
            if (total <= 7) {
                const arr = [];
                for (let i = 1; i <= total; i++) arr.push(i);
                return arr;
            }
            const paginas = [1];
            if (actual > 3) paginas.push('...');
            const inicio = Math.max(2, actual - 1);
            const fin = Math.min(total - 1, actual + 1);
            for (let i = inicio; i <= fin; i++) paginas.push(i);
            if (actual < total - 2) paginas.push('...');
            paginas.push(total);
            return paginas;
        }

        function inicializarPaginacionTablas() {
            const tablas = document.querySelectorAll('.main-content table');
            tablas.forEach(function(tabla) {
                if (tabla.getAttribute('data-paginada') === '1') return;
                const tbody = tabla.querySelector('tbody');
                if (!tbody || tbody.id === 'tbodyColaVacas' || tbody.id === 'tbodyColaDiagnostico') return;

                const todasFilas = Array.from(tbody.querySelectorAll('tr')).filter(function(tr) {
                    return !tr.querySelector('td[colspan]');
                });
                if (todasFilas.length <= 12) {
                    animarFilas(todasFilas);
                    return;
                }

                tabla.setAttribute('data-paginada', '1');
                const estado = {
                    tabla: tabla,
                    tbody: tbody,
                    todasFilas: todasFilas,
                    paginaActual: 1,
                    tamanoPagina: 10,
                    barra: document.createElement('div')
                };
                estado.barra.className = 'monco-pagination-bar';

                const contenedorTabla = tabla.closest('.table-container') || tabla.parentElement;
                contenedorTabla.parentNode.insertBefore(estado.barra, contenedorTabla.nextSibling);

                estado.render = function(resetearPagina) {
                    if (resetearPagina) estado.paginaActual = 1;
                    const filasVisibles = estado.todasFilas.filter(function(tr) {
                        return tr.getAttribute('data-filtered-out') !== '1';
                    });
                    const totalRegistros = filasVisibles.length;
                    const totalPaginas = Math.max(1, Math.ceil(totalRegistros / estado.tamanoPagina));
                    if (estado.paginaActual > totalPaginas) estado.paginaActual = totalPaginas;

                    const inicioIdx = (estado.paginaActual - 1) * estado.tamanoPagina;
                    const finIdx = inicioIdx + estado.tamanoPagina;

                    estado.todasFilas.forEach(function(tr) {
                        tr.style.display = 'none';
                    });
                    const filasPagina = filasVisibles.slice(inicioIdx, finIdx);
                    filasPagina.forEach(function(tr) {
                        tr.style.display = '';
                    });
                    animarFilas(filasPagina);

                    const desde = totalRegistros === 0 ? 0 : inicioIdx + 1;
                    const hasta = Math.min(finIdx, totalRegistros);

                    let html = '<div class="monco-pagination-info">' +
                        '<span><strong>' + desde + '–' + hasta + '</strong> de <strong>' + totalRegistros + '</strong></span>' +
                        '<label style="display:inline-flex;align-items:center;gap:6px;">Filas ' +
                        '<select class="monco-page-size-select">' +
                            '<option value="10"' + (estado.tamanoPagina === 10 ? ' selected' : '') + '>10</option>' +
                            '<option value="15"' + (estado.tamanoPagina === 15 ? ' selected' : '') + '>15</option>' +
                            '<option value="25"' + (estado.tamanoPagina === 25 ? ' selected' : '') + '>25</option>' +
                            '<option value="50"' + (estado.tamanoPagina === 50 ? ' selected' : '') + '>50</option>' +
                        '</select></label>' +
                    '</div>';

                    html += '<div class="monco-pagination-controls">';
                    html += '<button type="button" class="monco-page-btn" data-page="prev" aria-label="Anterior"' + (estado.paginaActual <= 1 ? ' disabled' : '') + '>&lsaquo;</button>';

                    const rango = construirRangoPaginas(estado.paginaActual, totalPaginas);
                    rango.forEach(function(item) {
                        if (item === '...') {
                            html += '<span class="monco-page-dots">…</span>';
                        } else {
                            const activeCls = item === estado.paginaActual ? ' active' : '';
                            html += '<button type="button" class="monco-page-btn' + activeCls + '" data-page="' + item + '">' + item + '</button>';
                        }
                    });

                    html += '<button type="button" class="monco-page-btn" data-page="next" aria-label="Siguiente"' + (estado.paginaActual >= totalPaginas ? ' disabled' : '') + '>&rsaquo;</button>';
                    html += '</div>';

                    estado.barra.innerHTML = html;

                    const selTam = estado.barra.querySelector('.monco-page-size-select');
                    if (selTam) {
                        selTam.addEventListener('change', function() {
                            estado.tamanoPagina = parseInt(this.value, 10) || 10;
                            estado.render(true);
                        });
                    }

                    estado.barra.querySelectorAll('.monco-page-btn').forEach(function(btn) {
                        btn.addEventListener('click', function() {
                            const val = this.getAttribute('data-page');
                            if (val === 'prev' && estado.paginaActual > 1) {
                                estado.paginaActual--;
                            } else if (val === 'next' && estado.paginaActual < totalPaginas) {
                                estado.paginaActual++;
                            } else if (val !== 'prev' && val !== 'next') {
                                estado.paginaActual = parseInt(val, 10) || 1;
                            }
                            estado.render(false);
                        });
                    });
                };

                paginadoresActivos.push(estado);
                estado.render(true);
            });
        }

        window.refrescarPaginacionTablas = function(resetearPagina) {
            paginadoresActivos.forEach(function(p) {
                p.render(Boolean(resetearPagina));
            });
        };

        onReady(inicializarPaginacionTablas);

        /* ------------------------------------------------------------
           Despejar pantalla: los párrafos descriptivos largos pasan a
           un ícono ⓘ junto al título (se leen al pasar el mouse).
           ------------------------------------------------------------ */
        function convertirDescripcionesEnTooltip() {
            const main = document.getElementById('mainContent') || document.querySelector('.main-content');
            if (!main) return;
            const candidatos = main.querySelectorAll('p');
            candidatos.forEach(function(p) {
                if (p.closest('.origin-option, .modal-box, .modal-overlay, form, .alert-success, .alert-danger, .monco-flash, table, .ficha-individual-box, .lineage-list')) return;
                if (p.classList.contains('empty-lineage')) return;
                if (p.children.length > 0 && p.querySelector('a, button, input, select')) return;
                const texto = (p.textContent || '').replace(/\s+/g, ' ').trim();
                if (texto.length < 55) return;

                let heading = p.previousElementSibling;
                if (!heading || !/^H[1-4]$/.test(heading.tagName)) {
                    heading = p.parentElement ? p.parentElement.querySelector(':scope > h1, :scope > h2, :scope > h3, :scope > h4') : null;
                }
                if (!heading || heading.querySelector('.info-tip')) return;

                const tip = document.createElement('span');
                tip.className = 'info-tip';
                tip.setAttribute('tabindex', '0');
                tip.setAttribute('aria-label', texto);
                tip.innerHTML = 'i<span class="info-tip-bubble"></span>';
                tip.querySelector('.info-tip-bubble').textContent = texto;
                heading.appendChild(tip);
                p.style.display = 'none';
            });
        }

        /* ------------------------------------------------------------
           Revelado escalonado de tarjetas al aparecer en pantalla
           ------------------------------------------------------------ */
        const SELECTOR_REVEAL = '.content-card, .chart-box, .panel-card, .kpi-card, .report-box, .mass-card, .lineage-box, .box, .pending-card, .rfid-search-card, .section-tabs, .mode-tabs, .kpi-mini, .carga-kpi, .origin-option, .quick-actions-row, .stat-mini-box, .ficha-metric-item, .spec-box, .upload-zone, .scanner-box';
        function prepararRevelado() {
            const main = document.querySelector('.main-content');
            if (!main) return;
            const elementos = Array.from(main.querySelectorAll(SELECTOR_REVEAL)).filter(function(el) {
                return !el.parentElement.closest('.reveal');
            });
            // Hijos internos de una tarjeta ya revelada: se revelan como grupo con retraso propio
            const internos = Array.from(main.querySelectorAll(SELECTOR_REVEAL)).filter(function(el) {
                return el.parentElement.closest(SELECTOR_REVEAL);
            });

            if (reduceMotion || !('IntersectionObserver' in window)) return;

            let lote = 0;
            let loteTimer = null;
            const io = new IntersectionObserver(function(entries) {
                entries.forEach(function(entry) {
                    if (!entry.isIntersecting) return;
                    const el = entry.target;
                    io.unobserve(el);
                    const retraso = Math.min(lote, 8) * 45;
                    el.style.setProperty('--reveal-delay', retraso + 'ms');
                    lote++;
                    el.classList.add('is-visible');
                    setTimeout(function() { el.classList.add('reveal-done'); }, retraso + 460);
                });
                clearTimeout(loteTimer);
                loteTimer = setTimeout(function() { lote = 0; }, 120);
            }, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });

            elementos.concat(internos).forEach(function(el) {
                el.classList.add('reveal');
                io.observe(el);
            });

            // Seguridad: nunca dejar nada oculto si el observador no dispara
            setTimeout(function() {
                document.querySelectorAll('.reveal:not(.is-visible)').forEach(function(el) {
                    const r = el.getBoundingClientRect();
                    if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-visible', 'reveal-done');
                });
            }, 2500);
        }

        /* ------------------------------------------------------------
           Contadores animados para indicadores numéricos
           ------------------------------------------------------------ */
        function animarContadores() {
            const nodos = document.querySelectorAll('.kpi-card .value, .kpi-value, .carga-kpi .val, .kpi-mini .val, .stat-mini-box .val, [data-countup]');
            nodos.forEach(function(el) {
                if (el.children.length > 0) return;
                const original = el.textContent.trim();
                const m = original.match(/^(\d+(?:\.\d+)?)(\s*%?)$/);
                if (!m) return;
                const objetivo = parseFloat(m[1]);
                if (!isFinite(objetivo) || objetivo === 0) return;
                const decimales = (m[1].split('.')[1] || '').length;
                const sufijo = m[2];
                if (reduceMotion) return;
                const duracion = 1100;
                let inicio = null;
                el.textContent = (0).toFixed(decimales) + sufijo;
                function paso(ts) {
                    if (!inicio) inicio = ts;
                    const t = Math.min(1, (ts - inicio) / duracion);
                    const eased = 1 - Math.pow(1 - t, 3);
                    el.textContent = (objetivo * eased).toFixed(decimales) + sufijo;
                    if (t < 1) requestAnimationFrame(paso);
                    else el.textContent = original;
                }
                setTimeout(function() { requestAnimationFrame(paso); }, 180);
            });
        }

        /* ------------------------------------------------------------
           Barras de progreso que se llenan al aparecer
           ------------------------------------------------------------ */
        function animarBarrasProgreso(raiz) {
            if (reduceMotion) return;
            (raiz || document).querySelectorAll('.progress-fill').forEach(function(bar) {
                if (bar.dataset.animado) return;
                bar.dataset.animado = '1';
                const destino = bar.style.width;
                if (!destino) return;
                bar.style.width = '0';
                setTimeout(function() { bar.style.width = destino; }, 250);
            });
        }

        /* ------------------------------------------------------------
           Efecto ripple en botones
           ------------------------------------------------------------ */
        const SELECTOR_RIPPLE = '.btn-primary, .btn-submit, .btn-validate, .btn-fill, .btn-outline, .back-icon, .btn-action, .btn-quick, .btn-chip, .section-tab-btn, .mode-tab-btn, .bovino-type-btn, .btn-rfid-search, .btn-rfid-clear, .monco-seg-btn, button[type="submit"]';
        document.addEventListener('pointerdown', function(e) {
            if (reduceMotion) return;
            const btn = e.target.closest(SELECTOR_RIPPLE);
            if (!btn || btn.disabled) return;
            const cs = getComputedStyle(btn);
            if (cs.position === 'static') btn.style.position = 'relative';
            if (cs.overflow !== 'hidden') btn.style.overflow = 'hidden';
            const rect = btn.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const r = document.createElement('span');
            const bg = cs.backgroundColor;
            const esClaro = /rgba?\((2[2-5]\d|1[89]\d),\s*(2[2-5]\d|1[89]\d)/.test(bg) || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent';
            r.className = 'monco-ripple' + (esClaro ? ' dark' : '');
            r.style.width = r.style.height = size + 'px';
            r.style.left = (e.clientX - rect.left - size / 2) + 'px';
            r.style.top = (e.clientY - rect.top - size / 2) + 'px';
            btn.appendChild(r);
            setTimeout(function() { if (r.parentNode) r.parentNode.removeChild(r); }, 650);
        });

        /* ------------------------------------------------------------
           Transición suave al cambiar de página
           ------------------------------------------------------------ */
        let barraNav = null;
        function iniciarBarraNav() {
            if (!barraNav) {
                barraNav = document.createElement('div');
                barraNav.className = 'monco-nav-progress';
                document.body.appendChild(barraNav);
            }
            barraNav.style.opacity = '1';
            barraNav.style.width = '0';
            void barraNav.offsetWidth;
            barraNav.style.width = '72%';
        }
        document.addEventListener('click', function(e) {
            const a = e.target.closest('a[href]');
            if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const href = a.getAttribute('href');
            if (!href || href.charAt(0) === '#' || href.indexOf('javascript:') === 0) return;
            if (a.target && a.target !== '_self') return;
            if (a.hasAttribute('download')) return;
            const url = new URL(a.href, window.location.href);
            if (url.origin !== window.location.origin) return;
            if (url.pathname.indexOf('/exportar') === 0 || url.pathname.indexOf('/plantilla') !== -1 || url.pathname.indexOf('/descargar') !== -1) return;
            if (url.pathname === window.location.pathname && url.search === window.location.search && url.hash) return;
            // Navegación inmediata: sin esperas; solo se muestra la barra de carga
            iniciarBarraNav();
            try { sessionStorage.setItem('moncoMenuScroll', String((document.querySelector('.sidebar > .menu-links') || {}).scrollTop || 0)); } catch (err) {}
        });
        // Mantener la posición de scroll del menú lateral entre páginas
        try {
            const menuScroll = document.querySelector('.sidebar > .menu-links');
            const guardado = parseInt(sessionStorage.getItem('moncoMenuScroll') || '0', 10);
            if (menuScroll && guardado) menuScroll.scrollTop = guardado;
        } catch (err) {}
        document.addEventListener('submit', function(e) {
            const form = e.target;
            if (e.defaultPrevented) return;
            const action = form.getAttribute('action') || '';
            if (action.indexOf('/exportar') === 0) return;
            iniciarBarraNav();
        });
        window.addEventListener('pageshow', function() {
            const main = document.querySelector('.main-content');
            if (main) main.classList.remove('page-leaving');
            if (barraNav) { barraNav.style.opacity = '0'; barraNav.style.width = '0'; }
        });

        /* ------------------------------------------------------------
           Precarga: al tocar o pasar el mouse por un enlace, el navegador
           descarga la página antes del clic (navegación casi instantánea).
           No se usa en Roles y Permisos: allí una precarga bloquearía el panel.
           ------------------------------------------------------------ */
        (function() {
            if (window.location.pathname.indexOf('/usuarios') === 0) return;
            if (!(HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules'))) return;
            const reglas = document.createElement('script');
            reglas.type = 'speculationrules';
            reglas.textContent = JSON.stringify({
                prefetch: [{
                    source: 'document',
                    where: { and: [
                        { href_matches: '/*' },
                        { not: { selector_matches: 'a[href*="login"], a[href*="logout"], a[href*="lock="], a[href*="exportar"], a[href*="plantilla"], a[href^="/usuarios"], [data-no-precarga]' } }
                    ] },
                    eagerness: 'moderate'
                }]
            });
            document.head.appendChild(reglas);
        })();

        /* ------------------------------------------------------------
           Barra superior con sombra al hacer scroll
           ------------------------------------------------------------ */
        const mainScroll = document.querySelector('.main-content');
        const topBar = document.querySelector('.top-bar');
        if (mainScroll && topBar) {
            mainScroll.addEventListener('scroll', function() {
                topBar.classList.toggle('scrolled', mainScroll.scrollTop > 8);
            }, { passive: true });
        }

        /* ------------------------------------------------------------
           Contenido agregado dinámicamente también entra animado
           ------------------------------------------------------------ */
        function observarContenidoDinamico() {
            const main = document.querySelector('.main-content');
            if (!main || !window.MutationObserver || reduceMotion) return;
            new MutationObserver(function(muts) {
                muts.forEach(function(m) {
                    m.addedNodes.forEach(function(n) {
                        if (n.nodeType !== 1) return;
                        if (n.closest && n.closest('.monco-pagination-bar, .user-status, .info-tip')) return;
                        if (n.tagName === 'TR') {
                            n.classList.add('row-anim');
                        } else if (/^(DIV|LI|TABLE|FORM|SECTION|UL)$/.test(n.tagName) && !n.classList.contains('monco-pagination-bar')) {
                            n.classList.add('dyn-in');
                            animarBarrasProgreso(n);
                        }
                    });
                });
            }).observe(main, { childList: true, subtree: true });
        }

        /* ------------------------------------------------------------
           Filtro instantáneo de tablas (buscador + botones de categoría)
           cfg: { tabla, input, seg, atributo, contador, sufijo:[sing, plur], vacio }
           Cada fila puede tener data-texto (si no, se usa su texto) y
           data-<atributo> con una o varias categorías separadas por espacio.
           ------------------------------------------------------------ */
        window.moncoFiltro = function(cfg) {
            const tabla = typeof cfg.tabla === 'string' ? document.querySelector(cfg.tabla) : cfg.tabla;
            if (!tabla) return null;
            const input = typeof cfg.input === 'string' ? document.querySelector(cfg.input) : cfg.input;
            const seg = typeof cfg.seg === 'string' ? document.querySelector(cfg.seg) : cfg.seg;
            const contador = typeof cfg.contador === 'string' ? document.querySelector(cfg.contador) : cfg.contador;
            const vacio = typeof cfg.vacio === 'string' ? document.querySelector(cfg.vacio) : cfg.vacio;
            const sufijo = cfg.sufijo || ['registro', 'registros'];
            const atributo = cfg.atributo || 'cat';
            const filas = Array.from(tabla.querySelectorAll('tbody tr')).filter(function(tr) { return !tr.querySelector('td[colspan]'); });
            filas.forEach(function(tr) {
                if (!tr.hasAttribute('data-texto')) tr.setAttribute('data-texto', (tr.textContent || '').replace(/\s+/g, ' ').toUpperCase());
            });
            let categoria = '';
            if (seg) {
                const activo = seg.querySelector('.active');
                if (activo) categoria = activo.getAttribute('data-valor') || '';
            }
            function aplicar() {
                const q = input ? (input.value || '').trim().toUpperCase() : '';
                const terminos = q.split(/\s+/).filter(Boolean);
                const paginada = tabla.getAttribute('data-paginada') === '1';
                let visibles = 0;
                filas.forEach(function(tr) {
                    const texto = tr.getAttribute('data-texto') || '';
                    const cats = (' ' + (tr.getAttribute('data-' + atributo) || '') + ' ');
                    const ok = terminos.every(function(t) { return texto.indexOf(t) !== -1; }) &&
                               (!categoria || cats.indexOf(' ' + categoria + ' ') !== -1);
                    if (ok) visibles++;
                    if (paginada) tr.setAttribute('data-filtered-out', ok ? '0' : '1');
                    else tr.style.display = ok ? '' : 'none';
                });
                if (paginada && window.refrescarPaginacionTablas) window.refrescarPaginacionTablas(true);
                else if (!paginada && window.moncoAnimarFilas) window.moncoAnimarFilas(filas.filter(function(tr) { return tr.style.display !== 'none'; }));
                if (contador) {
                    contador.textContent = visibles + ' ' + (visibles === 1 ? sufijo[0] : sufijo[1]);
                    contador.classList.remove('bump'); void contador.offsetWidth; contador.classList.add('bump');
                    setTimeout(function() { contador.classList.remove('bump'); }, 250);
                }
                if (vacio) vacio.hidden = visibles !== 0 || filas.length === 0;
                if (cfg.alFiltrar) cfg.alFiltrar(visibles);
                return visibles;
            }
            let t = null;
            if (input) {
                input.addEventListener('input', function() { clearTimeout(t); t = setTimeout(aplicar, 120); });
                input.addEventListener('keydown', function(e) {
                    if (e.key === 'Enter' && !cfg.enviarConEnter) { e.preventDefault(); clearTimeout(t); aplicar(); }
                    if (e.key === 'Escape') { input.value = ''; aplicar(); }
                });
            }
            if (seg) {
                seg.addEventListener('click', function(e) {
                    const b = e.target.closest('[data-valor]');
                    if (!b || cfg.segServidor) return;
                    e.preventDefault();
                    seg.querySelectorAll('[data-valor]').forEach(function(x) { x.classList.remove('active'); });
                    b.classList.add('active');
                    categoria = b.getAttribute('data-valor') || '';
                    aplicar();
                });
            }
            // Esperar a que la paginación se haya creado antes del primer filtrado
            onReady(function() { setTimeout(function() { if ((input && input.value) || categoria) aplicar(); }, 20); });
            return { aplicar: aplicar, filas: filas };
        };

        /* ------------------------------------------------------------
           Panel lateral deslizante genérico
           ------------------------------------------------------------ */
        window.moncoDrawer = (function() {
            let drawer = null, backdrop = null, alCerrar = null;
            function crear() {
                if (drawer) return;
                backdrop = document.createElement('div');
                backdrop.className = 'mc-backdrop';
                drawer = document.createElement('aside');
                drawer.className = 'mc-drawer';
                drawer.setAttribute('aria-hidden', 'true');
                drawer.innerHTML =
                    '<header class="mc-drawer-head"><div><small></small><strong></strong></div>' +
                    '<button type="button" class="mc-drawer-close" aria-label="Cerrar">✕</button></header>' +
                    '<div class="mc-drawer-body"></div>';
                document.body.appendChild(backdrop);
                document.body.appendChild(drawer);
                backdrop.addEventListener('click', cerrar);
                drawer.querySelector('.mc-drawer-close').addEventListener('click', cerrar);
                document.addEventListener('keydown', function(e) { if (e.key === 'Escape' && drawer.classList.contains('open')) cerrar(); });
            }
            function abrir(op) {
                crear();
                drawer.querySelector('.mc-drawer-head small').textContent = op.etiqueta || '';
                drawer.querySelector('.mc-drawer-head strong').textContent = op.titulo || '';
                const body = drawer.querySelector('.mc-drawer-body');
                body.innerHTML = op.html || '';
                body.scrollTop = 0;
                alCerrar = op.alCerrar || null;
                requestAnimationFrame(function() {
                    drawer.classList.add('open');
                    backdrop.classList.add('open');
                    drawer.setAttribute('aria-hidden', 'false');
                    animarBarrasProgreso(body);
                });
                return body;
            }
            function cerrar() {
                if (!drawer) return;
                drawer.classList.remove('open');
                backdrop.classList.remove('open');
                drawer.setAttribute('aria-hidden', 'true');
                if (alCerrar) { const f = alCerrar; alCerrar = null; f(); }
            }
            return { abrir: abrir, cerrar: cerrar };
        })();

        // Clic en una fila (ignorando botones, enlaces y formularios dentro de ella)
        window.moncoFilaClic = function(tabla, fn) {
            tabla = typeof tabla === 'string' ? document.querySelector(tabla) : tabla;
            if (!tabla) return;
            tabla.addEventListener('click', function(e) {
                if (e.target.closest('a, button, form, input, select, label')) return;
                const tr = e.target.closest('tbody tr');
                if (!tr || tr.querySelector('td[colspan]')) return;
                tabla.querySelectorAll('tr.selected-row').forEach(function(x) { x.classList.remove('selected-row'); });
                tr.classList.add('selected-row');
                fn(tr);
            });
        };
        window.moncoDesmarcarFilas = function(tabla) {
            tabla = typeof tabla === 'string' ? document.querySelector(tabla) : tabla;
            if (tabla) tabla.querySelectorAll('tr.selected-row').forEach(function(x) { x.classList.remove('selected-row'); });
        };
        window.moncoEscape = escapeHtml;

        /* Un solo formulario "Deshabilitar" por página: cada fila solo lleva un botón con data-deshabilitar.
           (antes cada una de las ~1.600 filas repetía su propio formulario con token, lo que hacía pesada la página) */
        document.addEventListener('click', function(e) {
            const btn = e.target.closest('[data-deshabilitar]');
            if (!btn) return;
            e.preventDefault();
            e.stopPropagation();
            const form = document.getElementById(btn.getAttribute('data-form') || 'formDeshabilitar');
            if (!form) return;
            if (!window.confirm(btn.getAttribute('data-confirmar') || '¿Deshabilitar este registro? (Quedará guardado en la base de datos)')) return;
            const campo = form.querySelector('[data-campo-id]');
            if (campo) campo.value = btn.getAttribute('data-deshabilitar');
            iniciarBarraNav();
            form.submit();
        }, true);

        // Tarjetas plegables: en celular empiezan cerradas y se abren tocando su título
        onReady(function() {
            document.querySelectorAll('.mc-colapsable').forEach(function(card) {
                if (esCelular.matches) card.classList.add('colapsado');
                const titulo = card.querySelector(':scope > h3');
                if (!titulo) return;
                titulo.addEventListener('click', function(e) {
                    if (!esCelular.matches || e.target.closest('a')) return;
                    card.classList.toggle('colapsado');
                });
            });
        });

        onReady(function() {
            convertirDescripcionesEnTooltip();
            prepararRevelado();
            animarContadores();
            animarBarrasProgreso();
            observarContenidoDinamico();
        });
    })();
