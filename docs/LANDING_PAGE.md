# Landing comercial de KingFlow Barber

- Portada de FastAPI: `/` (sirve `frontend/landing.html`).
- Acceso al panel: `/index.html`.
- Registro existente: `/signup.html`.
- Cuenta del cliente: `/client-account.html`.
- En el servidor estático de pruebas, la portada se revisa mediante `/landing.html`.

Incluye presentación del producto, demostración interactiva con pestañas y teclado, funciones verificadas en el proyecto, personalización, acceso al registro y preguntas frecuentes. Los datos del tablero ilustrativo están etiquetados como demostración.

El periodo gratuito y el estado del registro se consultan en `/api/v1/saas/registration-status`. Si el registro está cerrado, las llamadas de registro se deshabilitan y se mantiene el acceso a cuentas existentes. Si la consulta falla, no se anuncia un periodo o precio: el registro continúa validando sus condiciones en el backend. Los precios, cobros y suscripciones conservan sus flujos existentes.

Se utiliza Tailwind compilado, sin hojas de estilos propias. Compilar mediante `npm --prefix frontend run build:css`.

Validación: 131 pruebas unitarias y 3 pruebas de navegador específicas de la landing; comprobación de diseño a 320, 390, 768 y 1366 píxeles. La instancia local verificó respuesta HTTP 200 en portada, acceso, registro y condiciones, con MySQL conectado.

Referencias de estructura comercial consultadas: [SQUIRE](https://www.getsquire.com/features/scheduling) y [Fresha](https://www.fresha.com/for-business). El contenido y la implementación de KingFlow se escribieron para este proyecto; no se copiaron textos, precios ni testimonios.
