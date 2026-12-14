"""
Protección del RUT de los usuarios (Ley 21.719 de Protección de Datos Personales).

El RUT nunca se guarda en texto claro: se guarda su huella HMAC-SHA256, calculada con una
clave secreta que vive en el servidor (no en la base de datos). Así:
  - se puede comprobar si un RUT ya está registrado o si coincide con el de una cuenta,
  - pero nadie puede leer el RUT desde la base de datos, ni siquiera con acceso a ella.
Solo se guardan aparte los últimos 3 dígitos, para que el Administrador identifique a la persona.

Clave: variable de entorno RUT_HASH_KEY; si no existe, se deriva de DJANGO_SECRET_KEY.
IMPORTANTE: si esa clave cambia, los RUT ya guardados dejan de coincidir (el inicio de sesión
por correo sigue funcionando, pero la recuperación de contraseña por RUT no).
"""
import hashlib
import hmac
import os

from django.conf import settings


def rut_canonico(rut):
    """'22.127.234-k' -> '22127234K' (solo dígitos y K)."""
    return "".join(ch for ch in str(rut or "").upper() if ch.isdigit() or ch == "K")


def rut_valido(rut):
    """Valida largo y dígito verificador (módulo 11)."""
    canon = rut_canonico(rut)
    if len(canon) < 8 or len(canon) > 9:
        return False
    cuerpo, dv = canon[:-1], canon[-1]
    if not cuerpo.isdigit():
        return False
    suma, factor = 0, 2
    for digito in reversed(cuerpo):
        suma += int(digito) * factor
        factor = 2 if factor == 7 else factor + 1
    resto = 11 - (suma % 11)
    esperado = "0" if resto == 11 else "K" if resto == 10 else str(resto)
    return dv == esperado


def _clave():
    base = os.environ.get("RUT_HASH_KEY") or ("moncopulli-rut:" + settings.SECRET_KEY)
    return hashlib.sha256(base.encode("utf-8")).digest()


def cifrar_rut(rut):
    """Huella irreversible del RUT (64 caracteres hexadecimales)."""
    return hmac.new(_clave(), rut_canonico(rut).encode("utf-8"), hashlib.sha256).hexdigest()


def rut_coincide(rut, huella):
    return bool(huella) and hmac.compare_digest(cifrar_rut(rut), huella)


def ultimos_digitos(rut):
    """Últimos 3 dígitos del número (sin el dígito verificador)."""
    return rut_canonico(rut)[:-1][-3:]


def rut_oculto(ultimos):
    """Forma de mostrar el RUT: solo los últimos 3 dígitos."""
    return f"•••••{ultimos}" if ultimos else "—"
