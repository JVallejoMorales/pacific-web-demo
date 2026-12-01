"use strict";

const balanceDirectionRoute = "bl-direccion";
const balanceDirectionPickers = new Map();
const isBalancePesos = (view = currentView) => view?.id === "RPT07-P04";
const isBalanceDirection = (view = currentView) =>
  (view?.id === "RPT07-P03" || isBalancePesos(view)) && isDwhView(view);
const balanceDirectionRouteFor = view => isBalancePesos(view) ? "bl-direccion-pesos" : balanceDirectionRoute;
const balanceCrossPattern = /^(saldo\.[0-9a-f]{64}|indicadores)\.\d{1,8}$/;

function setupBalanceDirection() {
  setupDropdownFilters("balanceDirectionFilters", [["bl_periodo", "Año, trimestre, mes y día"]],
    balanceDirectionPickers, "bl", balanceDirectionRoute + "-opciones");
  $("clearBalanceDirectionCross").addEventListener("click", () => selectBalanceCross(null));
}

function setBalanceDirectionFilters(selection) {
  const selected = {...catalog.balanceDirectionFilters.defaults, ...selection};
  balanceDirectionPickers.get("bl_periodo").set(selected.bl_periodo);
  $("bl_columnas").value = selected.bl_columnas;
}

function readBalanceDirectionFilters() {
  return {bl_periodo: balanceDirectionPickers.get("bl_periodo").values(), bl_columnas: $("bl_columnas").value};
}

function addBalanceDirectionParams(query, selection) {
  const selected = {...catalog.balanceDirectionFilters.defaults, ...selection};
  for (const id of selected.bl_periodo.length ? selected.bl_periodo : [0]) query.append("bl_periodo", id);
  query.set("bl_columnas", selected.bl_columnas);
  if (selected.bl_cruce) query.set("bl_cruce", selected.bl_cruce);
}

function readBalanceDirectionLink(params) {
  const ids = params.getAll("bl_periodo").map(Number).filter(id => Number.isSafeInteger(id) && id >= 0);
  const level = params.get("bl_columnas");
  const cross = params.get("bl_cruce");
  const selection = {...catalog.balanceDirectionFilters.defaults};
  if (ids.length) selection.bl_periodo = ids.filter(Boolean);
  if (["anio", "trimestre", "mes"].includes(level)) selection.bl_columnas = level;
  if (balanceCrossPattern.test(cross ?? "")) selection.bl_cruce = cross;
  return selection;
}

async function selectBalanceCross(token) {
  const next = {...appliedDwh, bl_cruce: token === appliedDwh.bl_cruce ? null : token};
  await showPeriod(HISTORY, undefined, undefined, undefined, next);
  if (token && isBalanceDirection()) document.querySelector(`[data-balance-cross="${token}"]`)?.focus();
}

function balanceCrossButton(cell, context, token, selection) {
  const button = el("button", cell.textContent, "expense-budget-cross");
  button.type = "button";
  button.dataset.balanceCross = token;
  button.setAttribute("aria-pressed", String(token === selection));
  button.setAttribute("aria-label", context + " · " + cell.textContent);
  button.addEventListener("click", () => selectBalanceCross(token));
  cell.replaceChildren(button);
}

function balanceDirectionHeader(table, columns, level) {
  const years = new Map();
  const quarters = new Map();
  const details = columns.filter(column => !column.total);
  for (const {year, quarter} of details) {
    years.set(year, (years.get(year) ?? 0) + 1);
    const key = year + "." + quarter;
    quarters.set(key, (quarters.get(key) ?? 0) + 1);
  }
  if (level !== "mes") {
    years.set("Total general", 1);
    directionHeader(table, "Clase / Cuenta", years, columns.map(column => column.label));
    return;
  }
  const yearRow = el("tr");
  const label = el("th", "Clase / Cuenta", "expense-budget-label");
  label.scope = "col";
  label.rowSpan = 3;
  yearRow.append(label);
  for (const [year, width] of years) {
    const heading = el("th", String(year));
    heading.scope = "colgroup";
    heading.colSpan = width;
    yearRow.append(heading);
  }
  const total = el("th", "Total");
  total.scope = "col";
  total.rowSpan = 3;
  yearRow.append(total);
  const quarterRow = el("tr");
  for (const [key, width] of quarters) {
    const heading = el("th", "T" + key.split(".")[1]);
    heading.scope = "colgroup";
    heading.colSpan = width;
    quarterRow.append(heading);
  }
  table.tHead.replaceChildren(yearRow, quarterRow, headerCells(details.map(column => column.label)));
}

function balanceDirectionAmount(value, total, inPesos) {
  if (!inPesos) return directionAmount(value, true, total);
  const cell = directionAmount(value, false, total);
  if (value !== null) {
    cell.title = detailMoney(value, directionExact) + " COP";
    if (value.startsWith("-")) cell.textContent = "(" + detailMoney(value.slice(1), detailInteger) + ")";
  }
  return cell;
}

function drawBalanceDirectionMatrix(table, balance, columns, state, inPesos) {
  const renderAmount = (value, total) => balanceDirectionAmount(value, total, inPesos);
  balanceDirectionHeader(table, columns, state.bl_columnas);
  directionBody(table, balance.rows, columns, true, (row, item) => {
    for (const [index, cell] of [...row.cells].slice(1).entries()) {
      if (item.values[index] === null) continue;
      const column = columns[index];
      balanceCrossButton(cell, item.label + " · " + column.label, `saldo.${item.id}.${column.choice}`, state.bl_cruce);
    }
  }, renderAmount);
  const footer = el("tr", null, "finance-row-total");
  footer.append(directionLabel("Total", 0), ...balance.totals.map((value, index) => renderAmount(value, columns[index].total)));
  table.tFoot.replaceChildren(...(balance.rows.length ? [footer] : []));
}

function balanceIndicatorCells(groups) {
  return groups.flatMap(([profit, roa, roe]) => [
    directionAmount(profit, false),
    ...[roa, roe].map(value => visibleValue(balanceRatioText(value))),
  ]);
}

function balanceRatioText(value) {
  if (value === null || value === "NaN") return value;
  if (value === "Infinity") return "Infinito";
  if (value === "-Infinity") return "-Infinito";
  return directionPct.format(Number(value));
}

function drawBalanceIndicators(table, indicators, selection) {
  const measures = ["uNeta", "ROA", "ROE"];
  const years = new Map(indicators.years.map(year => [year, measures.length]));
  directionHeader(table, "Mes", years, indicators.years.flatMap(() => measures));
  const rows = indicators.rows.map(month => {
    const row = el("tr");
    const cells = balanceIndicatorCells(month.values);
    for (const [index, cell] of cells.entries()) {
      const yearIndex = Math.floor(index / measures.length);
      const measureIndex = index % measures.length;
      if (month.values[yearIndex][measureIndex] === null) continue;
      const year = indicators.years[yearIndex];
      balanceCrossButton(cell, measures[measureIndex] + " · " + month.label + " · " + year,
        `indicadores.${year * 100 + month.month}`, selection);
    }
    row.append(directionLabel(month.label, 0), ...cells);
    return row;
  });
  if (!rows.length) {
    const row = el("tr");
    row.append(el("td", "Sin indicadores para el periodo elegido.", "muted"));
    rows.push(row);
  }
  table.tBodies[0].replaceChildren(...rows);
}

function drawBalanceDirection(payload) {
  const selection = payload.selection.bl_cruce;
  const inPesos = isBalancePesos();
  $("balanceDirectionTitle").textContent = inPesos ? "Balance (COP)" : "Balance (millones COP)";
  drawBalanceDirectionMatrix($("balanceDirectionTable"), payload.balance, payload.columns, payload.selection, inPesos);
  drawBalanceIndicators($("balanceDirectionKpiTable"), payload.indicators, selection);
  $("clearBalanceDirectionCross").hidden = !selection;
  const source = payload.source;
  $("balanceDirectionCut").textContent = source.comparisonNote;
  showOrigin(source.report + " · " + source.company, [
    ["Asientos", source.table], ["Moneda", source.currency], ["Datos de demostración", source.readAtUtc],
    ["Movimientos hasta", source.dwhThrough], ["Escenario", source.nativePartition],
  ], [
    "El balance acumula el movimiento al último día del periodo seleccionado.",
    "uNeta se calcula para el periodo. ROA y ROE usan los saldos acumulados de activos y patrimonio.",
  ]);
}
