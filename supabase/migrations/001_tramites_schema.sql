-- Schema SQL completo para Supabase - Portal de Trámites OSPRERA
-- Ejecutar en Supabase SQL Editor

-- ============================================================================
-- ENUMS
-- ============================================================================

-- Enum para estados de trámite
CREATE TYPE estado_tramite AS ENUM (
  'borrador',
  'pendiente',
  'observado',
  'aprobado',
  'rechazado',
  'completado'
);

-- Enum para categorías de trámite
CREATE TYPE categoria_tramite AS ENUM (
  'DIABETES',
  'DISCAPACIDAD',
  'SALUD SEXUAL',
  'PRÓTESIS',
  'CRÓNICAS',
  'TRATAMIENTOS ESPECIALES'
);

-- Enum para tipos de documento
CREATE TYPE tipo_doc AS ENUM (
  'anexo_ii',
  'dni',
  'estudios',
  'certificado_discapacidad',
  'prescripcion',
  'presupuesto',
  'justificacion',
  'otro'
);

-- Enum para tipos de tarea
CREATE TYPE tipo_tarea AS ENUM (
  'revision',
  'validacion',
  'aprobacion',
  'observacion',
  'seguimiento'
);

-- ============================================================================
-- FUNCIONES AUXILIARES
-- ============================================================================

-- Función para verificar si un usuario es staff
-- Lee roles desde raw_app_meta_data.roles
CREATE OR REPLACE FUNCTION is_staff(uid uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  roles jsonb;
BEGIN
  SELECT raw_app_meta_data->'roles' INTO roles
  FROM auth.users
  WHERE id = uid;

  IF roles IS NULL THEN
    RETURN false;
  END IF;

  -- Verificar si tiene rol 'staff' o 'admin'
  RETURN (roles::text LIKE '%"staff"%' OR roles::text LIKE '%"admin"%');
END;
$$;

-- Función para generar número de expediente
CREATE OR REPLACE FUNCTION generar_numero_expediente()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  año TEXT;
  secuencia TEXT;
BEGIN
  año := EXTRACT(YEAR FROM NOW())::TEXT;
  secuencia := LPAD(
    COALESCE(
      (SELECT MAX(CAST(SUBSTRING(numero_expediente FROM 6) AS INTEGER))
       FROM solicitudes
       WHERE numero_expediente LIKE año || '-%'), 0
    ) + 1::TEXT,
    6,
    '0'
  );
  RETURN año || '-' || secuencia;
END;
$$;

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- TABLAS
-- ============================================================================

-- Tabla de personas
CREATE TABLE IF NOT EXISTS personas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dni TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  apellido TEXT,
  telefono TEXT,
  email TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT personas_dni_check CHECK (char_length(dni) >= 7 AND char_length(dni) <= 8)
);

-- Tabla de solicitudes (trámites)
CREATE TABLE IF NOT EXISTS solicitudes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_expediente TEXT UNIQUE,
  persona_id UUID REFERENCES personas(id) ON DELETE CASCADE NOT NULL,
  categoria categoria_tramite NOT NULL,
  estado estado_tramite DEFAULT 'borrador' NOT NULL,
  prioridad TEXT DEFAULT 'normal' CHECK (prioridad IN ('baja', 'normal', 'alta', 'urgente')),
  datos_adicionales JSONB DEFAULT '{}',
  observaciones TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  enviado_at TIMESTAMPTZ,
  aprobado_at TIMESTAMPTZ,
  rechazado_at TIMESTAMPTZ,
  completado_at TIMESTAMPTZ
);

-- Tabla de documentos
CREATE TABLE IF NOT EXISTS documentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitud_id UUID REFERENCES solicitudes(id) ON DELETE CASCADE NOT NULL,
  codigo_documento tipo_doc NOT NULL,
  nombre_archivo TEXT NOT NULL,
  ruta_storage TEXT NOT NULL,
  tipo_mime TEXT,
  tamanio_bytes BIGINT CHECK (tamanio_bytes >= 0),
  estado estado_tramite DEFAULT 'pendiente',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT documentos_ruta_storage_unique UNIQUE (ruta_storage)
);

-- Tabla de eventos (historial)
CREATE TABLE IF NOT EXISTS eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitud_id UUID REFERENCES solicitudes(id) ON DELETE CASCADE NOT NULL,
  tipo TEXT NOT NULL,
  descripcion TEXT,
  usuario_id UUID REFERENCES auth.users(id),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Tabla de tareas (backoffice)
CREATE TABLE IF NOT EXISTS tareas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitud_id UUID REFERENCES solicitudes(id) ON DELETE CASCADE NOT NULL,
  tipo tipo_tarea NOT NULL,
  estado estado_tramite DEFAULT 'pendiente' NOT NULL,
  asignado_a UUID REFERENCES auth.users(id),
  descripcion TEXT,
  fecha_limite TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  completado_at TIMESTAMPTZ
);

-- ============================================================================
-- ÍNDICES
-- ============================================================================

-- Índices para personas
CREATE INDEX IF NOT EXISTS idx_personas_user_id ON personas(user_id);
CREATE INDEX IF NOT EXISTS idx_personas_dni ON personas(dni);
CREATE INDEX IF NOT EXISTS idx_personas_created_at ON personas(created_at DESC);

-- Índices para solicitudes
CREATE INDEX IF NOT EXISTS idx_solicitudes_persona_id ON solicitudes(persona_id);
CREATE INDEX IF NOT EXISTS idx_solicitudes_estado ON solicitudes(estado);
CREATE INDEX IF NOT EXISTS idx_solicitudes_categoria ON solicitudes(categoria);
CREATE INDEX IF NOT EXISTS idx_solicitudes_numero_expediente ON solicitudes(numero_expediente);
CREATE INDEX IF NOT EXISTS idx_solicitudes_created_at ON solicitudes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_solicitudes_estado_created_at ON solicitudes(estado, created_at DESC);

-- Índices para documentos
CREATE INDEX IF NOT EXISTS idx_documentos_solicitud_id ON documentos(solicitud_id);
CREATE INDEX IF NOT EXISTS idx_documentos_codigo ON documentos(codigo_documento);
CREATE INDEX IF NOT EXISTS idx_documentos_estado ON documentos(estado);
CREATE INDEX IF NOT EXISTS idx_documentos_created_at ON documentos(created_at DESC);

-- Índices para eventos
CREATE INDEX IF NOT EXISTS idx_eventos_solicitud_id ON eventos(solicitud_id);
CREATE INDEX IF NOT EXISTS idx_eventos_usuario_id ON eventos(usuario_id);
CREATE INDEX IF NOT EXISTS idx_eventos_tipo ON eventos(tipo);
CREATE INDEX IF NOT EXISTS idx_eventos_created_at ON eventos(created_at DESC);

-- Índices para tareas
CREATE INDEX IF NOT EXISTS idx_tareas_solicitud_id ON tareas(solicitud_id);
CREATE INDEX IF NOT EXISTS idx_tareas_estado ON tareas(estado);
CREATE INDEX IF NOT EXISTS idx_tareas_tipo ON tareas(tipo);
CREATE INDEX IF NOT EXISTS idx_tareas_asignado_a ON tareas(asignado_a);
CREATE INDEX IF NOT EXISTS idx_tareas_created_at ON tareas(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tareas_estado_created_at ON tareas(estado, created_at DESC);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Triggers para actualizar updated_at automáticamente
CREATE TRIGGER update_personas_updated_at
  BEFORE UPDATE ON personas
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_solicitudes_updated_at
  BEFORE UPDATE ON solicitudes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documentos_updated_at
  BEFORE UPDATE ON documentos
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tareas_updated_at
  BEFORE UPDATE ON tareas
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Habilitar RLS en todas las tablas
ALTER TABLE personas ENABLE ROW LEVEL SECURITY;
ALTER TABLE solicitudes ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE tareas ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- POLÍTICAS RLS PARA PERSONAS
-- ============================================================================

-- Los usuarios pueden ver sus propios datos
CREATE POLICY "personas_select_own"
  ON personas FOR SELECT
  USING (auth.uid() = user_id);

-- Los usuarios pueden insertar sus propios datos
CREATE POLICY "personas_insert_own"
  ON personas FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Los usuarios pueden actualizar sus propios datos
CREATE POLICY "personas_update_own"
  ON personas FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Staff puede ver todas las personas
CREATE POLICY "personas_select_staff"
  ON personas FOR SELECT
  USING (is_staff(auth.uid()));

-- Staff puede actualizar todas las personas
CREATE POLICY "personas_update_staff"
  ON personas FOR UPDATE
  USING (is_staff(auth.uid()))
  WITH CHECK (is_staff(auth.uid()));

-- ============================================================================
-- POLÍTICAS RLS PARA SOLICITUDES
-- ============================================================================

-- Los usuarios pueden ver sus propias solicitudes
CREATE POLICY "solicitudes_select_own"
  ON solicitudes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM personas
      WHERE personas.id = solicitudes.persona_id
      AND personas.user_id = auth.uid()
    )
  );

-- Los usuarios pueden crear solicitudes para sus propias personas
CREATE POLICY "solicitudes_insert_own"
  ON solicitudes FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM personas
      WHERE personas.id = solicitudes.persona_id
      AND personas.user_id = auth.uid()
    )
  );

-- Los usuarios pueden actualizar sus solicitudes en borrador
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

-- Staff puede ver todas las solicitudes
CREATE POLICY "solicitudes_select_staff"
  ON solicitudes FOR SELECT
  USING (is_staff(auth.uid()));

-- Staff puede actualizar todas las solicitudes
CREATE POLICY "solicitudes_update_staff"
  ON solicitudes FOR UPDATE
  USING (is_staff(auth.uid()))
  WITH CHECK (is_staff(auth.uid()));

-- Staff puede insertar solicitudes (para migraciones o correcciones)
CREATE POLICY "solicitudes_insert_staff"
  ON solicitudes FOR INSERT
  WITH CHECK (is_staff(auth.uid()));

-- ============================================================================
-- POLÍTICAS RLS PARA DOCUMENTOS
-- ============================================================================

-- Los usuarios pueden ver documentos de sus solicitudes
CREATE POLICY "documentos_select_own"
  ON documentos FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM solicitudes
      JOIN personas ON personas.id = solicitudes.persona_id
      WHERE solicitudes.id = documentos.solicitud_id
      AND personas.user_id = auth.uid()
    )
  );

-- Los usuarios pueden insertar documentos en sus solicitudes en borrador
CREATE POLICY "documentos_insert_own"
  ON documentos FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM solicitudes
      JOIN personas ON personas.id = solicitudes.persona_id
      WHERE solicitudes.id = documentos.solicitud_id
      AND personas.user_id = auth.uid()
      AND solicitudes.estado = 'borrador'
    )
  );

-- Los usuarios pueden eliminar documentos de sus solicitudes en borrador
CREATE POLICY "documentos_delete_own"
  ON documentos FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM solicitudes
      JOIN personas ON personas.id = solicitudes.persona_id
      WHERE solicitudes.id = documentos.solicitud_id
      AND personas.user_id = auth.uid()
      AND solicitudes.estado = 'borrador'
    )
  );

-- Staff puede ver todos los documentos
CREATE POLICY "documentos_select_staff"
  ON documentos FOR SELECT
  USING (is_staff(auth.uid()));

-- Staff puede insertar y actualizar documentos
CREATE POLICY "documentos_insert_update_staff"
  ON documentos FOR ALL
  USING (is_staff(auth.uid()))
  WITH CHECK (is_staff(auth.uid()));

-- Staff puede eliminar documentos
CREATE POLICY "documentos_delete_staff"
  ON documentos FOR DELETE
  USING (is_staff(auth.uid()));

-- ============================================================================
-- POLÍTICAS RLS PARA EVENTOS
-- ============================================================================

-- Los usuarios pueden ver eventos de sus solicitudes
CREATE POLICY "eventos_select_own"
  ON eventos FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM solicitudes
      JOIN personas ON personas.id = solicitudes.persona_id
      WHERE solicitudes.id = eventos.solicitud_id
      AND personas.user_id = auth.uid()
    )
  );

-- Los usuarios pueden insertar eventos en sus solicitudes (para tracking)
CREATE POLICY "eventos_insert_own"
  ON eventos FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM solicitudes
      JOIN personas ON personas.id = solicitudes.persona_id
      WHERE solicitudes.id = eventos.solicitud_id
      AND personas.user_id = auth.uid()
    )
    AND usuario_id = auth.uid()
  );

-- Staff puede ver todos los eventos
CREATE POLICY "eventos_select_staff"
  ON eventos FOR SELECT
  USING (is_staff(auth.uid()));

-- Staff puede insertar eventos
CREATE POLICY "eventos_insert_staff"
  ON eventos FOR INSERT
  WITH CHECK (is_staff(auth.uid()));

-- ============================================================================
-- POLÍTICAS RLS PARA TAREAS
-- ============================================================================

-- Los usuarios pueden ver tareas de sus solicitudes
CREATE POLICY "tareas_select_own"
  ON tareas FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM solicitudes
      JOIN personas ON personas.id = solicitudes.persona_id
      WHERE solicitudes.id = tareas.solicitud_id
      AND personas.user_id = auth.uid()
    )
  );

-- Staff puede ver todas las tareas
CREATE POLICY "tareas_select_staff"
  ON tareas FOR SELECT
  USING (is_staff(auth.uid()));

-- Staff puede insertar y actualizar tareas
CREATE POLICY "tareas_insert_update_staff"
  ON tareas FOR ALL
  USING (is_staff(auth.uid()))
  WITH CHECK (is_staff(auth.uid()));

-- Staff puede eliminar tareas
CREATE POLICY "tareas_delete_staff"
  ON tareas FOR DELETE
  USING (is_staff(auth.uid()));

-- ============================================================================
-- COMENTARIOS PARA DOCUMENTACIÓN
-- ============================================================================

COMMENT ON TABLE personas IS 'Datos de personas/afiliados vinculados a usuarios';
COMMENT ON TABLE solicitudes IS 'Solicitudes de trámites creadas por usuarios';
COMMENT ON TABLE documentos IS 'Documentos adjuntos a solicitudes';
COMMENT ON TABLE eventos IS 'Historial de eventos/acciones sobre solicitudes';
COMMENT ON TABLE tareas IS 'Tareas asignadas a staff para gestión de solicitudes';

COMMENT ON FUNCTION is_staff(uuid) IS 'Verifica si un usuario tiene rol staff o admin en app_metadata.roles';
COMMENT ON FUNCTION generar_numero_expediente() IS 'Genera un número de expediente único con formato AÑO-SECUENCIA';
