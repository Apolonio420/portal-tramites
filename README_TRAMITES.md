# Portal de Trámites OSPRERA

Sistema de gestión de trámites para afiliados de OSPRERA, migrado desde el sistema de reclamos.

## Estructura del Proyecto

### Componentes Reutilizables

- `components/Layout.tsx` - Layout principal con header y footer institucional
- `components/Footer.tsx` - Footer institucional con información de contacto
- `components/Stepper.tsx` - Componente de stepper/wizard reutilizable
- `components/FormInput.tsx` - Componentes de formulario con react-hook-form + zod
- `components/ConfirmationCard.tsx` - Tarjeta de confirmación tras enviar trámite
- `components/TramiteWizard.tsx` - Wizard parametrizable por categoría de trámite

### Configuración

- `config/tramites.ts` - Configuración de categorías de trámites y documentos requeridos

### Servicios y Helpers

- `lib/supabase-server.ts` - Helpers de Supabase para SSR
- `lib/services/solicitudes-service.ts` - Servicio de gestión de solicitudes

### API Routes

- `app/api/solicitudes/route.ts` - POST para crear solicitud
- `app/api/solicitudes/[id]/route.ts` - GET para obtener solicitud
- `app/api/solicitudes/[id]/documentos/route.ts` - POST para subir documentos
- `app/api/solicitudes/[id]/accion/route.ts` - POST para acciones (enviar, observar, aprobar, rechazar)

### Páginas

- `app/tramites/page.tsx` - Landing page con tarjetas de categorías
- `app/tramites/[categoria]/page.tsx` - Wizard de trámite por categoría
- `app/mis-tramites/page.tsx` - Autogestión de trámites del usuario
- `app/admin/queue/page.tsx` - Backoffice para gestión de trámites

### Base de Datos

- `supabase/migrations/001_tramites_schema.sql` - Schema SQL para Supabase

## Variables de Entorno

Crear archivo `.env.local` con:

```env
NEXT_PUBLIC_SUPABASE_URL=tu_url_de_supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_clave_anonima
SUPABASE_SERVICE_ROLE_KEY=tu_clave_service_role
RESEND_API_KEY=tu_clave_resend_opcional
```

## Configuración de Supabase

1. Ejecutar el script SQL en Supabase SQL Editor: `supabase/migrations/001_tramites_schema.sql`
2. Crear bucket de storage llamado `tramites` en Supabase Storage
3. Configurar políticas RLS según el schema

## Categorías de Trámites

- **DIABETES** - Trámites relacionados con cobertura de diabetes
- **DISCAPACIDAD** - Trámites relacionados con discapacidad
- **SALUD SEXUAL** - Trámites relacionados con salud sexual y reproductiva
- **PRÓTESIS** - Trámites relacionados con prótesis y órtesis
- **CRÓNICAS** - Trámites relacionados con enfermedades crónicas
- **TRATAMIENTOS ESPECIALES** - Trámites relacionados con tratamientos especiales

## Flujo de Trámites

1. Usuario selecciona categoría en `/tramites`
2. Completa wizard de 5 pasos:
   - Datos Personales
   - Información del Trámite
   - Documentos (requeridos y opcionales)
   - Declaraciones
   - Revisión
3. Solicitud se crea en estado "borrador"
4. Usuario sube documentos (se validan según configuración)
5. Usuario envía solicitud → estado "pendiente", se genera número de expediente
6. Staff revisa en `/admin/queue` y puede:
   - Aprobar → estado "aprobado"
   - Observar → estado "observado" (requiere completar documentos faltantes)
   - Rechazar → estado "rechazado"

## Seguridad

- RLS (Row Level Security) habilitado en todas las tablas
- Usuarios solo ven sus propias solicitudes
- Staff puede ver todas las solicitudes
- Storage con URLs firmadas para documentos
- Validación de tipos y tamaños de archivos según configuración

## Notas de Migración

- Se mantiene la identidad visual del sistema original (colores OSPRERA #00613c, #ffd100)
- Componentes visuales extraídos y reutilizables
- Lógica específica de "reclamos" eliminada
- Integración completa con Supabase (Auth, DB, Storage + RLS)
- Wizard parametrizable por categoría


