function doGet(e) {
  // ID de la hoja de cálculo proporcionada
  const spreadsheetId = "1waAXuyLOYY7yp0WQzv17OTOPvcZ4uvuhKGkp1YdlOrQ";
  const sheetName = "visualizacionTEST";
  
  // Obtiene el valor del filtro desde los parámetros de la URL (ej. ?filter=valor)
  const filterValue = e.parameter.filter;
  
  // Abre la hoja de cálculo por su ID y selecciona la pestaña específica
  const ss = SpreadsheetApp.openById(spreadsheetId);
  const sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: `No se encontró la hoja "${sheetName}"` }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  
  const data = sheet.getDataRange().getValues();
  
  // Si no se proporciona un filtro, puedes decidir si devuelves todo o un array vacío. 
  // Aquí, si no hay filtro, devuelve todos los datos.
  let filteredData = data;
  if (filterValue !== undefined && filterValue !== null) {
    // Filtra por la columna 1 (índice 0 en el array)
    filteredData = data.filter(row => String(row[0]).trim() === String(filterValue).trim());
  }
  
  return ContentService
    .createTextOutput(JSON.stringify(filteredData))
    .setMimeType(ContentService.MimeType.JSON);
}
