-- ============================================================================
-- MIGRACIÓN 002: Alinear estados y blindar RLS
-- ============================================================================
-- 
-- Objetivo:
-- 1. Asegurar que 'pendiente' existe en estado_tramite
-- 2. Crear índices para mejorar rendimiento
-- 3. Políticas RLS estrictas:
--    - Solo staff puede cambiar a aprobado|rechazado|observado|pendiente
--    - Solo owner puede crear borrador
--
-- Ejecutar en Supabase SQL Editor
-- ============================================================================

-- ============================================================================
-- 1. AGREGAR VALOR 'pendiente' AL ENUM (si no existe)
-- ============================================================================

DO $$
BEGIN
  -- Intentar agregar 'pendiente' si no existe
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumlabel = 'pendiente' 
    AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'estado_tramite')
  ) THEN
    ALTER TYPE estado_tramite ADD VALUE 'pendiente';
  END IF;
END $$;

-- ============================================================================
-- 2. ÍNDICES (crear si no existen)
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_solicitudes_estado ON solicitudes(estado);

-- ============================================================================
-- 3. ELIMINAR POLÍTICAS ANTERIORES DE SOLICITUDES (si existen)
-- ============================================================================

DROP POLICY IF EXISTS "solicitudes_update_own_borrador" ON solicitudes;
DROP POLICY IF EXISTS "solicitudes_update_staff" ON solicitudes;
DROP POLICY IF EXISTS "solicitudes_insert_own" ON solicitudes;
DROP POLICY IF EXISTS "solicitudes_insert_staff" ON solicitudes;

-- ============================================================================
-- 4. POLÍTICAS RLS ESTRICTAS PARA SOLICITUDES
-- ============================================================================

-- Solo el owner puede crear solicitudes en estado 'borrador'
CREATE POLICY "solicitudes_insert_own_borrador"
  ON solicitudes FOR INSERT
  WITH CHECK (
    estado = 'borrador'
    AND EXISTS (
      SELECT 1 FROM personas
      WHERE personas.id = solicitudes.persona_id
      AND personas.user_id = auth.uid()
    )
  );

-- Solo staff puede crear solicitudes en otros estados
CREATE POLICY "solicitudes_insert_staff_other_states"
  ON solicitudes FOR INSERT
  WITH CHECK (
    estado != 'borrador'
    AND is_staff(auth.uid())
  );

-- Solo el owner puede actualizar solicitudes en estado 'borrador'
CREATE POLICY "solicitudes_update_own_borrador"
  ON solicitudes FOR UPDATE
  USING (
    estado = 'borrador'
    AND EXISTS (
      SELECT 1 FROM personas
      WHERE personas.id = solicitudes.persona_id
      AND personas.user_id = auth.uid()
    )
  )
  WITH CHECK (
    estado = 'borrador'
    AND EXISTS (
      SELECT 1 FROM personas
      WHERE personas.id = solicitudes.persona_id
      AND personas.user_id = auth.uid()
    )
  );

-- Solo staff puede cambiar a 'pendiente', 'observado', 'aprobado', 'rechazado'
CREATE POLICY "solicitudes_update_staff_admin_states"
  ON solicitudes FOR UPDATE
  USING (
    is_staff(auth.uid())
    AND estado IN ('pendiente', 'observado', 'aprobado', 'rechazado', 'completado')
  )
  WITH CHECK (
    is_staff(auth.uid())
    AND estado IN ('pendiente', 'observado', 'aprobado', 'rechazado', 'completado')
  );

-- El owner puede cambiar de 'borrador' a 'pendiente' (enviar su solicitud)
CREATE POLICY "solicitudes_update_own_borrador_to_pendiente"
  ON solicitudes FOR UPDATE
  USING (
    estado = 'borrador'
    AND EXISTS (
      SELECT 1 FROM personas
      WHERE personas.id = solicitudes.persona_id
      AND personas.user_id = auth.uid()
    )
  )
  WITH CHECK (
    estado = 'pendiente'
    AND EXISTS (
      SELECT 1 FROM personas
      WHERE personas.id = solicitudes.persona_id
      AND personas.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 5. VERIFICACIÓN
-- ============================================================================

-- Verificar que 'pendiente' existe en el enum
DO $$
DECLARE
  enum_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumlabel = 'pendiente' 
    AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'estado_tramite')
  ) INTO enum_exists;
  
  IF enum_exists THEN
    RAISE NOTICE '✅ Enum estado_tramite contiene el valor "pendiente"';
  ELSE
    RAISE WARNING '❌ Enum estado_tramite NO contiene el valor "pendiente"';
  END IF;
END $$;

-- Verificar que el índice existe
DO $$
DECLARE
  index_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE indexname = 'idx_solicitudes_estado'
    AND schemaname = 'public'
  ) INTO index_exists;
  
  IF index_exists THEN
    RAISE NOTICE '✅ Índice idx_solicitudes_estado creado';
  ELSE
    RAISE WARNING '❌ Índice idx_solicitudes_estado NO existe';
  END IF;
END $$;

-- Verificar políticas RLS
DO $$
DECLARE
  policy_count integer;
BEGIN
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE schemaname = 'public'
  AND tablename = 'solicitudes'
  AND policyname LIKE 'solicitudes_%';
  
  RAISE NOTICE '✅ Políticas RLS en solicitudes: %', policy_count;
  
  IF policy_count < 5 THEN
    RAISE WARNING '⚠️  Se esperaban al menos 5 políticas RLS';
  END IF;
END $$;

-- Listar todas las políticas de solicitudes
SELECT 
  policyname as "Política",
  cmd as "Comando",
  qual as "Condición USING",
  with_check as "Condición WITH CHECK"
FROM pg_policies
WHERE schemaname = 'public'
AND tablename = 'solicitudes'
ORDER BY policyname;

-- Verificar valores del enum estado_tramite
SELECT 
  enumlabel as "Valor",
  enumsortorder as "Orden"
FROM pg_enum
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'estado_tramite')
ORDER BY enumsortorder;


