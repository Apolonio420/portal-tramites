# Variables de Entorno - Validación con Zod

Este proyecto utiliza validación estricta de variables de entorno con Zod para garantizar la seguridad y prevenir errores en tiempo de ejecución.

## Archivo de Configuración

Todas las variables de entorno se validan en `src/env.ts`:

- **Variables públicas**: `env` (disponible en cliente y servidor)
- **Variables del servidor**: `getServerEnv()` (solo servidor)

## Variables Requeridas

### Variables Públicas (Cliente + Servidor)

Estas variables están disponibles tanto en el cliente como en el servidor:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_clave_anonima_aqui
```

### Variables del Servidor (Solo Servidor)

⚠️ **ADVERTENCIA**: Esta variable NUNCA debe usarse en componentes cliente o código que se ejecute en el navegador.

```env
SUPABASE_SERVICE_ROLE_KEY=tu_clave_service_role_aqui
```

## Validación

### Build-time

Las variables públicas se validan en tiempo de compilación. Si faltan o son inválidas, el build fallará con un error claro.

### Runtime

- Las variables públicas se validan cada vez que se importa `env`
- Las variables del servidor se validan solo cuando se llama `getServerEnv()` desde código del servidor
- Si intentas acceder a `getServerEnv()` desde código cliente, se lanzará un error

## Uso

### En componentes cliente

```typescript
import { env } from "@/src/env"

// ✅ Correcto - solo variables públicas
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL
```

### En Server Components / Server Actions / API Routes

```typescript
import { env, getServerEnv } from "@/src/env"

// ✅ Variables públicas
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL

// ✅ Variables del servidor (solo en servidor)
const serverEnv = getServerEnv()
const serviceKey = serverEnv.SUPABASE_SERVICE_ROLE_KEY
```

### En funciones del servidor

```typescript
"use server"

import { getServerEnv } from "@/src/env"
import { createSupabaseAdminClient } from "@/lib/supabase-server"

export async function algunaAccion() {
  // ✅ getServerEnv() está protegido - solo funciona en servidor
  const adminClient = await createSupabaseAdminClient()
  // ...
}
```

## Protección contra Exposición de Secretos

El sistema está diseñado para prevenir que los secretos se expongan en el cliente:

1. **`getServerEnv()`** verifica `typeof window !== "undefined"` y lanza error si se ejecuta en cliente
2. **`createSupabaseAdminClient()`** en `lib/supabase-server.ts` usa `getServerEnv()` internamente
3. Todos los archivos que usan `SUPABASE_SERVICE_ROLE_KEY` deben estar marcados con `"use server"`

## Verificación de Seguridad

Para verificar que no hay secretos expuestos:

```bash
# Buscar uso de SERVICE_ROLE_KEY en código cliente
grep -r "SERVICE_ROLE_KEY" app --include="*.tsx" --include="*.ts" | grep -v "use server"
grep -r "getSupabaseServiceRoleClient" app --include="*.tsx" --include="*.ts" | grep -v "use server"
```

## Errores Comunes

### Error: "Variables de entorno públicas faltantes"

**Causa**: Faltan `NEXT_PUBLIC_SUPABASE_URL` o `NEXT_PUBLIC_SUPABASE_ANON_KEY`

**Solución**: Agregar las variables en `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

### Error: "Intentando acceder a variables de entorno del servidor desde el cliente"

**Causa**: Se intentó usar `getServerEnv()` o `getSupabaseServiceRoleClient()` en un componente cliente

**Solución**: Mover la lógica a un Server Action o API Route

### Error: "Variables de entorno del servidor faltantes"

**Causa**: Falta `SUPABASE_SERVICE_ROLE_KEY` cuando se ejecuta código del servidor

**Solución**: Agregar la variable en `.env.local`:
```env
SUPABASE_SERVICE_ROLE_KEY=...
```

## Ejemplo de `.env.local`

```env
# Variables públicas (disponibles en cliente y servidor)
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Variable del servidor (solo servidor - NUNCA exponer en cliente)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Referencias

- [Next.js Environment Variables](https://nextjs.org/docs/app/building-your-application/configuring/environment-variables)
- [Supabase Documentation](https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs)


