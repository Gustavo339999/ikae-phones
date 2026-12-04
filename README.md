# IkaePhones

Página web de IkaePhones: catálogo con stock, precios en $ y Bs al tipo de cambio del día, y panel de administración.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html`, `styles.css`, `app.js` | La página pública |
| `admin.html` | Panel para cargar celulares, stock y tipo de cambio (`tu-web.vercel.app/admin`) |
| `config.js` | Tus datos: Supabase, WhatsApp, redes, ubicación |
| `api/tipo-cambio.js` | Lee el tipo de cambio oficial del BCB (función de Vercel) |
| `supabase-setup.sql` | Crea las tablas en Supabase |

## Pasos (una sola vez)

1. **Crear Supabase:** entra a supabase.com → New project (gratis).
2. **Crear tablas:** en Supabase → *SQL Editor* → pega todo `supabase-setup.sql` → *Run*.
3. **Crear tu usuario:** *Authentication → Users → Add user* → tu correo y contraseña (marca *Auto confirm*).
4. **Cerrar registros (¡importante!):** *Authentication → Sign In / Providers* → desactiva **Allow new users to sign up**. Así nadie más puede crear cuenta y editar tu stock.
5. **Copiar claves:** *Project Settings → API* → copia *Project URL* y *anon public key* en `config.js`.
6. Sube todo a GitHub. Vercel publica solo.
7. Entra a `https://ikae-phones.vercel.app/admin` y carga tus celulares.

## Tipo de cambio

- **Automático:** toma el oficial del BCB cada 6 horas.
- **Manual:** en el panel eliges "Manual" y pones el valor que quieras (por ejemplo, tu precio de venta).
- Si el BCB no responde, se usa el valor guardado en el panel.
