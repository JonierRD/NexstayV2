# Demo web de Nexstay en Render y Supabase

Esta configuración es para una demostración académica con datos ficticios. Usa
una instancia de SAPAY/Nexstay y una única base de datos; no implementa
aislamiento entre hoteles ni debe usarse con datos reales.

## Arquitectura

```text
Navegador
  ├── Interfaz React: Render Static Site
  └── API NestJS: Render Web Service
          └── PostgreSQL: Supabase
```

El renderer se sirve como archivos estáticos, pero sigue siendo interactivo y
consume la API. El asistente web y de escritorio usa un endpoint autenticado de
la API; la clave del proveedor de IA permanece en el servidor.

## 1. Preparar Supabase

1. Crea un proyecto Supabase para la demo y elige una región cercana a Render.
2. En **Connect**, copia la cadena de **Session pooler** (puerto `5432`).
3. Usa esa cadena como `DATABASE_URL` en Render. Conserva el usuario y el host
   que entrega Supabase; sustituye la contraseña y codifica sus caracteres
   especiales para una URL. Incluye `schema=public` en la cadena si no aparece.
4. No uses la contraseña de Supabase en el frontend ni la subas al repositorio.

## 2. Publicar los servicios en Render

1. Sube estos cambios a una rama del repositorio en GitHub.
2. En Render, crea un **Blueprint** y conecta ese repositorio. Render leerá el
   `render.yaml` de la raíz y creará la API y el sitio estático.
3. Cuando solicite los valores secretos:
   - `DATABASE_URL`: la cadena de Supabase del paso anterior.
   - `SEED_ADMIN_PASSWORD`: crea una contraseña temporal fuerte para la cuenta
     demo. No la pongas en el código.
   - `OPENROUTER_API_KEY`: crea una clave de OpenRouter con límite de gasto y
     guárdala como variable secreta solo en el servicio de API. Nunca la
     configures en el Static Site ni en una variable `VITE_*`.
   - `CORS_ORIGINS`: el origen exacto del Static Site, por ejemplo
     `https://nexstay-demo-web.onrender.com`, sin `/` al final. Verifica el
     dominio que Render asigne y actualiza esta variable si es diferente.
4. `JWT_SECRET` se genera automáticamente. El frontend obtiene la URL de la API
   del servicio de Render mediante el Blueprint.
5. Espera a que termine el despliegue. Al arrancar, la API aplica las
   migraciones Prisma sobre la base vacía y crea el administrador demo y las
   habitaciones iniciales.
6. Si el Blueprint ya existía antes de añadir la clave, abre el servicio
   `nexstay-demo-api` en Render, entra a **Environment**, añade
   `OPENROUTER_API_KEY` como variable secreta y guarda para volver a desplegar.

La cuenta inicial usa `demo@nexstay.local`, rol **Administrador** y la
contraseña que configuraste en `SEED_ADMIN_PASSWORD`. El endpoint público de
primer inicio no revela las credenciales en producción.

## 3. Probar antes de compartir

1. Abre `https://<servicio-api>.onrender.com/health`; debe responder con
   `{"status":"ok","service":"sapay-api"}`.
2. Abre el dominio del Static Site, inicia sesión con la cuenta demo y prueba
   crear y consultar un registro.
3. Revisa los logs de la API en Render si falla el arranque o la migración.
4. Antes de la exposición, abre ambos servicios con tiempo: Render Free puede
   dormir la API y Supabase Free puede pausar el proyecto tras inactividad.

## Límites de esta demo

- Usa datos inventados; esta configuración no ofrece aislamiento por hotel ni
  está preparada para información real.
- El asistente solo responde sobre el uso de SAPAY. Requiere
  `OPENROUTER_API_KEY` en el servidor, respeta la opción de IA en Configuración
  y limita cada cuenta a 10 preguntas por conversación, 5 cada 10 minutos y 30
  al día. También limita cada pregunta a 1200 caracteres y la respuesta a 500
  tokens. Los límites se verifican en la API y el historial de uso no guarda el
  texto de las conversaciones.
- El asistente recibe contexto estático del módulo y del rol, no registros ni
  datos en tiempo real del hotel. El servidor rechaza preguntas fuera del
  alcance y detecta formatos habituales de correos, teléfonos, identificaciones
  y credenciales; aun así, no escribas datos personales en el chat.
- Los límites de la aplicación no reemplazan el límite de gasto configurado en
  OpenRouter. No introduzcas datos reales de huéspedes en esta demo.
- El restablecimiento por correo requiere configurar SMTP. Sin SMTP no se debe
  contar con esa función durante la demostración.
- Los servicios gratuitos pueden tardar en responder después de estar inactivos.
