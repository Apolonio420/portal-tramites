# Guía de Pruebas del Backend - Portal de Trámites

Esta guía explica cómo probar todos los flujos del backend del Portal de Trámites.

## Opción 1: Usar el Script de Smoke Test (Recomendado)

El script `smoke.ts` prueba directamente contra la base de datos y no requiere autenticación HTTP:

```bash
npm run smoke
```

Este script prueba:
- ✅ Conexión a Supabase
- ✅ Creación de solicitudes
- ✅ Subida de documentos
- ✅ Cambios de estado
- ✅ Limpieza de datos de prueba

## Opción 2: Probar desde el Navegador (Consola del Desarrollador)

Si prefieres probar los endpoints HTTP directamente, puedes usar la consola del navegador:

### 1. Abre la aplicación en el navegador

```
http://localhost:3001
```

### 2. Autentícate con tu DNI

Inicia sesión usando el formulario de autenticación.

### 3. Abre la Consola del Desarrollador (F12)

### 4. Prueba los endpoints

Copia y pega estos comandos en la consola:

#### Crear una Solicitud

```javascript
const crearSolicitud = async () => {
  const response = await fetch('/api/solicitudes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      categoria: 'DIABETES',
      personaInput: {
        dni: '12345678',
        nombre: 'Juan',
        apellido: 'Pérez',
        telefono: '1122334455',
        email: 'juan.perez@test.com'
      },
      datos_adicionales: {
        provincia: 'Buenos Aires',
        delegacion: 'La Plata'
      }
    })
  });
  const data = await response.json();
  console.log('✅ Solicitud creada:', data);
  return data;
};

const solicitud = await crearSolicitud();
```

#### Obtener una Solicitud

```javascript
const obtenerSolicitud = async (id) => {
  const response = await fetch(`/api/solicitudes/${id}`);
  const data = await response.json();
  console.log('✅ Solicitud obtenida:', data);
  return data;
};

await obtenerSolicitud(solicitud.id);
```

#### Subir un Documento

```javascript
const subirDocumento = async (solicitudId, tipo, archivo) => {
  const formData = new FormData();
  formData.append('file', archivo);
  formData.append('tipo', tipo);
  
  const response = await fetch(`/api/solicitudes/${solicitudId}/documentos`, {
    method: 'POST',
    body: formData
  });
  const data = await response.json();
  console.log('✅ Documento subido:', data);
  return data;
};

// Crear un archivo de prueba
const archivo = new File(['test content'], 'test.pdf', { type: 'application/pdf' });
await subirDocumento(solicitud.id, 'dni', archivo);
```

#### Enviar una Solicitud

```javascript
const enviarSolicitud = async (id) => {
  const response = await fetch(`/api/solicitudes/${id}/accion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tipo: 'enviar' })
  });
  const data = await response.json();
  console.log('✅ Solicitud enviada:', data);
  return data;
};

await enviarSolicitud(solicitud.id);
```

#### Observar una Solicitud

```javascript
const observarSolicitud = async (id, motivo, faltantes = []) => {
  const response = await fetch(`/api/solicitudes/${id}/accion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tipo: 'observar',
      motivo: motivo,
      faltantes: faltantes
    })
  });
  const data = await response.json();
  console.log('✅ Solicitud observada:', data);
  return data;
};

await observarSolicitud(solicitud.id, 'Falta información adicional', ['resumen_hc']);
```

#### Aprobar una Solicitud

```javascript
const aprobarSolicitud = async (id) => {
  const response = await fetch(`/api/solicitudes/${id}/accion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tipo: 'aprobar' })
  });
  const data = await response.json();
  console.log('✅ Solicitud aprobada:', data);
  return data;
};

await aprobarSolicitud(solicitud.id);
```

#### Rechazar una Solicitud

```javascript
const rechazarSolicitud = async (id, motivo) => {
  const response = await fetch(`/api/solicitudes/${id}/accion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tipo: 'rechazar',
      motivo: motivo
    })
  });
  const data = await response.json();
  console.log('✅ Solicitud rechazada:', data);
  return data;
};

await rechazarSolicitud(solicitud.id, 'Documentación incompleta');
```

#### Obtener Mis Trámites

```javascript
const obtenerMisTramites = async () => {
  const response = await fetch('/api/mis-tramites');
  const data = await response.json();
  console.log('✅ Mis trámites:', data);
  return data;
};

await obtenerMisTramites();
```

## Opción 3: Script de Prueba desde Terminal

Si prefieres usar un script desde la terminal:

```bash
npm run test:backend
```

**Nota:** Este script requiere que tengas una sesión activa en el navegador.

## Flujo Completo de Prueba

Para probar todo el flujo completo, ejecuta estos comandos en orden en la consola del navegador:

```javascript
// 1. Crear solicitud
const solicitud = await crearSolicitud();

// 2. Subir documentos obligatorios
await subirDocumento(solicitud.id, 'dni', new File(['DNI'], 'dni.pdf', { type: 'application/pdf' }));
await subirDocumento(solicitud.id, 'pedido_medico', new File(['Pedido'], 'pedido.pdf', { type: 'application/pdf' }));
await subirDocumento(solicitud.id, 'anexo_ii', new File(['Anexo'], 'anexo.pdf', { type: 'application/pdf' }));

// 3. Enviar solicitud
await enviarSolicitud(solicitud.id);

// 4. Verificar estado
const solicitudActualizada = await obtenerSolicitud(solicitud.id);
console.log('Estado actual:', solicitudActualizada.estado);

// 5. Ver mis trámites
await obtenerMisTramites();
```

## Endpoints Disponibles

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/solicitudes` | Crear una nueva solicitud |
| GET | `/api/solicitudes/[id]` | Obtener una solicitud por ID |
| POST | `/api/solicitudes/[id]/documentos` | Subir un documento |
| POST | `/api/solicitudes/[id]/accion` | Realizar una acción (enviar, observar, aprobar, rechazar) |
| GET | `/api/mis-tramites` | Obtener todas las solicitudes del usuario actual |

## Estados de Solicitud

- `borrador`: Solicitud creada pero no enviada
- `pendiente`: Solicitud enviada, esperando revisión
- `observada`: Solicitud observada por staff
- `aprobada`: Solicitud aprobada
- `rechazada`: Solicitud rechazada

## Categorías Disponibles

- `DIABETES`
- `DISCAPACIDAD`
- `SALUD_SEXUAL`
- `PROTESIS`
- `CRONICOS`
- `TRATAMIENTOS_ESPECIALES`

## Solución de Problemas

### Error 401: No autenticado

Asegúrate de estar autenticado en el navegador antes de probar los endpoints.

### Error 400: Datos inválidos

Verifica que los datos enviados cumplan con los requisitos:
- `categoria` debe ser una categoría válida
- `personaInput.dni` y `personaInput.nombre` son requeridos
- Los archivos deben tener un tamaño > 0

### Error 404: No encontrado

Verifica que el ID de la solicitud sea correcto y que exista en la base de datos.

### Error 500: Error interno

Revisa los logs del servidor para más detalles. Puede ser un problema de configuración de la base de datos o variables de entorno.




