# Publicar Moncopulli en la nube (Render + Supabase)

La app Django corre en **Render** y los datos quedan en **PostgreSQL de Supabase**.
No depende de que el PC esté encendido.

---

## 0. Antes de empezar

1. Cambiar las claves por defecto (`admin123`) de las cuentas que aún la tienen:
   ```powershell
   .\venv\Scripts\python.exe manage.py cambiar_clave EMP-0001
   .\venv\Scripts\python.exe manage.py cambiar_clave EMP-0003
   .\venv\Scripts\python.exe manage.py cambiar_clave EMP-0004
   .\venv\Scripts\python.exe manage.py cambiar_clave EMP-0005
   ```
   (También sirve el correo del usuario en vez del ID de empleado.)

   **RUT protegido:** el RUT se guarda solo como huella HMAC-SHA256 (no se puede leer) más
   sus últimos 3 dígitos. La clave de esa huella es `RUT_HASH_KEY` o, si no existe, se deriva
   de `DJANGO_SECRET_KEY`. Si esa clave cambia, la recuperación de contraseña por RUT deja de
   reconocer los RUT ya guardados (el inicio de sesión por correo no se ve afectado).
2. Subir el código a un repositorio de GitHub al que su cuenta tenga acceso
   (incluyendo `render.yaml`, `build.sh` y las carpetas `static/`).

---

## 1. Crear la base en Supabase

1. Entrar a <https://supabase.com> → **New project**.
2. Elegir una **contraseña de base de datos** (guárdela) y la región más cercana
   (**East US (North Virginia)**, la misma zona donde corre Render).
3. Cuando el proyecto esté listo: botón **Connect** (arriba) → pestaña **Connection string** →
   **Session pooler** → copiar la URI. Se ve así:
   ```
   postgresql://postgres.xxxxxxxx:[YOUR-PASSWORD]@aws-0-sa-east-1.pooler.supabase.com:5432/postgres
   ```
   - Reemplace `[YOUR-PASSWORD]` por su contraseña y agregue `?sslmode=require` al final.
   - Use **Session pooler** (puerto 5432): la conexión "Direct" solo funciona por IPv6 y
     Render no la soporta; el "Transaction pooler" (6543) no es compatible con Django.
4. **Seguridad (importante):** esta app no usa la API pública de Supabase, así que desactívela
   para que nadie pueda leer las tablas con la clave `anon`:
   **Project Settings → Data API →** desactivar la Data API (o quitar `public` de
   *Exposed schemas*).

## 2. Copiar los datos actuales a Supabase

```powershell
.\venv\Scripts\python.exe copiar_a_nube.py "postgresql://postgres.xxxx:CLAVE@aws-0-....pooler.supabase.com:5432/postgres?sslmode=require"
```
Escriba `SI` cuando lo pida. Copia bovinos, inseminaciones, pajuelas, usuarios, etc.

## 3. Publicar la app en Render

1. Entrar a <https://render.com> (puede ingresar con su cuenta de GitHub).
2. **New → Blueprint** → elegir el repositorio. Render lee `render.yaml`.
3. Cuando pida `DATABASE_URL`, pegue la **misma URI de Supabase** del paso 2.
4. **Apply**. La primera publicación tarda unos minutos. Queda en
   `https://moncopulli.onrender.com` (o el nombre que Render asigne).

Cada `git push` a la rama principal vuelve a publicar la app automáticamente.

---

## Límites de los planes gratuitos

- **Render free:** la app se duerme tras ~15 min sin visitas; la siguiente carga tarda ~1 min.
  Plan *Starter* (pago) la mantiene siempre activa: cambiar `plan: free` en `render.yaml`.
- **Supabase free:** pausa el proyecto si pasa ~1 semana **sin actividad** en la base;
  se reactiva desde el panel de Supabase. Con uso normal no ocurre.
- Los precios y límites cambian: confírmelos en cada sitio.

## Respaldo

En Supabase: **Database → Backups** (el plan gratis no guarda respaldos descargables;
puede usar `pg_dump` con la misma URI para respaldar manualmente).
