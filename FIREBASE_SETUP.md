# Configurar Firebase en SMARTSTUDY

## 1. Crear proyecto

1. Entra a [Firebase Console](https://console.firebase.google.com)
2. **Agregar proyecto** → ponle nombre (ej: `smartstudy-app`)
3. Sigue los pasos (Analytics opcional)

## 2. Registrar la app web

1. En el proyecto → **Agregar app** → icono **Web** `</>`
2. Nombre: `SMARTSTUDY`
3. Copia el objeto `firebaseConfig`
4. Pégalo en `firebase-config.js` (reemplaza los valores `TU_...`)

## 3. Activar Authentication

1. Menú **Authentication** → **Comenzar**
2. Pestaña **Sign-in method**
3. Activa **Correo electrónico/Contraseña** → Guardar

## 4. Activar Firestore

1. Menú **Firestore Database** → **Crear base de datos**
2. Modo **Producción** (luego publicas las reglas)
3. Elige ubicación cercana (ej: `southamerica-east1`)

## 5. Reglas de seguridad

1. Firestore → **Reglas**
2. Copia el contenido de `firestore.rules` de este proyecto
3. **Publicar**

## 6. Probar la app

1. Abre `index.html` en el navegador (o usa Live Server)
2. **Crear cuenta** con correo y contraseña (mín. 6 caracteres)
3. Inicia sesión: tus notas, tareas y exámenes se guardan en la nube por usuario

## Estructura en Firestore

```
users/{uid}                    → perfil y registro (email, carrera, semestre)
users/{uid}/tasks/{taskId}     → cada tarea en su propio documento
users/{uid}/appdata/main       → notas y datos académicos (sin tareas)
```

## Sin Firebase configurado

Si no editas `firebase-config.js`, la app sigue funcionando en modo local con `localStorage` (solo notas).
