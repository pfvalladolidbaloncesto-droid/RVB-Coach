# Copia de código Google Apps Script — RVB / WPA

Fuente: script.docx, recibido el 30/11/2026. Copia de referencia, no despliegue.

## Proyectos

- [01_FinalizarLesion](01_FinalizarLesion/README.md): 5 archivo(s) GS.
- [02_Visor](02_Visor/README.md): 10 archivo(s) GS.
- [03_Upload_GDrive](03_Upload_GDrive/README.md): 1 archivo(s) GS.
- [04_RPE_Partido](04_RPE_Partido/README.md): 1 archivo(s) GS.
- [05_Consultar_Entrenamiento_Fuerza](05_Consultar_Entrenamiento_Fuerza/README.md): 1 archivo(s) GS.
- [06_Upload_GDrive_WPA](06_Upload_GDrive_WPA/README.md): 1 archivo(s) GS.
- [07_Consultar_Test_WPA](07_Consultar_Test_WPA/README.md): 1 archivo(s) GS.
- [08_WPA](08_WPA/README.md): 1 archivo(s) GS.

## Criterios

- Separación por URL de implementación; no mezclar los proyectos.
- Se conserva el código del Word sin cambios funcionales. Se elimina una copia idéntica de Consultar entrenamiento.
- Consultar Test WPA no indicaba nombre de archivo: se usa Code.gs.
- No se incluyen manifiestos appsscript.json, IDs de proyecto clasp, propiedades, permisos, activadores ni datos de Sheets: no estaban en el documento.
- No se ha comprobado el funcionamiento en Google ni que el código coincida con la versión publicada.
- Mantener esta carpeta en un repositorio privado; contiene identificadores y lógica interna. No publicar como parte de GitHub Pages.
- Los README no forman parte del código que se pega en Apps Script.

## Verificación sintáctica

- `01_FinalizarLesion/FinalizarLesion.gs`: 378 líneas; OK.
- `01_FinalizarLesion/SesionesConsulta.gs`: 164 líneas; OK.
- `01_FinalizarLesion/Auth_jugadores.gs`: 114 líneas; OK.
- `01_FinalizarLesion/VolumenLesionados.gs`: 84 líneas; OK.
- `01_FinalizarLesion/RegistroSesion.gs`: 60 líneas; OK.
- `02_Visor/Code.gs`: 109 líneas; OK.
- `02_Visor/macros.gs`: 4 líneas; OK.
- `02_Visor/imprimir.gs`: 9 líneas; OK.
- `02_Visor/imprimir jugador.gs`: 9 líneas; OK.
- `02_Visor/visor.gs`: 137 líneas; OK.
- `02_Visor/visorjugador.gs`: 126 líneas; OK.
- `02_Visor/altalesion.gs`: 77 líneas; OK.
- `02_Visor/pdf_equipo.gs`: 315 líneas; OK.
- `02_Visor/Pdf_jugador.gs`: 334 líneas; OK.
- `02_Visor/ordenarRPE.gs`: 41 líneas; OK.
- `03_Upload_GDrive/Codigo.gs`: 94 líneas; OK.
- `04_RPE_Partido/Codigo.gs`: 164 líneas; OK.
- `05_Consultar_Entrenamiento_Fuerza/Codigo.gs`: 982 líneas; OK.
- `06_Upload_GDrive_WPA/código.gs`: 22 líneas; OK.
- `07_Consultar_Test_WPA/Code.gs`: 32 líneas; OK.
- `08_WPA/código.gs`: 36 líneas; OK.
