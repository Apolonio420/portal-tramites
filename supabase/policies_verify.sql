-- Script de verificación de políticas RLS
-- Ejecutar estas consultas en Supabase SQL Editor para validar que las políticas funcionan correctamente

-- ============================================================================
-- PRUEBA 1: Verificar que usuarios solo ven sus propias solicitudes
-- ============================================================================
-- PASOS:
-- 1. Crear dos usuarios de prueba (user_a y user_b)
-- 2. Crear solicitudes para cada usuario
-- 3. Ejecutar esta consulta como user_a
-- 4. Debe retornar solo las solicitudes de user_a

-- Simular usuario autenticado (reemplazar con un UUID real de usuario)
-- SET LOCAL ROLE authenticated;
-- SET LOCAL request.jwt.claim.sub = 'UUID_DEL_USUARIO_A';

SELECT 
  s.id,
  s.numero_expediente,
  s.categoria,
  s.estado,
  p.nombre as persona_nombre,
  p.user_id
FROM solicitudes s
JOIN personas p ON p.id = s.persona_id
ORDER BY s.created_at DESC;

-- ============================================================================
-- PRUEBA 2: Verificar que staff puede ver todas las solicitudes
-- ============================================================================
-- PASOS:
-- 1. Asignar rol 'staff' o 'admin' en app_metadata.roles a un usuario
-- 2. Ejecutar esta consulta como ese usuario
-- 3. Debe retornar todas las solicitudes sin importar el dueño

-- Verificar que is_staff funciona correctamente
SELECT 
  auth.uid() as current_user_id,
  is_staff(auth.uid()) as is_staff_check,
  COUNT(*) as total_solicitudes
FROM solicitudes;

-- ============================================================================
-- PRUEBA 3: Verificar que usuarios no pueden modificar solicitudes ajenas
-- ============================================================================
-- PASOS:
-- 1. Crear solicitud como user_a
-- 2. Intentar actualizar como user_b (debe fallar)
-- 3. Intentar actualizar como user_a (debe funcionar si está en borrador)
-- 4. Intentar actualizar como staff (debe funcionar siempre)

-- Esta consulta debe fallar si el usuario no es dueño ni staff
-- UPDATE solicitudes 
-- SET observaciones = 'Test update'
-- WHERE id = 'UUID_DE_SOLICITUD';

-- Verificar políticas de actualización
SELECT 
  s.id,
  s.estado,
  p.user_id as owner_user_id,
  auth.uid() as current_user_id,
  is_staff(auth.uid()) as is_staff,
  CASE 
    WHEN p.user_id = auth.uid() AND s.estado = 'borrador' THEN 'Puede actualizar (dueño, borrador)'
    WHEN is_staff(auth.uid()) THEN 'Puede actualizar (staff)'
    ELSE 'NO puede actualizar'
  END as permisos_actualizacion
FROM solicitudes s
JOIN personas p ON p.id = s.persona_id
LIMIT 10;

-- ============================================================================
-- PRUEBA ADICIONAL: Verificar políticas de documentos
-- ============================================================================

-- Usuarios solo pueden ver documentos de sus solicitudes
SELECT 
  d.id,
  d.nombre_archivo,
  d.codigo_documento,
  s.estado as solicitud_estado,
  p.user_id as owner_user_id,
  auth.uid() as current_user_id
FROM documentos d
JOIN solicitudes s ON s.id = d.solicitud_id
JOIN personas p ON p.id = s.persona_id
ORDER BY d.created_at DESC;

-- ============================================================================
-- PRUEBA ADICIONAL: Verificar función is_staff
-- ============================================================================

-- Verificar usuarios con rol staff
SELECT 
  id,
  email,
  raw_app_meta_data->'roles' as roles,
  is_staff(id) as is_staff_result
FROM auth.users
WHERE raw_app_meta_data->'roles' IS NOT NULL;

-- ============================================================================
-- NOTAS PARA EJECUTAR PRUEBAS
-- ============================================================================
-- 
-- 1. Para probar como usuario específico, usar Service Role Key temporalmente
--    o crear funciones de prueba que simulen el contexto del usuario
--
-- 2. Para asignar rol staff a un usuario:
--    UPDATE auth.users 
--    SET raw_app_meta_data = jsonb_set(
--      COALESCE(raw_app_meta_data, '{}'::jsonb),
--      '{roles}',
--      '["staff"]'::jsonb
--    )
--    WHERE id = 'UUID_DEL_USUARIO';
--
-- 3. Para verificar políticas en producción, usar la consola de Supabase
--    y ejecutar consultas con diferentes usuarios autenticados
--
-- 4. Las políticas RLS solo se aplican cuando se usa la clave ANON_KEY,
--    no con SERVICE_ROLE_KEY (que bypassa RLS)


