# Configuración de Supabase Storage - Bucket `tramites`

Este documento describe cómo configurar el bucket de storage **privado** `tramites` en Supabase para almacenar los documentos de los trámites.

## ⚠️ IMPORTANTE: Bucket Privado

El bucket `tramites` es **PRIVADO** por diseño de seguridad. Los documentos almacenados **NO** son accesibles públicamente.

### Acceso a Documentos

Los documentos solo pueden ser accedidos mediante:

1. **Signed URLs temporales** (recomendado para clientes):
   - Generadas por el servidor usando `createSignedUrl()`
   - Válidas por un tiempo limitado (típicamente 10 minutos)
   - No requieren autenticación adicional una vez generadas
   - Ejemplo: `/api/documentos/:id/signed-url`

2. **Endpoint server-side para staff** (solo administradores):
   - Endpoint: `GET /api/admin/documentos/:docId`
   - Requiere autenticación y rol de staff
   - Genera signed URLs cortas (2 minutos) para revisión rápida
   - Usa `createSupabaseAdminClient()` para bypass RLS

### ⛔ NO está permitido:

- ❌ Acceso directo mediante URL pública
- ❌ Compartir URLs firmadas de larga duración
- ❌ Usar `SUPABASE_SERVICE_ROLE_KEY` en código cliente
- ❌ Exponer rutas de storage directamente sin autenticación

## Requisitos Previos

- Acceso al dashboard de Supabase
- Permisos de administrador en el proyecto
- Las variables de entorno configuradas (ver `src/env.ts`)

## Paso 1: Crear el Bucket

1. Ve al dashboard de Supabase → **Storage**
2. Haz clic en **New bucket**
3. Configura el bucket:
   - **Name**: `tramites`
   - **Public bucket**: ❌ **NO** (debe ser privado)
   - **File size limit**: Opcional (recomendado: 10MB por archivo)
   - **Allowed MIME types**: Opcional (recomendado: `application/pdf,image/jpeg,image/png`)

4. Haz clic en **Create bucket**

## Paso 2: Configurar Políticas RLS (Storage Policies)

**IMPORTANTE**: Como el bucket es privado, las políticas RLS deben ser restrictivas. **NO** permitas acceso directo a objetos mediante SELECT público.

El bucket debe tener políticas RLS que permitan:

- ✅ Los usuarios solo pueden **subir** archivos en sus propias solicitudes
- ✅ El staff puede **subir** archivos en cualquier solicitud
- ❌ **NO** permitir SELECT directo (solo mediante signed URLs o endpoints server-side)
- ✅ Solo se pueden subir archivos en rutas específicas (ej: `tramites/{solicitud_id}/{uuid}-{filename}`)

### Política 1: Permitir subida de archivos a usuarios autenticados

```sql
-- Política: Los usuarios pueden subir archivos en sus propias carpetas
CREATE POLICY "Los usuarios pueden subir archivos en sus solicitudes"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'tramites' AND
  auth.uid()::text = (storage.foldername(name))[1]
);
```

**Nota**: Esta política asume que la estructura es `tramites/{user_id}/...`. Si usas `tramites/{solicitud_id}/...`, necesitarás una función helper para verificar que la solicitud pertenece al usuario.

### Política 2: NO permitir lectura directa (solo mediante signed URLs)

**IMPORTANTE**: No crear políticas de SELECT para lectura directa. El acceso debe ser solo mediante:

- Signed URLs generadas por el servidor
- Endpoints server-side protegidos (`/api/admin/documentos/:docId`)

Si necesitas políticas de SELECT para algún caso específico, puedes crear una política muy restrictiva:

```sql
-- Política: Solo permitir SELECT para signed URLs (esto se maneja automáticamente por Supabase)
-- Las signed URLs no requieren políticas RLS de SELECT porque están firmadas
-- Por lo tanto, NO necesitas crear políticas de SELECT para lectura directa
```

**Nota**: Las signed URLs generadas con `createSignedUrl()` funcionan sin necesidad de políticas RLS de SELECT porque están firmadas con el Service Role Key.

### Política 4: Permitir eliminación de archivos propios (opcional)

```sql
-- Política: Los usuarios pueden eliminar sus propios archivos (solo en borrador)
CREATE POLICY "Los usuarios pueden eliminar archivos de solicitudes en borrador"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'tramites' AND
  auth.uid()::text = (storage.foldername(name))[1] AND
  EXISTS (
    SELECT 1 FROM solicitudes
    WHERE solicitudes.id::text = (storage.foldername(name))[2]
    AND solicitudes.estado = 'borrador'
    AND EXISTS (
      SELECT 1 FROM personas
      WHERE personas.id = solicitudes.persona_id
      AND personas.user_id = auth.uid()
    )
  )
);
```

## Paso 3: Configuración CORS (Opcional)

Si necesitas acceder a los archivos desde dominios específicos, configura CORS:

1. Ve a **Storage** → **Settings** → **CORS**
2. Agrega una regla CORS:

```json
{
  "origin": ["https://tu-dominio.com", "http://localhost:3000"],
  "methods": ["GET", "POST", "PUT", "DELETE"],
  "allowedHeaders": ["Authorization", "Content-Type"],
  "maxAgeSeconds": 3600
}
```

**Nota**: Para archivos privados, normalmente no necesitas CORS porque se acceden mediante URLs firmadas generadas en el servidor.

## Paso 4: Verificar la Configuración

### Prueba de Subida

```typescript
// En una Server Action o API Route
import { createSupabaseAdminClient } from "@/lib/supabase-server"

const adminClient = await createSupabaseAdminClient()
const file = new File([...], "test.pdf")

const { data, error } = await adminClient.storage
  .from("tramites")
  .upload(`test/${file.name}`, file)

if (error) {
  console.error("Error:", error)
}
```

### Prueba de Lectura con URL Firmada

```typescript
// Generar URL firmada (válida por 10 minutos por defecto)
import { createSignedUrl } from "@/src/lib/services/documentos-service"

const signedUrl = await createSignedUrl(`tramites/${solicitudId}/${filename}`, 10)
console.log("URL firmada:", signedUrl)
```

### Prueba de Endpoint Admin para Staff

```typescript
// Endpoint: GET /api/admin/documentos/:docId
// Requiere: autenticación + rol de staff
// Retorna: signed URL válida por 2 minutos

const response = await fetch(`/api/admin/documentos/${documentoId}`, {
  headers: {
    Authorization: `Bearer ${token}`,
  },
})

const { signedUrl } = await response.json()
// Usar signedUrl para descargar/previsualizar el documento
```

## Estructura de Archivos Recomendada

```
tramites/
  ├── {solicitud_id}/
  │   ├── anexo_ii_1234567890.pdf
  │   ├── dni_1234567891.pdf
  │   └── estudios_1234567892.pdf
  └── ...
```

**Formato**: `{solicitud_id}/{codigo_documento}_{timestamp}.{extension}`

## Seguridad

- ✅ El bucket es **privado** (no público)
- ✅ **NO** hay acceso directo a documentos (solo mediante signed URLs o endpoints server-side)
- ✅ Las políticas RLS controlan la subida de archivos
- ✅ Las URLs firmadas tienen expiración limitada (10 minutos para usuarios, 2 minutos para staff)
- ✅ Los archivos se validan antes de subir (tipo, tamaño)
- ✅ Los endpoints server-side validan autenticación y permisos de staff
- ⚠️ **NUNCA** exponer `SUPABASE_SERVICE_ROLE_KEY` en código cliente
- ⚠️ **NUNCA** crear políticas RLS de SELECT que permitan acceso directo público

## Troubleshooting

### Error: "new row violates row-level security policy"

- Verifica que las políticas RLS estén creadas correctamente
- Asegúrate de que el usuario esté autenticado
- Revisa que la estructura de carpetas coincida con las políticas

### Error: "The resource already exists"

- El archivo ya existe en esa ruta
- Usa timestamps únicos o UUIDs en los nombres de archivo
- O usa `upsert: true` si quieres reemplazar archivos existentes

### Error: "Bucket not found"

- Verifica que el bucket se llame exactamente `tramites`
- Asegúrate de que el proyecto sea el correcto
- Revisa las variables de entorno

## Referencias

- [Supabase Storage Documentation](https://supabase.com/docs/guides/storage)
- [Storage Policies](https://supabase.com/docs/guides/storage/security/access-control)
- [Signed URLs](https://supabase.com/docs/guides/storage/serving/downloads)

