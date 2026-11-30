function doGet(e) {
  var SPREADSHEET_ID = "1waAXuyLOYY7yp0WQzv17OTOPvcZ4uvuhKGkp1YdlOrQ";
  var sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName("Hoja 1");

  var equipoBuscado = (e && e.parameter && e.parameter.equipo) 
    ? e.parameter.equipo.toLowerCase().trim() 
    : "";

  // getRange ultrarrápido limitando la lectura solo a las columnas necesarias (A a K)
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return jsonResponse([]);

  var data = sheet.getRange(2, 1, lastRow - 1, 11).getValues();
  var result = [];

  for (var i = 0; i < data.length; i++) {
    var row = data[i];
    var colUsuario = row[0] ? row[0].toString().trim() : "";
    var colCargo = row[2] ? row[2].toString().toLowerCase().trim() : "";
    var colEquipoPrin = row[3] ? row[3].toString().toLowerCase().trim() : "";
    var colPosicion = row[10]; // Columna K

    // Filtro instantáneo
    if (colUsuario !== "" && colCargo !== "pf" && colCargo !== "coach") {
      if (!equipoBuscado || colEquipoPrin === equipoBuscado) {
        result.push({
          "usuario": colUsuario,
          "posicion": colPosicion
        });
      }
    }
  }

  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}
