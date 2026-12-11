# BOXDENT — experiencia digital inmersiva

Sitio estático desarrollado con HTML, CSS y JavaScript. La muela visible en la portada y en el recorrido proviene del video facilitado por el cliente. El desplazamiento de la página controla el tiempo del video para mostrar la anatomía por etapas.

## Ejecutar

Desde la raíz del proyecto:

```powershell
python tools/serve.py
```

Abre `http://127.0.0.1:8000`. El servidor incluido admite solicitudes parciales (`Range`) del MP4, necesarias para avanzar y retroceder por el video con el scroll. No requiere compilación ni backend. Las fuentes usan Google Fonts y tienen alternativa de sistema.

## Estado

- Reserva: `https://app.superclini.com/agendar/clinica-boxdent`.
- WhatsApp: `https://wa.me/56999443110`. El formulario prepara un mensaje y abre WhatsApp; también hay acceso directo junto al botón flotante de reserva.
- Video: `assets/video/boxdent-anatomia-es.mp4`, proporcionado por el cliente. La muela transparente de la portada viaja hacia el panel anatómico, se funde con el primer fotograma del video y el scroll avanza sus etapas.
- Muela transparente: `assets/images/molar-cutout.png`, extraída visualmente del primer fotograma con imagegen para quitar el fondo. El video permanece oculto hasta el relevo.
- El video actualizado incluye rótulos anatómicos en español. En escritorio se muestra completo; en móvil se centra la muela y se añaden etiquetas HTML legibles.
- Las imágenes de tratamientos y atención fueron generadas para la demo; se identifican como referenciales y no representan trabajos ni pacientes de BOXDENT.
- El logo vectorial visible es una adaptación de la pequeña imagen compartida por el cliente.
- `python tools/verify_site.py` comprueba recursos, enlaces, recorrido, formulario, ausencia de errores JavaScript y diseño de escritorio y móvil en Edge.

Antes de publicar como sitio definitivo, revisar [pendientes_cliente.md](02_DOCUMENTACION/pendientes_cliente.md), especialmente fotografías y archivo original del logo.
