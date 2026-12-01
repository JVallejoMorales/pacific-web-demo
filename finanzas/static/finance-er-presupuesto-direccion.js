"use strict";

const directionStatementUnitView = (view = currentView) => view?.id === "RPT07-P15";
const directionStatementMonthlyView = (view = currentView) => view?.id === "RPT07-P16" && isDwhView(view);
const directionStatementView = (view = currentView) => view?.id === "RPT07-P14"
  || directionStatementUnitView(view) || directionStatementMonthlyView(view);
const directionStatementRoute = "er-presupuesto-direccion";
const directionStatementUnitRoute = "er-presupuesto-un-direccion";
const directionStatementMonthlyRoute = "er-presupuesto-mensual-direccion";
const directionStatementMeasures = ["Presupuestado", "Ejecutado", "Cump", "Part"];
const directionStatementCump = new Intl.NumberFormat("es-CO", {
  style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1,
});
let directionFilterRoute;

function directionOptionsRoute(view = currentView) {
  if (directionStatementUnitView(view)) return directionStatementUnitRoute;
  if (directionStatementMonthlyView(view)) return directionStatementMonthlyRoute;
  return directionStatementView(view) ? directionStatementRoute : directionRoute;
}

function directionStatementRate(value, formatter) {
  if (value === "Infinity" || value === "-Infinity") return visibleValue(value === "Infinity" ? "Infinito" : "−Infinito");
  return visibleValue(value === null ? null : formatter.format(Number(value)));
}

function directionStatementCell(value, index, total, measureCount) {
  const measure = index % measureCount;
  if (measure < 2) return directionAmount(value, false, total);
  const cell = directionStatementRate(value, measure === 2 ? directionStatementCump : directionPct);
  if (total) cell.classList.add("expense-budget-subtotal");
  return cell;
}

function directionStatementIndicators(groups) {
  return groups.flatMap(group => [0, 1, 2, 3, 4].map(index => index === 3
    ? directionAmount(group[index] ?? null, true)
    : directionStatementRate(group[index] ?? null, directionPct)));
}

function directionUnitHeader(table, statement) {
  const caption = "Grupo PyG / Cuenta";
  const paths = statement.columns.map(column => column.headings ?? [column.label]);
  if (!paths.length) return directionHeader(table, caption, new Map(), []);
  const levels = Math.max(...paths.map(path => path.length));
  const rows = Array.from({length: levels}, () => el("tr"));
  const rowLabel = el("th", caption, "expense-budget-label");
  rowLabel.rowSpan = levels + 1;
  rowLabel.scope = "col";
  rows[0].append(rowLabel);

  function appendGroups(start, end, level) {
    for (let index = start; index < end;) {
      const path = paths[index];
      const title = path[level];
      let next = index + 1;
      while (next < end && paths[next][level] === title) next++;
      const heading = el("th", title);
      heading.scope = "colgroup";
      heading.colSpan = (next - index) * statement.measures.length;
      if (path.length === level + 1) heading.rowSpan = levels - level;
      else appendGroups(index, next, level + 1);
      rows[level].append(heading);
      index = next;
    }
  }

  appendGroups(0, paths.length, 0);
  table.tHead.replaceChildren(...rows, headerCells(statement.columns.flatMap(() => statement.measures)));
}

function drawDirectionStatement(payload) {
  const {source, statement, indicators} = payload;
  const table = $("directionErTable");
  const grouped = statement.axis === "unit";
  const rowHeading = directionStatementMonthlyView() ? "Utilidad / PyG" : "Grupo PyG / Cuenta";
  const measures = grouped ? statement.measures : directionStatementMeasures;
  const width = measures.length;
  const columns = statement.columns.flatMap(column => Array(width).fill(column));
  const header = new Map(statement.columns.map(column => [column.label, width]));
  const rowValues = grouped ? item => statement.columns.flatMap((_, index) => item.values[index] ?? [null, null, null])
    : item => item.values;
  const renderAmount = (value, total, index) => grouped && value === null
    ? el("td", null, total ? "expense-budget-subtotal" : "")
    : directionStatementCell(value, index, total, width);
  if (grouped) directionUnitHeader(table, statement);
  else directionHeader(table, rowHeading, header, statement.columns.flatMap(() => measures));
  directionBody(table, statement.rows, columns, false, undefined, renderAmount, rowValues);
  const footer = el("tr", null, "finance-row-total");
  footer.append(directionLabel("Total", 0), ...rowValues({values: statement.totals}).map((value, index) =>
    renderAmount(value, columns[index].total, index)));
  table.tFoot.replaceChildren(...(statement.rows.length ? [footer] : []));
  if (indicators) drawDirectionKpis($("directionKpiTable"), indicators, indicators.labels, directionStatementIndicators);
  $("directionCut").textContent = source.comparisonNote;
  showOrigin(source.report + " · " + source.company, [
    ["Asientos", source.table], ["Presupuesto", source.budgetTable], ["Asientos hasta", displayDate(source.dwhThrough)],
    ...(directionStatementMonthlyView() && source.nativeThrough
      ? [["Fecha máxima de Asientos en Power BI", displayDate(source.nativeThrough)]] : []),
    ["Power BI", source.nativeVisibleUpdate],
  ], [indicators ? "Importes del estado de resultados en COP. EBITDA en millones de COP."
    : "Importes del estado de resultados en COP."]);
  $("financeAnnounce").textContent = "ER Presupuesto & Ejecución. Datos actualizados.";
}
