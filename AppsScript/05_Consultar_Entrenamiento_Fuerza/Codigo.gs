/*
============================================
RV BALONCESTO - CONSULTAS DE FUERZA Y TESTS
============================================

1. historialFuerza:
   Devuelve los 3 últimos registros de AZ.

2. ejerciciosFuerza:
   Devuelve los ejercicios del jugador.

3. rendimientoFuerza:
   - tipo=rm: gráfica de bEstRM
   - tipo=entrenamiento: tabla de Concatenar

4. listaTests:
   Tests únicos del jugador en TESTS.

5. consultarTests:
   Una o dos series de resultados.

Todas las operaciones son de solo lectura.
*/

const SHEET_ID =
  "1waAXuyLOYY7yp0WQzv17OTOPvcZ4uvuhKGkp1YdlOrQ";

const HOJA = "Entrenamiento Fuerza";
const HOJA_TESTS = "TESTS";

// ============================================
// API PRINCIPAL
// ============================================

function doGet(e) {

  const p = (e && e.parameter) || {};
  let respuesta;

  try {

    const nombre = String(
      p.nombre || p.id || ""
    ).trim();

    if (!nombre) {
      throw new Error(
        "Falta el nombre del jugador."
      );
    }

    if (p.accion === "historialFuerza") {

      respuesta = {
        ok: true,
        registros: obtenerHistorial(
          nombre,
          p.ejercicio || ""
        )
      };

    } else if (p.accion === "ejerciciosFuerza") {

      respuesta = {
        ok: true,
        ejercicios: obtenerEjercicios(nombre)
      };

    } else if (p.accion === "rendimientoFuerza") {

      respuesta = {
        ok: true,
        registros: consultarRendimiento(
          nombre,
          p.ejercicio || "",
          p.fecha || "",
          p.dias || "",
          p.tipo || ""
        )
      };

    } else if (p.accion === "listaTests") {

      respuesta = {
        ok: true,
        tests: obtenerListaTests_(nombre)
      };

    } else if (p.accion === "consultarTests") {

      const datos = obtenerResultadosTests_(
        nombre,
        p.test1 || "",
        p.lateralidad1 || "",
        p.test2 || "",
        p.lateralidad2 || ""
      );

      respuesta = {
        ok: true,
        serie1: datos.serie1,
        serie2: datos.serie2
      };

    } else {

      throw new Error(
        "Acción incorrecta."
      );
    }

  } catch (error) {

    respuesta = {
      ok: false,
      error: String(error.message || error)
    };
  }

  // JSONP para GitHub Pages
  const callback = String(p.callback || "");

  if (
    /^rvb(?:Historial|Ejercicios|Rendimiento|Tests)_[0-9]+$/
      .test(callback)
  ) {

    return ContentService.createTextOutput(
      callback +
      "(" +
      JSON.stringify(respuesta) +
      ");"
    ).setMimeType(
      ContentService.MimeType.JAVASCRIPT
    );
  }

  return ContentService
    .createTextOutput(JSON.stringify(respuesta))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================
// ACCESO A GOOGLE SHEETS
// ============================================

function obtenerHoja() {

  const hoja = SpreadsheetApp
    .openById(SHEET_ID)
    .getSheetByName(HOJA);

  if (!hoja) {

    throw new Error(
      "No existe la hoja 'Entrenamiento Fuerza'."
    );
  }

  return hoja;
}

// Localizar las columnas por encabezados.
// Los índices se devuelven en base 1.

function columnasDe(hoja) {

  const cabeceras = hoja.getRange(
    1,
    1,
    1,
    hoja.getLastColumn()
  ).getDisplayValues()[0];

  const indices = {};

  cabeceras.forEach((h, i) => {

    const clave = normalizar(h)
      .replace(/[^a-z0-9]/g, "");

    if (clave && !indices[clave]) {
      indices[clave] = i + 1;
    }
  });

  ["nombre", "fecha", "ejercicio"].forEach(
    campo => {

      if (!indices[campo]) {

        throw new Error(
          "No encuentro la columna '" +
          campo +
          "'."
        );
      }
    }
  );

  return indices;
}

// Leer jugador, fecha y ejercicio

function leerMetadatos(hoja, c) {

  const n = hoja.getLastRow() - 1;

  if (n <= 0) return [];

  const primero = Math.min(
    c.nombre,
    c.fecha,
    c.ejercicio
  );

  const ultimo = Math.max(
    c.nombre,
    c.fecha,
    c.ejercicio
  );

  const filas = hoja.getRange(
    2,
    primero,
    n,
    ultimo - primero + 1
  ).getDisplayValues();

  return filas.map((fila, i) => ({
    indice: i,
    fila: i + 2,
    nombre: fila[c.nombre - primero],
    fecha: fila[c.fecha - primero],
    ejercicio: fila[c.ejercicio - primero]
  }));
}

// ============================================
// 1. ÚLTIMOS TRES ENTRENAMIENTOS
// ============================================

function obtenerHistorial(nombre, ejercicio) {

  const hoja = obtenerHoja();
  const c = columnasDe(hoja);

  const matches = leerMetadatos(hoja, c).filter(
    f =>
      normalizar(f.nombre) === normalizar(nombre) &&
      normalizar(f.ejercicio) === normalizar(ejercicio)
  );

  matches.sort(
    (a, b) =>
      fechaNumero(b.fecha) -
      fechaNumero(a.fecha) ||
      b.fila - a.fila
  );

  const resultados = [];

  const columnaTexto =
    c.concatenar || 52;

  for (const f of matches) {

    const t = hoja.getRange(
      f.fila,
      columnaTexto
    ).getDisplayValue();

    if (t.trim()) {
      resultados.push(t);
    }

    if (resultados.length === 3) break;
  }

  return resultados;
}

// ============================================
// 2. EJERCICIOS DEL JUGADOR
// ============================================

function obtenerEjercicios(nombre) {

  const hoja = obtenerHoja();
  const c = columnasDe(hoja);

  const unicos = new Map();

  leerMetadatos(hoja, c).forEach(f => {

    const ejercicio = String(
      f.ejercicio || ""
    ).trim();

    if (
      normalizar(f.nombre) === normalizar(nombre) &&
      ejercicio
    ) {

      if (
        !unicos.has(
          normalizar(ejercicio)
        )
      ) {

        unicos.set(
          normalizar(ejercicio),
          ejercicio
        );
      }
    }
  });

  return [...unicos.values()]
    .sort(
      (a, b) =>
        a.localeCompare(b, "es")
    );
}

// ============================================
// 3. RENDIMIENTO Y ENTRENAMIENTOS
// ============================================

function consultarRendimiento(
  nombre,
  ejercicio,
  fecha,
  dias,
  tipo
) {

  if (!ejercicio) {
    throw new Error(
      "Selecciona un ejercicio."
    );
  }

  if (
    tipo !== "rm" &&
    tipo !== "entrenamiento"
  ) {

    throw new Error(
      "Tipo de consulta incorrecto."
    );
  }

  const fin = fechaNumero(fecha);

  if (!Number.isFinite(fin)) {

    throw new Error(
      "Fecha de referencia incorrecta."
    );
  }

  const opciones = [
    "",
    "7",
    "14",
    "30",
    "90",
    "180",
    "365"
  ];

  if (!opciones.includes(String(dias))) {

    throw new Error(
      "Número de días incorrecto."
    );
  }

  // Periodo inclusivo
  const inicio = dias === ""
    ? -Infinity
    : fin - (Number(dias) - 1) * 86400000;

  const hoja = obtenerHoja();
  const c = columnasDe(hoja);

  // Detectar bEstRM o Concatenar
  const columnaDato = tipo === "rm"
    ? c.bestrm
    : c.concatenar;

  if (!columnaDato) {

    throw new Error(
      "No encuentro la columna '" +
      (
        tipo === "rm"
          ? "bEstRM"
          : "Concatenar"
      ) +
      "' en la fila 1."
    );
  }

  const metadata = leerMetadatos(hoja, c);

  if (!metadata.length) return [];

  // Filtrar usuario, ejercicio y fechas
  const seleccionados = metadata.filter(f => {

    const fechaF =
      fechaNumero(f.fecha);

    return (
      normalizar(f.nombre) ===
        normalizar(nombre) &&
      normalizar(f.ejercicio) ===
        normalizar(ejercicio) &&
      Number.isFinite(fechaF) &&
      fechaF >= inicio &&
      fechaF <= fin
    );
  });

  if (!seleccionados.length) return [];

  // Leer la columna solicitada
  const valores = hoja.getRange(
    2,
    columnaDato,
    metadata.length,
    1
  ).getDisplayValues();

  // ------------------------------------------
  // CONSULTAR ENTRENAMIENTO
  // ------------------------------------------

  if (tipo === "entrenamiento") {

    return seleccionados
      .map(f => ({
        fecha: fechaISO(f.fecha),
        texto: String(
          valores[f.indice][0] || ""
        )
      }))
      .filter(
        f => f.texto.trim()
      )
      .sort(
        (a, b) =>
          b.fecha.localeCompare(a.fecha)
      );
  }

  // ------------------------------------------
  // CONSULTAR RENDIMIENTO (RM)
  // ------------------------------------------

  const maxPorFecha = new Map();

  seleccionados.forEach(f => {

    const raw = String(
      valores[f.indice][0] || ""
    ).trim();

    const rm = numeroRM(raw);

    // Ignorar RM vacío o igual a cero
    if (
      !Number.isFinite(rm) ||
      rm <= 0
    ) {
      return;
    }

    const dia = fechaISO(f.fecha);

    // Mayor RM del día
    if (
      !maxPorFecha.has(dia) ||
      rm > maxPorFecha.get(dia)
    ) {
      maxPorFecha.set(dia, rm);
    }
  });

  return [...maxPorFecha]
    .map(([fecha, rm]) => ({
      fecha,
      rm
    }))
    .sort(
      (a, b) =>
        a.fecha.localeCompare(b.fecha)
    );
}

// ============================================
// FUNCIONES AUXILIARES DE FUERZA
// ============================================

function normalizar(valor) {

  return String(
    valor == null ? "" : valor
  )
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// Convertir fecha a YYYY-MM-DD
function fechaISO(valor) {

  const s = String(valor || "").trim();

  // Formato YYYY-MM-DD
  let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/
    .exec(s);

  if (m) {

    return (
      m[1] + "-" +
      m[2].padStart(2, "0") + "-" +
      m[3].padStart(2, "0")
    );
  }

  // Formato DD/MM/YYYY
  m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/
    .exec(s);

  if (m) {

    return (
      m[3] + "-" +
      m[2].padStart(2, "0") + "-" +
      m[1].padStart(2, "0")
    );
  }

  return "";
}

// Convertir fecha a número
function fechaNumero(valor) {

  const iso = fechaISO(valor);

  if (!iso) return NaN;

  const [y, m, d] = iso
    .split("-")
    .map(Number);

  const t = Date.UTC(y, m - 1, d);
  const dia = new Date(t);

  return (
    dia.getUTCFullYear() === y &&
    dia.getUTCMonth() === m - 1 &&
    dia.getUTCDate() === d
  ) ? t : NaN;
}

// Convertir RM de texto a número
function numeroRM(raw) {

  const s = raw.replace(/\s|kg/gi, "");

  const limpio = s.includes(",")
    ? s.replace(/\./g, "")
        .replace(",", ".")
    : s;

  const n = Number(limpio);

  return (
    raw && Number.isFinite(n)
  ) ? n : NaN;
}

// ============================================
// 4. CONSULTAS DE LA HOJA TESTS
// ============================================

function leerTests_() {

  const hoja = SpreadsheetApp
    .openById(SHEET_ID)
    .getSheetByName(HOJA_TESTS);

  if (!hoja) {

    throw new Error(
      "No existe la hoja 'TESTS'."
    );
  }

  const ultimaFila =
    hoja.getLastRow();

  if (ultimaFila < 1) {

    throw new Error(
      "La hoja TESTS no tiene encabezados."
    );
  }

  // Columnas necesarias entre A y H
  const encabezados = hoja.getRange(
    1,
    1,
    1,
    8
  ).getDisplayValues()[0].map(
    x => normalizarCabecera_(x)
  );

  const cols = {};

  [
    "id",
    "fecha",
    "test",
    "testrefinado",
    "resultado"
  ].forEach(nombre => {

    const i = encabezados.indexOf(nombre);

    if (i === -1) {

      throw new Error(
        "No se encuentra la columna '" +
        nombre +
        "' en TESTS."
      );
    }

    cols[nombre] = i;
  });

  const filas = ultimaFila > 1
    ? hoja.getRange(
        2,
        1,
        ultimaFila - 1,
        8
      ).getDisplayValues()
    : [];

  return {
    filas,
    cols
  };
}

// ============================================
// 5. LISTA DE TESTS DEL JUGADOR
// ============================================

function obtenerListaTests_(id) {

  const { filas, cols } = leerTests_();

  const identificador =
    normalizarTexto_(id);

  const distintos = new Map();

  filas.forEach(fila => {

    if (
      normalizarTexto_(fila[cols.id]) !==
      identificador
    ) {
      return;
    }

    const test = String(
      fila[cols.test] || ""
    ).trim();

    if (
      test &&
      !distintos.has(
        normalizarTexto_(test)
      )
    ) {

      distintos.set(
        normalizarTexto_(test),
        test
      );
    }
  });

  return [...distintos.values()]
    .sort(
      (a, b) =>
        a.localeCompare(b, "es")
    );
}

// ============================================
// 6. CONSULTAR RESULTADOS DE TESTS
// ============================================

function obtenerResultadosTests_(
  id,
  test1,
  lat1,
  test2,
  lat2
) {

  if (!String(test1).trim()) {

    throw new Error(
      "Selecciona el primer test."
    );
  }

  const laterales = [
    "",
    "IZQ",
    "DCH"
  ];

  lat1 = String(lat1 || "")
    .toUpperCase()
    .trim();

  lat2 = String(lat2 || "")
    .toUpperCase()
    .trim();

  if (
    !laterales.includes(lat1) ||
    !laterales.includes(lat2)
  ) {

    throw new Error(
      "Lateralidad incorrecta."
    );
  }

  // Test refinado = Test + Lateralidad
  const buscado1 = normalizarRefinado_(
    String(test1).trim() + lat1
  );

  const buscado2 = test2
    ? normalizarRefinado_(
        String(test2).trim() + lat2
      )
    : null;

  if (
    buscado2 &&
    buscado1 === buscado2
  ) {

    throw new Error(
      "Las dos variables son idénticas."
    );
  }

  const { filas, cols } = leerTests_();

  const identificador =
    normalizarTexto_(id);

  const serie1 = [];
  const serie2 = [];

  filas.forEach(fila => {

    // Solo registros del jugador
    if (
      normalizarTexto_(fila[cols.id]) !==
      identificador
    ) {
      return;
    }

    const refinado = normalizarRefinado_(
      fila[cols.testrefinado]
    );

    if (
      refinado !== buscado1 &&
      refinado !== buscado2
    ) {
      return;
    }

    const fecha = normalizarFecha_(
      fila[cols.fecha]
    );

    const resultado = parsearResultado_(
      fila[cols.resultado]
    );

    if (
      !fecha ||
      resultado === null
    ) {
      return;
    }

    const registro = {
      fecha,
      resultado
    };

    if (refinado === buscado1) {
      serie1.push(registro);
    }

    if (
      buscado2 &&
      refinado === buscado2
    ) {
      serie2.push(registro);
    }
  });

  // Orden cronológico
  serie1.sort(
    (a, b) =>
      a.fecha.localeCompare(b.fecha)
  );

  serie2.sort(
    (a, b) =>
      a.fecha.localeCompare(b.fecha)
  );

  return {
    serie1,
    serie2
  };
}

// ============================================
// FUNCIONES AUXILIARES DE TESTS
// ============================================

function normalizarTexto_(valor) {

  return String(
    valor == null ? "" : valor
  )
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");
}

function normalizarRefinado_(valor) {

  return normalizarTexto_(valor)
    .replace(/\s+/g, "");
}

function normalizarCabecera_(valor) {

  return normalizarTexto_(valor)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// Formato de fecha único YYYY-MM-DD
function normalizarFecha_(valor) {

  const s = String(
    valor == null ? "" : valor
  ).trim();

  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/
    .exec(s);

  let anio;
  let mes;
  let dia;

  if (m) {

    anio = Number(m[1]);
    mes = Number(m[2]);
    dia = Number(m[3]);

  } else {

    m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/
      .exec(s);

    if (!m) return "";

    dia = Number(m[1]);
    mes = Number(m[2]);
    anio = Number(m[3]);
  }

  const d = new Date(
    Date.UTC(
      anio,
      mes - 1,
      dia
    )
  );

  if (
    d.getUTCFullYear() !== anio ||
    d.getUTCMonth() !== mes - 1 ||
    d.getUTCDate() !== dia
  ) {
    return "";
  }

  return (
    String(anio).padStart(4, "0") +
    "-" +
    String(mes).padStart(2, "0") +
    "-" +
    String(dia).padStart(2, "0")
  );
}

// Convertir Resultado a número.
// Acepta coma o punto decimal.
function parsearResultado_(valor) {

  let s = String(
    valor == null ? "" : valor
  )
    .trim()
    .replace(/[\s\u00A0]/g, "");

  if (!s) return null;

  if (
    s.includes(",") &&
    s.includes(".")
  ) {

    s = s.lastIndexOf(",") >
        s.lastIndexOf(".")
      ? s.replace(/\./g, "")
          .replace(",", ".")
      : s.replace(/,/g, "");

  } else if (s.includes(",")) {

    s = s.replace(",", ".");
  }

  if (
    !/^[+-]?\d+(?:\.\d+)?$/.test(s)
  ) {
    return null;
  }

  const numero = Number(s);

  return Number.isFinite(numero)
    ? numero
    : null;
}
