# SAPAY con Docker

Los servicios de backend (PostgreSQL + API NestJS) se levantan con Docker Compose.
La aplicación de escritorio Electron se ejecuta en la máquina host en modo
desarrollo, porque necesita una interfaz gráfica.

## Estructura

| Archivo               | Función                                                                             |
| --------------------- | ----------------------------------------------------------------------------------- |
| `Dockerfile`          | Construye la imagen de la API desde el monorepo (npm workspaces + Prisma + NestJS). |
| `docker-compose.yml`  | Define los servicios `postgres` y `api` y sus volúmenes.                            |
| `.dockerignore`       | Evita copiar `node_modules`, secretos y builds al contexto de Docker.               |
| `.env.docker.example` | Plantilla de variables. Copiar a `.env.docker`.                                     |
| `.env.docker`         | Variables locales (ignorado por Git).                                               |

## Puesta en marcha

```powershell
npm run docker:up
# equivalente a: docker compose --env-file .env.docker up -d --build
```

Verificar:

```powershell
docker compose --env-file .env.docker ps
docker compose --env-file .env.docker logs -f api
curl.exe http://localhost:3333/health
```

Respuesta esperada del health check:

```json
{ "status": "ok", "service": "sapay-api" }
```

## Conectar el escritorio

No usar `npm run dev`, porque eso levanta otra API local en el puerto 3333.
Usar únicamente:

```powershell
npm run dev:desktop
```

En modo desarrollo el proceso principal de Electron no inicia PostgreSQL
embebido ni la API hija: solo espera a que la API de Docker responda en
`127.0.0.1:3333`. CORS ya permite el origen `http://localhost:5173`.

El Compose local permite mostrar las credenciales del primer arranque mediante
`SEED_EXPOSE_CREDENTIALS=true`. Para un despliegue público, esa opción debe
permanecer desactivada y se debe configurar `SEED_ADMIN_PASSWORD` como secreto.

## Credencial inicial

El seed crea el administrador en el primer arranque y guarda la contraseña
temporal en `/app/data/first-run.json` dentro del contenedor `api`:

```powershell
docker compose cp api:/app/data/first-run.json ./first-run.json
Get-Content ./first-run.json
```

El archivo se elimina automáticamente cuando el administrador cambia la
contraseña. No olvidar borrar `first-run.json` del host después de leerlo.

## Comandos útiles

```powershell
# Ver logs de la API
npm run docker:logs

# Reiniciar la API
docker compose --env-file .env.docker restart api

# Apagar conservando los datos
npm run docker:down

# Apagar y borrar la base de datos (reset total)
npm run docker:reset
```

Si el puerto 5432 está ocupado por un PostgreSQL local, cambiar el mapeo en
`docker-compose.yml` a `"5433:5432"`. El nombre `postgres:5432` que usa la API
dentro de la red de Compose no debe cambiar.

## Solución de problemas: `docker` no se reconoce

En esta máquina Docker Desktop está instalado en
`C:\Users\Jonier\AppData\Local\Programs\DockerDesktop` y el usuario ya tiene en
su PATH `...\resources\bin`, pero una terminal abierta antes de la instalación
no lo ve. Basta con **cerrar y abrir un PowerShell nuevo** (o reiniciar VS Code).
Para arreglar la sesión actual sin cerrarla:

```powershell
$env:Path = "C:\Users\Jonier\AppData\Local\Programs\DockerDesktop\resources\bin;$env:Path"
docker --version
```

Si falta `docker-credential-desktop`, está en esa misma carpeta; el error
aparece al hacer `docker build` y se resuelve con esa misma línea.

## Por qué Electron no está en Docker

Electron es una aplicación de escritorio: para ejecutarla en un contenedor
haría falta un servidor X11 (VcXsrv en Windows, WSLg) y compartir `DISPLAY`.
Eso agrega fragilidad sin beneficio para el backend. La entrega conteneriza los
servicios reales: base de datos y API.
