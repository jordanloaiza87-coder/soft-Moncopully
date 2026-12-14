import time

from django.contrib.auth.hashers import check_password, is_password_usable, make_password
from django.shortcuts import redirect
from .models import Usuario

PERMISOS_POR_DEFECTO_ROL = {
    "admin": {
        "titulo": "Administrador",
        "acceso_rendimiento": True,
        "acceso_inseminacion": True,
        "acceso_linaje": True,
        "acceso_pajuelas": True,
        "acceso_informes": True,
        "acceso_bovinos": True,
    },
    "veterinario": {
        "titulo": "Veterinario",
        "acceso_rendimiento": True,
        "acceso_inseminacion": True,
        "acceso_linaje": True,
        "acceso_pajuelas": True,
        "acceso_informes": False,
        "acceso_bovinos": False,
    },
    "operario": {
        "titulo": "Operario de Terreno",
        "acceso_rendimiento": True,
        "acceso_inseminacion": False,
        "acceso_linaje": False,
        "acceso_pajuelas": False,
        "acceso_informes": True,
        "acceso_bovinos": True,
    },
}


def normalizar_rut(rut_str):
    """Elimina puntos y espacios para comparar RUTs de forma consistente."""
    if not rut_str:
        return ""
    limpio = "".join(ch for ch in str(rut_str).strip().upper() if ch.isalnum() or ch == "-")
    limpio_sin_guion = limpio.replace("-", "")
    if len(limpio_sin_guion) >= 2:
        return f"{limpio_sin_guion[:-1]}-{limpio_sin_guion[-1]}"
    return limpio


def formatear_rut_visual(rut_str):
    limpio = normalizar_rut(rut_str)
    if "-" not in limpio:
        return limpio
    cuerpo, dv = limpio.split("-", 1)
    if not cuerpo.isdigit():
        return limpio
    partes = []
    while len(cuerpo) > 3:
        partes.insert(0, cuerpo[-3:])
        cuerpo = cuerpo[:-3]
    if cuerpo:
        partes.insert(0, cuerpo)
    return f"{'.'.join(partes)}-{dv}"


def cifrar_password(raw_password):
    return make_password(raw_password)


def verificar_password_usuario(usuario, raw_password):
    """Verifica la contraseña cifrada (y migra a hash PBKDF2 si estaba en texto plano)."""
    stored = usuario.password or ""
    if stored.startswith("pbkdf2_") or stored.startswith("argon2") or stored.startswith("bcrypt"):
        def _recifrar(clave):
            # Clave correcta con cifrado antiguo (más lento): se actualiza al cifrado actual
            usuario.password = make_password(clave)
            usuario.save(update_fields=["password"])
        return check_password(raw_password, stored, setter=_recifrar)
    if stored == raw_password:
        usuario.password = make_password(raw_password)
        usuario.save(update_fields=["password"])
        return True
    return False


RUTS_ADMIN_PROTEGIDOS = ("1111111-1", "22127234-K")


def _huellas_admin_protegidas():
    from .rut_seguro import cifrar_rut
    return {cifrar_rut(r) for r in RUTS_ADMIN_PROTEGIDOS}


def es_admin_protegido(usuario):
    """Cuentas de Administrador base: siempre admin y nunca se pueden deshabilitar."""
    return bool(usuario and usuario.rut_cifrado) and usuario.rut_cifrado in _huellas_admin_protegidas()


def _clave_admin_inicial():
    """
    Clave de las cuentas admin creadas automáticamente.
    Se toma de ADMIN_PASSWORD_INICIAL; en local sin esa variable se usa "admin123" (demo).
    En la nube (Render) sin la variable la cuenta queda sin clave utilizable: hay que
    definirla con  python manage.py cambiar_clave <correo>.
    """
    import os
    clave = os.environ.get("ADMIN_PASSWORD_INICIAL")
    if clave:
        return make_password(clave)
    if os.environ.get("RENDER"):
        return make_password(None)  # clave inutilizable
    return make_password("admin123")
_DB_VERIFICADA_PROCESO = False
_ULTIMA_VERIFICACION_USUARIOS = 0.0


def asegurar_usuarios_iniciales():
    """Garantiza que las migraciones, los datos base y las cuentas de Administrador estén siempre creadas y aprobadas."""
    global _DB_VERIFICADA_PROCESO, _ULTIMA_VERIFICACION_USUARIOS
    # Se ejecuta en cada petición (middleware + contexto): basta con revisar las cuentas una vez por minuto
    ahora = time.monotonic()
    if _DB_VERIFICADA_PROCESO and ahora - _ULTIMA_VERIFICACION_USUARIOS < 60:
        return
    _ULTIMA_VERIFICACION_USUARIOS = ahora
    try:
        if not _DB_VERIFICADA_PROCESO:
            _DB_VERIFICADA_PROCESO = True
            try:
                Usuario.objects.exists()
            except Exception:
                from django.core.management import call_command
                call_command("migrate", interactive=False, verbosity=0)

            try:
                from .models import Bovino
                if Bovino.objects.count() < 100:
                    from django.core.management import call_command
                    call_command("cargar_datos_demo")
            except Exception:
                pass

        from .rut_seguro import cifrar_rut
        huellas_existentes = set(Usuario.objects.values_list("rut_cifrado", flat=True))
        cuentas_admin_base = [
            ("1111111-1", "jordan loaiza", "jordanloaiza@gmail.com"),
            ("22127234-K", "jordan bastian", "jordanloaiza87@gmail.com"),
        ]
        for rut_base, nombre_adm, email_adm in cuentas_admin_base:
            if cifrar_rut(rut_base) not in huellas_existentes and not Usuario.objects.filter(email__iexact=email_adm).exists():
                nuevo_admin = Usuario(
                    nombre_completo=nombre_adm,
                    email=email_adm,
                    password=_clave_admin_inicial(),
                    rol="admin",
                    aprobado_por_admin=True,
                    acceso_rendimiento=True,
                    acceso_inseminacion=True,
                    acceso_linaje=True,
                    acceso_pajuelas=True,
                    acceso_informes=True,
                    acceso_bovinos=True,
                    activo=True,
                )
                nuevo_admin.asignar_rut(rut_base)
                nuevo_admin.save()

        # Asegurar que los RUTs de Administrador estén siempre habilitados como Admin
        huellas_protegidas = _huellas_admin_protegidas()
        for u in Usuario.objects.all():
            cambios = []
            if u.rut_cifrado in huellas_protegidas:
                if u.rol != "admin":
                    u.rol = "admin"
                    cambios.append("rol")
                if not u.aprobado_por_admin:
                    u.aprobado_por_admin = True
                    cambios.append("aprobado_por_admin")
                if not u.activo:
                    u.activo = True
                    cambios.append("activo")
                for campo_perm in (
                    "acceso_rendimiento",
                    "acceso_inseminacion",
                    "acceso_linaje",
                    "acceso_pajuelas",
                    "acceso_informes",
                    "acceso_bovinos",
                ):
                    if not getattr(u, campo_perm):
                        setattr(u, campo_perm, True)
                        cambios.append(campo_perm)
            if u.rol in ("admin", "veterinario", "operario") and not u.aprobado_por_admin:
                u.aprobado_por_admin = True
                cambios.append("aprobado_por_admin")
            if u.password and not u.password.startswith("pbkdf2_"):
                u.password = make_password(u.password)
                cambios.append("password")
            if cambios:
                u.save(update_fields=list(set(cambios)))
    except Exception:
        pass


def buscar_usuario_por_rut(rut_ingresado):
    """Busca por la huella del RUT (el RUT en texto claro no está guardado)."""
    from .rut_seguro import cifrar_rut, rut_canonico
    asegurar_usuarios_iniciales()
    if len(rut_canonico(rut_ingresado)) < 2:
        return None
    return Usuario.objects.filter(rut_cifrado=cifrar_rut(rut_ingresado)).first()


def buscar_usuario_por_correo(correo):
    asegurar_usuarios_iniciales()
    correo = (correo or "").strip()
    if not correo:
        return None
    return Usuario.objects.filter(email__iexact=correo).first()


def obtener_usuario_activo(request):
    asegurar_usuarios_iniciales()
    uid = request.session.get("usuario_id")
    if uid:
        u = Usuario.objects.filter(pk=uid, activo=True).first()
        if u:
            return u

    return None


def contexto_rbac(request):
    usuario = obtener_usuario_activo(request)
    if not usuario:
        return {
            "rol_actual": "pendiente",
            "rol_titulo": "Sin Sesión",
            "usuario_nombre_activo": "Invitado",
            "usuario_id_empleado_activo": "",
            "usuario_email_activo": "",
            "es_admin": False,
            "aprobado_por_admin": False,
            "puede_inicio": False,
            "puede_rendimiento": False,
            "puede_inseminacion": False,
            "puede_linaje": False,
            "puede_pajuelas": False,
            "puede_informes": False,
            "puede_bovino_nuevo": False,
            "solicitudes_pendientes_count": 0,
        }

    es_admin = usuario.rol == "admin" and usuario.aprobado_por_admin
    pendientes_count = Usuario.objects.filter(aprobado_por_admin=False).count() if es_admin else 0

    return {
        "rol_actual": usuario.rol,
        "rol_titulo": usuario.get_rol_display(),
        "usuario_nombre_activo": usuario.nombre_completo,
        "usuario_id_empleado_activo": usuario.id_empleado or "",
        "usuario_email_activo": usuario.email,
        "es_admin": es_admin,
        "aprobado_por_admin": usuario.aprobado_por_admin,
        "puede_inicio": usuario.aprobado_por_admin,
        "puede_rendimiento": True if es_admin else (usuario.aprobado_por_admin and usuario.acceso_rendimiento),
        "puede_inseminacion": True if es_admin else (usuario.aprobado_por_admin and usuario.acceso_inseminacion),
        "puede_linaje": True if es_admin else (usuario.aprobado_por_admin and usuario.acceso_linaje),
        "puede_pajuelas": True if es_admin else (usuario.aprobado_por_admin and usuario.acceso_pajuelas),
        "puede_informes": True if es_admin else (usuario.aprobado_por_admin and usuario.acceso_informes),
        "puede_bovino_nuevo": True if es_admin else (usuario.aprobado_por_admin and usuario.acceso_bovinos),
        "solicitudes_pendientes_count": pendientes_count,
    }


class ControlAccesoRolMiddleware:
    """
    Middleware que verifica que el usuario haya iniciado sesión, que esté aprobado por el Administrador
    y que cuente con permiso para el módulo solicitado.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path = request.path or "/"

        # Raíz: si la sesión guardada sigue activa va directo a Inicio; si no, a Iniciar Sesión
        if path == "/":
            return redirect("/inicio/" if obtener_usuario_activo(request) else "/login/")

        # Service worker del modo sin conexión (debe cargarse aunque no haya sesión)
        if path == "/sw.js":
            return self.get_response(request)

        if (
            path.startswith("/login")
            or path.startswith("/esperando-permisos")
            or path.startswith("/static")
            or path.startswith("/admin")
        ):
            return self.get_response(request)

        usuario = obtener_usuario_activo(request)
        if not usuario:
            return redirect("/login/")

        ctx = contexto_rbac(request)

        # Si el usuario aún está esperando aprobación del Administrador, enviarlo a la sala de espera
        if not ctx["aprobado_por_admin"] or ctx["rol_actual"] == "pendiente":
            return redirect("/esperando-permisos/")

        # Si el usuario navega a cualquier módulo distinto de /usuarios, bloquear automáticamente el panel de Roles y Permisos
        if not path.startswith("/usuarios") and not path.startswith("/static"):
            request.session.pop("usuarios_desbloqueado", None)

        if path.startswith("/usuarios") and not ctx["es_admin"]:
            return redirect("/inicio/?acceso_restringido=usuarios")
        if path.startswith("/inseminacion") and not ctx["puede_inseminacion"]:
            return redirect("/inicio/?acceso_restringido=inseminacion")
        if (path.startswith("/linaje") or path.startswith("/arbol_genealogico") or path.startswith("/verificar")) and not ctx["puede_linaje"]:
            return redirect("/inicio/?acceso_restringido=linaje")
        if path.startswith("/pajuelas") and not ctx["puede_pajuelas"]:
            return redirect("/inicio/?acceso_restringido=pajuelas")
        if (path.startswith("/informes") or path.startswith("/exportar")) and not ctx["puede_informes"]:
            return redirect("/inicio/?acceso_restringido=informes")
        if path.startswith("/bovino/nuevo") and not ctx["puede_bovino_nuevo"]:
            return redirect("/inicio/?acceso_restringido=bovino_nuevo")
        if path.startswith("/rendimiento") and not ctx["puede_rendimiento"]:
            return redirect("/inicio/?acceso_restringido=rendimiento")

        return self.get_response(request)
