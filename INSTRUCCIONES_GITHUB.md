# Instrucciones para subir el proyecto a GitHub

## Paso 1: Instalar Git (si no está instalado)
Descarga Git desde: https://git-scm.com/download/win

## Paso 2: Configurar Git (solo la primera vez)
Abre PowerShell o Git Bash y ejecuta:
```bash
git config --global user.name "Tu Nombre"
git config --global user.email "tu.email@ejemplo.com"
```

## Paso 3: Inicializar el repositorio local
Abre PowerShell o Git Bash en la carpeta del proyecto y ejecuta:
```bash
git init
git add .
git commit -m "Initial commit: Portal de tramites"
```

## Paso 4: Crear el repositorio en GitHub
1. Ve a https://github.com y haz clic en el botón "+" (arriba a la derecha)
2. Selecciona "New repository"
3. Nombre del repositorio: **Portal de tramites**
4. Descripción: "Sistema de gestión de trámites para afiliados de OSPRERA"
5. Elige si será público o privado
6. **IMPORTANTE**: NO marques las opciones de inicializar con README, .gitignore o licencia
7. Haz clic en "Create repository"

## Paso 5: Conectar y subir el código
Después de crear el repositorio, GitHub te mostrará comandos. Ejecuta estos (reemplaza TU-USUARIO con tu usuario):
```bash
git branch -M main
git remote add origin https://github.com/TU-USUARIO/Portal-de-tramites.git
git push -u origin main
```

Si GitHub te muestra una URL diferente (con tu usuario), úsala en lugar de la del ejemplo.

## Verificar
Ve a tu repositorio en GitHub y verifica que todos los archivos estén presentes.

## Notas importantes
- Asegúrate de que el archivo `.gitignore` esté presente (ya está en el proyecto)
- Los archivos `.env*` no se subirán automáticamente (por seguridad)
- `node_modules` tampoco se subirá (está en `.gitignore`)


