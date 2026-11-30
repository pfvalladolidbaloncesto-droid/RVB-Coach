function Imprimir() {
  var spreadsheet = SpreadsheetApp.getActive();
  spreadsheet.getRange('E1:Q75').activate();
};
