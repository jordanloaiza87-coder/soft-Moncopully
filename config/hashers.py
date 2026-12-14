"""
Cifrado de contraseñas más liviano para el servidor gratuito (poca CPU).

Django 6 usa 1.500.000 iteraciones PBKDF2: en el plan gratis de Render cada inicio de
sesión tardaba varios segundos. 150.000 iteraciones sigue siendo PBKDF2-SHA256 con sal
(el mismo nivel que recomendaba Django en 2016) y verifica unas 10 veces más rápido.
Las claves antiguas siguen funcionando y se vuelven a cifrar al iniciar sesión.
"""
from django.contrib.auth.hashers import PBKDF2PasswordHasher


class PBKDF2Rapido(PBKDF2PasswordHasher):
    iterations = 150_000
