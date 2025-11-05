# Archivos de Datos

Esta carpeta contiene los archivos CSV que se importan a la base de datos.

## Estructura requerida:

### farmacias.csv
\`\`\`
Region,Zona,Cod,Nombre,Domicilio,Latitud,Longitud
Buenos Aires,CABA,001,Farmacia Central,Av. Corrientes 1234,-34.6037,-58.3816
\`\`\`

### especialidades.csv
\`\`\`
ESPECIALIDAD,ID
Cardiología,001
Dermatología,002
\`\`\`

## Cómo importar:

1. Coloca tus archivos CSV en esta carpeta
2. Ejecuta: `npm run import:data`
3. Los datos se importarán automáticamente a la base de datos

## Notas:
- Los archivos deben estar en formato CSV (separados por comas)
- Los headers deben coincidir exactamente con los mostrados arriba
- Si hay caracteres especiales, asegúrate de que el archivo esté en UTF-8
\`\`\`

Finalmente, vamos a agregar el comando tsx al package.json:
