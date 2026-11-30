function ordenarRPE() {

  const ss = SpreadsheetApp.openById(
    "1waAXuyLOYY7yp0WQzv17OTOPvcZ4uvuhKGkp1YdlOrQ"
  );

  const hoja = ss.getSheetByName("RPE");

  if (!hoja) {
    throw new Error("No existe la hoja RPE.");
  }

  const ultimaFila = hoja.getLastRow();
  const ultimaColumna = hoja.getLastColumn();

  // No ordenar si no hay registros suficientes.
  if (ultimaFila <= 2) return;

  // Seleccionar todas las filas con datos,
  // excluyendo la fila 1 (encabezados).
  const rango = hoja.getRange(
    2,
    1,
    ultimaFila - 1,
    ultimaColumna
  );

  // Ordenar TODAS las columnas por A.
  // Ascendente: de menor a mayor.
  rango.sort({
    column: 1,
    ascending: true
  });

  SpreadsheetApp.flush();

  Logger.log(
    "RPE ordenada por columna A. " +
    "Filas procesadas: " + (ultimaFila - 1)
  );
}
