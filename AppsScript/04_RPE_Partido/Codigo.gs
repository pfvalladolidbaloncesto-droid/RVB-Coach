function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    var ss = SpreadsheetApp.openById(
      "1waAXuyLOYY7yp0WQzv17OTOPvcZ4uvuhKGkp1YdlOrQ"
    );

    var sheet = ss.getSheetByName("RPE");

    if (!sheet) {
      return ContentService.createTextOutput(
        JSON.stringify({
          status: "error",
          message: "Pestaña RPE no encontrada"
        })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    if (!Array.isArray(data)) {
      throw new Error("Los datos recibidos no son un array.");
    }

    var numFilasNuevas = data.length;

    if (numFilasNuevas === 0) {
      return ContentService.createTextOutput(
        JSON.stringify({
          status: "success",
          inserciones: 0
        })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    // ==========================================
    // 1. IDENTIFICAR LA ÚLTIMA FILA
    // ==========================================

    var ultimaFila = sheet.getLastRow();

    // Las nuevas entradas comienzan después
    // de la última fila con contenido.
    var primeraFilaNueva = ultimaFila + 1;

    var ultimaFilaNecesaria =
      primeraFilaNueva + numFilasNuevas - 1;

    // Si no quedan suficientes filas físicas,
    // ampliamos la hoja al final.
    var maxFilas = sheet.getMaxRows();

    if (ultimaFilaNecesaria > maxFilas) {
      sheet.insertRowsAfter(
        maxFilas,
        ultimaFilaNecesaria - maxFilas
      );
    }

    // ==========================================
    // 2. COPIAR FÓRMULAS DE A, B Y C
    // ==========================================

    // Tomamos las fórmulas de la fila 2,
    // siempre que ya existan registros.

    // copyTo con PASTE_FORMULA ajusta las
    // referencias relativas a cada nueva fila.

    if (ultimaFila >= 2) {

      var rangoReferencia = sheet.getRange(
        2, 1, 1, 3
      );

      for (var i = 0; i < numFilasNuevas; i++) {

        var filaDestino =
          primeraFilaNueva + i;

        rangoReferencia.copyTo(
          sheet.getRange(filaDestino, 1, 1, 3),
          SpreadsheetApp.CopyPasteType.PASTE_FORMULA,
          false
        );
      }
    }

    // ==========================================
    // 3. PREPARAR LOS NUEVOS REGISTROS
    // ==========================================

    var marcaTemporalActual = new Date();

    data.forEach(function(item, index) {

      var filaActual =
        primeraFilaNueva + index;

      // ----------------------------------------
      // COLUMNAS D - J
      // ----------------------------------------

      sheet.getRange(
        filaActual, 4, 1, 7
      ).setValues([[
        marcaTemporalActual, // D: Marca temporal
        item.fecha,          // E: Fecha
        item.id,             // F: ID del jugador
        item.equipo,         // G: Equipo
        "Pista",             // H: Entrenamiento
        10,                  // I: Valor fijo
        item.status          // J: Estatus
      ]]);

      // ----------------------------------------
      // COLUMNA N: DURACIÓN PARTIDO
      // ----------------------------------------

      var minutos =
        item.minutos !== "" &&
        item.minutos !== null &&
        item.minutos !== undefined
          ? Number(item.minutos)
          : "";

      // Columna N = 14
      sheet.getRange(
        filaActual, 14
      ).setValue(minutos);

      // ----------------------------------------
      // COLUMNA q: INDICADOR
      // ----------------------------------------

      // Columna q = 17
      sheet.getRange(
        filaActual, 17
      ).setValue("S");

    });

    // ==========================================
    // 4. RESPUESTA
    // ==========================================

    return ContentService.createTextOutput(
      JSON.stringify({
        status: "success",
        inserciones: numFilasNuevas,
        primeraFila: primeraFilaNueva,
        ultimaFila: ultimaFilaNecesaria
      })
    ).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {

    return ContentService.createTextOutput(
      JSON.stringify({
        status: "error",
        message: error.toString()
      })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
