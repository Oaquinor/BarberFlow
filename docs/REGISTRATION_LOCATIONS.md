# Ubicación del negocio en el registro

El alta usa selectores vinculados de país, provincia/estado y ciudad/municipio. Los catálogos se consultan mediante endpoints de KingFlow que leen el servicio público [PlaceDB](https://placedb.org/), basado en el conjunto CC0 [mindstellar/location-data](https://github.com/mindstellar/location-data).

No se importan catálogos a MySQL. Hay una caché en memoria limitada a 32 respuestas y una hora. Solo se conservan los datos de ubicación seleccionados para la barbería, como parte de su dirección.

Endpoints públicos:

- `GET /api/v1/locations/countries`
- `GET /api/v1/locations/{country_code}/regions`
- `GET /api/v1/locations/{country_code}/regions/{region_id}/cities`

El formulario envía los identificadores de país, provincia y ciudad. El backend comprueba que pertenezcan a la misma selección y calcula la zona IANA desde las coordenadas de la ciudad mediante `tzfpy`, validándola con `ZoneInfo`. La hora del navegador no se usa como sustituto de la hora del negocio.

La zona horaria y el código postal ya no se solicitan durante el alta. El código postal es opcional en el contrato existente y se guarda vacío cuando se omite. No se fabrica un código postal a partir del nombre de una ciudad, ya que una localidad puede contener varios y el catálogo de ubicaciones no garantiza ese dato. Los clientes antiguos de la API que ya envían zona horaria y código postal siguen siendo compatibles.

La interfaz reinicia las selecciones dependientes y descarta respuestas tardías al cambiar de país/provincia. Si falla el catálogo, muestra un estado de error y un botón de reintento. No se solicita geolocalización del usuario.

Validaciones: 131 pruebas unitarias del frontend, 2 pruebas de navegador del registro y 3 pruebas del servicio y esquema del backend. Una consulta real verificó República Dominicana / Distrito Nacional / Santo Domingo y resolvió `America/Santo_Domingo`.
