# Notificaciones por Email

El sistema de notificaciones por email es **opcional**. Si no se configura `RESEND_API_KEY`, las notificaciones se registrarán en consola en lugar de enviarse por email.

## Configuración

### 1. Instalar Resend (opcional)

```bash
pnpm add resend
```

### 2. Variables de Entorno

Agregar al archivo `.env.local`:

```env
# Opcional: Email transaccional con Resend
RESEND_API_KEY=re_xxxxxxxxxxxxx
RESEND_FROM_EMAIL=noreply@osprera.org.ar
```

**Nota:** Si no se configuran estas variables, las notificaciones se registrarán en consola con `console.info()`.

### 3. Configurar Dominio en Resend

1. Crear cuenta en [Resend](https://resend.com)
2. Verificar dominio `osprera.org.ar`
3. Obtener API Key desde el dashboard
4. Configurar DNS records según instrucciones de Resend

## Tipos de Notificaciones

El sistema envía notificaciones automáticamente en las siguientes transiciones:

- **Recibido**: Cuando el usuario envía su solicitud (de borrador → pendiente)
- **Observado**: Cuando el staff observa una solicitud con motivo y documentos faltantes
- **Aprobado**: Cuando el staff aprueba una solicitud
- **Rechazado**: Cuando el staff rechaza una solicitud con motivo

## Plantillas de Email

Las plantillas incluyen:

- Asunto personalizado según el tipo de notificación
- Información del expediente y categoría
- Mensaje personalizado según el estado
- Observaciones o motivos (si aplica)
- Información de contacto de OSPRERA
- Diseño HTML responsive con colores institucionales

## Sin Resend

Si `RESEND_API_KEY` no está configurado, el sistema:

1. Registrará el payload completo en consola con `console.info()`
2. No interrumpirá el flujo principal (no lanzará errores)
3. Permitirá desarrollo y testing sin necesidad de configuración de email

Ejemplo de salida en consola:

```
[NOTIFY] Email no enviado (RESEND_API_KEY no configurado)
[NOTIFY] Payload: {
  "to": "usuario@ejemplo.com",
  "nombre": "Juan Pérez",
  "numero_expediente": "DIAB-2025-000001",
  "categoria": "DIABETES",
  "titulo_categoria": "Diabetes",
  "estado": "aprobado",
  "mensaje": "¡Excelente noticia! Su trámite de Diabetes ha sido aprobado."
}
```

## Pruebas

Para probar sin enviar emails reales:

1. No configurar `RESEND_API_KEY`
2. Revisar logs en consola del servidor
3. Verificar que el payload sea correcto

Para probar con emails reales:

1. Configurar `RESEND_API_KEY` y `RESEND_FROM_EMAIL`
2. Usar un email de prueba en desarrollo
3. Verificar recepción en inbox

## Integración

Las notificaciones se invocan automáticamente desde `solicitudes-service.ts` en cada transición de estado:

- `enviarSolicitud()` → `notifyPersona(id, "recibido")`
- `observarSolicitud()` → `notifyPersona(id, "observado")`
- `aprobarSolicitud()` → `notifyPersona(id, "aprobado")`
- `rechazarSolicitud()` → `notifyPersona(id, "rechazado")`

No es necesario invocar manualmente las notificaciones.


