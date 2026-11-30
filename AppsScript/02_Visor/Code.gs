/*
 * RVB - PUNTO DE ENTRADA UNICO
 * Este proyecto tenia tres doGet(e) con el mismo nombre.
 * Solo code.gs conserva doGet(e); el resto son funciones auxiliares.
 *
 * Compatibilidad:
 *   ?accion=contar
 *   ?accion=consultar&num=...
 *   ?accion=anadir&valores=...
 *   ?accion=equipo&nuevoValorB9=...&nuevoValorB10=...
 *   ?accion=jugador&textbox1=...&textbox2=...&textbox3=...
 *   ?accion=pdfEquipo&nuevoValorB9=...&nuevoValorB10=...
 *   ?accion=pdfJugador&textbox1=...&textbox2=...&textbox3=...
 *
 * Las acciones antiguas conservan el formato JSON [{...}].
 * Los informes devuelven JSON u opcionalmente JSONP (?callback=...).
 */
var ssId = "1waAXuyLOYY7yp0WQzv17OTOPvcZ4uvuhKGkp1YdlOrQ";

function doGet(e) {
  var p = e && e.parameter ? e.parameter : {};
  var accion = String(p.accion || "").toLowerCase().trim();
  var esAntigua = (accion === "contar" || accion === "consultar" || accion === "anadir");

  try {
    var resultado;

    if (accion === "pdfequipo") {
      resultado = generarPdfEquipo_(p);
    } else if (accion === "pdfjugador") {
      resultado = generarPdfJugador_(p);
    } else if (accion === "jugador" || (!accion && p.textbox1 !== undefined)) {
      resultado = actualizarInformeJugador_(p);
    } else if (accion === "equipo" || (!accion && p.nuevoValorB9 !== undefined)) {
      resultado = actualizarInformeEquipo_(p);
    } else if (esAntigua) {
      // Preservar EXACTAMENTE el formato de respuesta que daba code.gs:
      // un array con un elemento (para no romper los clientes existentes).
      resultado = [buscar(accion, p.num, p.valores)];
    } else {
      resultado = {ok: false, status: "error", error: "Acción no reconocida."};
    }

    return responderRVB_(resultado, p.callback || "");
  } catch (error) {
    var mensaje = String(error && error.message ? error.message : error);
    var respuestaError = esAntigua
      ? [{accion: accion, status: "error", error: mensaje}]
      : {ok: false, status: "error", error: mensaje};
    return responderRVB_(respuestaError, p.callback || "");
  }
}

function responderRVB_(datos, callback) {
  var json = JSON.stringify(datos);
  if (callback) {
    // Un nombre de callback simple, sin expresiones ni puntos.
    if (!/^[a-zA-Z_$][\w$]*$/.test(callback) || callback.length > 100) {
      return ContentService.createTextOutput(
        JSON.stringify({ok: false, error: "Callback no válido."})
      ).setMimeType(ContentService.MimeType.JSON);
    }
    return ContentService.createTextOutput(callback + "(" + json + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

// ---------------------------------------------------------
// FUNCION LEGACY: conservar contar, consultar y anadir.
// Se mantiene la primera hoja del libro, como en el original.
// ---------------------------------------------------------
function buscar(accion, columna2, valores) {
  var sh = SpreadsheetApp.openById(ssId);
  var sheet = sh.getSheets();

  if (accion === "contar") {
    var numpreg = sheet[0].getDataRange().getNumRows() - 1;
    return {accion: "contar", numpreg: numpreg};
  }

  if (accion === "anadir") {
    var datosAnadir = String(valores || "").split(",");
    sheet[0].appendRow(datosAnadir);
    return {accion: "anadir", valores: datosAnadir};
  }

  if (accion === "consultar") {
    var datos = sheet[0].getDataRange().getValues();
    for (var i = 0; i < datos.length; i++) {
      var row = datos[i];
      if (row[0] == columna2) {
        return {
          accion: "consultar",
          num: row[0],
          columna2: row[1],
          columna3: row[2],
          columna4: row[3],
          columna5: row[4],
          columna6: row[5],
          columna7: row[6]
        };
      }
    }
  }

  return {num: ""};
}
