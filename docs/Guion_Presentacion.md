# Guion de presentación de SoftLove ante una universidad

Duración sugerida: 20 minutos. Público: autoridades, docentes y Bienestar Estudiantil.

## Antes de la presentación (30 minutos antes)

1. Encender la base de datos, el backend y el frontend (ver README, sección "Instalación").
2. Encender el túnel HTTPS (`cloudflared tunnel --url http://localhost:5173`) y poner la URL en
   `PUBLIC_BASE_URL` del `.env`. Reiniciar el backend.
3. Cargar los datos de demostración: `python -m app.seed --reset` (desde `backend/`).
4. Entrar al panel: `{URL del túnel}/admin` con el usuario del `.env`.
5. Abrir el evento "Día de la Amistad" y pulsar **Generar enlace de Live**. Abrir ese enlace en el
   computador conectado al proyector y poner el navegador en pantalla completa (F11).
6. En el panel, poner la pantalla en **Bienvenida** y el modo demo **desactivado**.
7. Probar con un teléfono propio que el QR abre la página y que SoftBot habla.
8. Revisar `{URL del túnel}/api/v1/voice/status`: debe decir `"available": true`.

## Guion

### 1. Qué es (2 min) — pantalla: landing en la laptop
- "SoftLove es una actividad de integración: los estudiantes conversan con SoftBot y descubren
  qué tienen en común como grupo."
- Remarcar: es una actividad de **integración**. No busca ni empareja a nadie y no hay rankings.
  Los modos Crush y Pareja del Dúo en pantalla son un juego opcional para dos personas que deciden
  jugar juntas; el organizador los activa por evento.

### 2. Privacidad primero (3 min) — landing, sección "Privacidad"
- Sin nombre, correo, teléfono ni curso. Cada teléfono recibe un identificador anónimo.
- El micrófono se usa solo mientras el estudiante toca el botón. El audio no se guarda y el
  texto se descarta apenas SoftBot entiende la respuesta.
- La pantalla gigante solo muestra porcentajes del grupo y solo cuando hay al menos 8 respuestas.
- La universidad puede borrar todo con un botón; además, se borra solo a los 30 días.

### 3. Demo en vivo con voluntarios (6 min) — pantalla: Live en "Bienvenida"
1. Pedir a 2 o 3 voluntarios que escaneen el QR.
2. Mostrar la pantalla de consentimiento: es voluntaria y explica qué se guarda.
3. SoftBot saluda y hace las preguntas. Mostrar las dos formas de responder: hablando o tocando.
4. En el panel, cambiar a **Participación**: el contador sube y aparecen avisos anónimos.
5. Cuando un voluntario termina, mostrar su perfil ("Solo tú ves este resultado").

### 4. Modo Dúo (3 min) — teléfonos de dos voluntarios
1. Voluntario A: "Compararme con un amigo" → "Generar mi código".
2. Voluntario B escribe el código. Ambos aceptan.
3. Ambos ven su porcentaje de afinidad de amistad, lo que tienen en común y una actividad para hacer juntos.
4. Remarcar: solo existe si los dos lo eligen en persona, y nunca sale en la pantalla gigante.

### 5. Afinidades del grupo (3 min) — panel + Live
1. Explicar el umbral: con pocos participantes, Live dice "Esperando más participantes".
2. Activar el **modo demo**: aparecen 40 participantes simulados con la insignia
   "DATOS DE DEMOSTRACIÓN". Explicar que nunca se mezclan con respuestas reales.
3. Activar una pregunta (por ejemplo, "La música del grupo") y luego pasar a **Resumen**.
4. Pausar el evento desde el panel: la pantalla muestra "Evento en pausa".

### 6. Control de la universidad y cierre (3 min) — panel
- Mostrar configuración: intentos, tiempo de espera, umbral (nunca menor a 5), Modo Dúo, voz y
  modos Crush y Pareja (apagados por defecto).
- Mostrar "Eliminar datos del evento" (pide escribir el código para confirmar).
- **Finalizar** el evento: Live muestra "¡Gracias por participar!".
- Preguntas.

## Después
- Desactivar el modo demo o borrar los datos del evento de prueba.
- Cerrar el túnel.

## Si algo falla
| Problema | Qué hacer |
|---|---|
| El QR no abre en el teléfono | Revisar que el túnel siga activo y que `PUBLIC_BASE_URL` sea su URL |
| SoftBot no habla en iPhone | Revisar `/api/v1/voice/status`; subir el volumen; entrar tocando "Comenzar" |
| El micrófono no funciona | Responder tocando las opciones: la actividad funciona igual |
| Live dice "Reconectando" | Esperar: se reconecta solo. Si no, recargar la página de Live |
| Live dice "Enlace no válido" | Generar un enlace nuevo desde el panel |
