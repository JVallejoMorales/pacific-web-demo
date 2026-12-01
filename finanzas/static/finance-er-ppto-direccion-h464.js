"use strict";

const DIRECTION_BUDGET = "RPT07-P02";
const directionBudgetRoute = "er-ppto-direccion";
const directionBudgetView = (view = currentView) => view?.id === DIRECTION_BUDGET;

function directionFilterDefaults(view = currentView) {
  return (directionStatementUnitView(view) ? catalog.directionUnitFilters : directionStatementMonthlyView(view) ? catalog.directionMonthlyStatementFilters : directionStatementView(view) ? catalog.directionStatementFilters : directionBudgetView(view) ? catalog.directionBudgetFilters : catalog.directionFilters).defaults;
}

const directionCrossPattern = /^(er|adjustments)\.[0-9a-f]{64}\.(fila|(?:\d{4}-)?\d{2})$/;

async function directionCross(token) {
  const next = {...appliedDwh, di_cruce: token === appliedDwh.di_cruce ? null : token};
  await showPeriod(HISTORY, undefined, undefined, undefined, next);
  if (directionBudgetView()) {
    document.querySelector(`[data-direction-cross="${token}"]`)?.focus();
  }
}

function directionCrossButton(text, token, context, selection) {
  const button = el("button", text, "expense-budget-cross");
  button.type = "button";
  button.dataset.directionCross = token;
  button.title = context;
  button.setAttribute("aria-pressed", String(token === selection));
  button.addEventListener("click", () => directionCross(token));
  return button;
}

function enableDirectionCross(row, item, columns, matrix, selection) {
  const token = matrix + "." + item.id + ".";
  const heading = row.cells[0];
  heading.lastChild.remove();
  heading.append(directionCrossButton(item.label, token + "fila", "Filtrar por esta fila", selection));
  for (const [index, cell] of [...row.cells].slice(1).entries()) {
    if (item.values[index] === null) continue;
    const column = columns[index];
    const month = String(column.month).padStart(2, "0");
    const key = column.year === null ? month : column.year + "-" + month;
    const measure = index % 2 === 0 ? "Presupuestado" : "Ejecutado";
    const context = [item.label, column.label, measure].join(" · ");
    const number = directionCrossButton(cell.textContent, token + key, context, selection);
    cell.replaceChildren(number);
  }
}

function directionPairHeader(table, caption, columns) {
  if (!columns.length) {
    directionHeader(table, caption, new Map(), []);
    return;
  }
  const years = new Map();
  const groupedByYear = columns.some(column => column.year !== null);
  if (groupedByYear) {
    for (const {year} of columns) years.set(year, (years.get(year) ?? 0) + 2);
  }

  const yearRow = el("tr");
  const periodRow = el("tr");
  const label = el("th", caption, "expense-budget-label");
  label.scope = "col";
  label.rowSpan = groupedByYear ? 3 : 2;
  (groupedByYear ? yearRow : periodRow).append(label);
  for (const [year, width] of years) {
    const group = el("th", year === null ? "Total general" : String(year));
    group.scope = "colgroup";
    group.colSpan = width;
    yearRow.append(group);
  }
  const measureRow = el("tr");
  for (const column of columns) {
    const period = el("th", column.label);
    period.scope = "colgroup";
    period.colSpan = 2;
    periodRow.append(period);
    for (const title of ["Presupuestado", "Ejecutado"]) {
      const measure = el("th", title);
      measure.scope = "col";
      measureRow.append(measure);
    }
  }
  table.tHead.replaceChildren(...(groupedByYear ? [yearRow] : []), periodRow, measureRow);
}

function drawDirectionPair(table, model, columns, inMillions, selection) {
  const cells = columns.flatMap(column => [column, column]);
  const matrix = inMillions ? "er" : "adjustments";
  directionPairHeader(table, inMillions ? "Utilidad / Grupo" : "Ajuste / Auxiliar", columns);
  directionBody(table, model.rows, cells, inMillions,
    (row, item) => enableDirectionCross(row, item, cells, matrix, selection));
  const footer = el("tr", null, "finance-row-total");
  footer.append(directionLabel("Total", 0), ...model.totals.map((value, index) =>
    directionAmount(value, inMillions, cells[index].total)));
  table.tFoot.replaceChildren(...(model.rows.length ? [footer] : []));
}
