/*
=====================================
RVB - EQUIPO EN COLUMNA E
=====================================

Cuando llega una respuesta del
formulario Alta lesiones:

1. Identifica la nueva fila.
2. Lee el equipo enviado por Forms.
3. Escribe el equipo en la columna E.

No modifica las filas anteriores.
*/

function colocarEquipoLesion(e) {

  if (!e || !e.range) {
    throw new Error(
      "Esta función debe ejecutarse mediante " +
      "el activador Al enviar formulario."
    );
  }

  const hoja = e.range.getSheet();

  // Solo procesar registros de lesiones
  if (hoja.getName() !== "Alta lesiones") {
    return;
  }

  const fila = e.range.getRow();

  // El nuevo campo del formulario se añade
  // al final de la hoja. Buscamos la última
  // columna llamada Equipo, excluyendo E.

  const encabezados = hoja.getRange(
    1,
    1,
    1,
    hoja.getLastColumn()
  ).getDisplayValues()[0];

  let columnaOrigen = -1;

  for (let i = 5; i < encabezados.length; i++) {

    const encabezado = String(
      encabezados[i] || ""
    ).trim().toLowerCase();

    if (encabezado === "equipo") {
      columnaOrigen = i + 1;
    }
  }

  if (columnaOrigen === -1) {
    throw new Error(
      "No se encuentra la nueva columna Equipo."
    );
  }

  const equipo = hoja.getRange(
    fila,
    columnaOrigen
  ).getDisplayValue().trim();

  if (!equipo) {
    throw new Error(
      "La respuesta recibida no contiene equipo."
    );
  }

  // Columna E = 5
  hoja.getRange(fila, 5).setValue(equipo);
}
