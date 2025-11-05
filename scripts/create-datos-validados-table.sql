-- Crear tabla DatosValidados si no existe
CREATE TABLE IF NOT EXISTS public."DatosValidados" (
    id SERIAL PRIMARY KEY,
    dni VARCHAR(20) NOT NULL UNIQUE,
    telefono_validado VARCHAR(50),
    email_validado VARCHAR(255),
    metodo_verificacion VARCHAR(50) DEFAULT 'manual',
    fecha_validacion TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear índices para mejorar performance
CREATE INDEX IF NOT EXISTS idx_datos_validados_dni ON public."DatosValidados"(dni);
CREATE INDEX IF NOT EXISTS idx_datos_validados_fecha ON public."DatosValidados"(fecha_validacion);

-- Habilitar RLS (Row Level Security)
ALTER TABLE public."DatosValidados" ENABLE ROW LEVEL SECURITY;

-- Crear política para permitir acceso completo al service role
CREATE POLICY IF NOT EXISTS "Service role can manage DatosValidados" ON public."DatosValidados"
    FOR ALL USING (auth.role() = 'service_role');

-- Crear política para que los usuarios puedan ver solo sus propios datos
CREATE POLICY IF NOT EXISTS "Users can view own validated data" ON public."DatosValidados"
    FOR SELECT USING (true); -- Por ahora permitimos lectura general, se puede restringir después

-- Crear política para insertar/actualizar
CREATE POLICY IF NOT EXISTS "Users can insert/update validated data" ON public."DatosValidados"
    FOR ALL USING (true); -- Por ahora permitimos escritura general, se puede restringir después

-- Comentarios para documentación
COMMENT ON TABLE public."DatosValidados" IS 'Tabla para almacenar datos de contacto validados por los usuarios';
COMMENT ON COLUMN public."DatosValidados".dni IS 'DNI del afiliado (clave única)';
COMMENT ON COLUMN public."DatosValidados".telefono_validado IS 'Teléfono validado por el usuario';
COMMENT ON COLUMN public."DatosValidados".email_validado IS 'Email validado por el usuario';
COMMENT ON COLUMN public."DatosValidados".metodo_verificacion IS 'Método usado para la verificación (manual, sms, email)';
