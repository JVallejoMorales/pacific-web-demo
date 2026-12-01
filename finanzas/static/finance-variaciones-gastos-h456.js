"use strict";

const EXPENSE_BUDGET = "RPT07-P09";
const EXPENSE_BUDGET_LY = "RPT07-P10";
const expenseBudgetLyRoute = "variaciones-auxiliar2-direccion";
const isExpenseBudgetLy = (view = currentView) => view?.id === EXPENSE_BUDGET_LY;
const expenseBudgetRouteFor = (view = currentView) => expenseBudgetRoutes.get(view?.id);
const expenseBudgetRoute = "variaciones-auxiliar-direccion";
const expenseBudgetRoutes = new Map([
  [EXPENSE_BUDGET, expenseBudgetRoute],
  [EXPENSE_BUDGET_LY, expenseBudgetLyRoute],
  ["RPT07-P11", "variaciones-cc-direccion"],
  ["RPT07-P12", "variaciones-ccdesc-direccion"],
  ["RPT07-P13", "variaciones-un-direccion"],
]);
const isExpenseBudgetUnit = (id = currentView?.id) => id === "RPT07-P13";
const expenseBudgetDimensions = [
  ["eg_periodo", "Año, trimestre y mes"], ["eg_cuenta", "Clase y cuenta"],
  ["eg_tipo", "Tipo"], ["eg_centro", "Centro de costo"], ["eg_udn", "UdeN"],
];
const expenseBudgetPickers = new Map();
const expenseBudgetLayout = ["eg_columnas_tipo", "eg_columnas_clase", "eg_mes_unidad", "eg_cruce_clase", "eg_cruce_tipo"];
const expenseBudgetMeasures = ["Presupuestado", "Ejecutado", "Variaciones"];
const isExpenseBudgetDwh = (view = currentView) => expenseBudgetRoutes.has(view?.id) && isDwhView(view);

function setExpenseBudgetFilters(selection) {
  const unitColumn = $("eg_columnas_tipo").querySelector('option[value="unidad"]');
  unitColumn.hidden = isExpenseBudgetUnit();
  unitColumn.disabled = isExpenseBudgetUnit();
  const defaults = catalog.auxiliaryBudgetFilters.defaults;
  for (const [key, picker] of expenseBudgetPickers) picker.set(selection[key] ?? defaults[key] ?? []);
  for (const kind of ["tipo", "clase"]) {
    const field = "eg_columnas_" + kind;
    $(field).value = selection[field] ?? defaults[field];
  }
}

function readExpenseBudgetFilters() {
  const picks = Object.fromEntries([...expenseBudgetPickers].map(([field, picker]) => [field, picker.values()]));
  return {...picks, ...Object.fromEntries(expenseBudgetLayout.map(field => [field, appliedDwh[field]]))};
}

function addExpenseBudgetParams(query, selection) {
  const defaults = catalog.auxiliaryBudgetFilters.defaults;
  for (const [field] of expenseBudgetDimensions) {
    const ids = selection[field] ?? defaults[field] ?? [];
    const values = field === "eg_periodo" && !ids.length ? [0] : ids;
    for (const id of values) query.append(field, id);
  }
  for (const field of expenseBudgetLayout) {
    const value = selection[field] ?? defaults[field];
    if (value) query.set(field, value);
  }
}

function readExpenseBudgetLink(params) {
  const defaults = catalog.auxiliaryBudgetFilters.defaults;
  const selection = {...defaults};
  for (const [field] of expenseBudgetDimensions) {
    const ids = params.getAll(field).map(Number).filter(id => Number.isSafeInteger(id) && id >= 0);
    if (ids.length) selection[field] = field === "eg_periodo" && ids.length === 1 && ids[0] === 0 ? [] : ids.filter(Boolean);
  }
  const valid = ["anio", "trimestre", "mes"];
  for (const kind of ["tipo", "clase"]) {
    const field = "eg_columnas_" + kind;
    const value = params.get(field);
    if (valid.includes(value) || (kind === "tipo" && value === "unidad" && !isExpenseBudgetUnit(params.get("vista")))) selection[field] = value;
  }
  const month = params.get("eg_mes_unidad");
  if (month && /^\d{4}-\d{2}$/.test(month)) selection.eg_mes_unidad = month;
  for (const kind of ["tipo", "clase"]) {
    const field = "eg_cruce_" + kind;
    const id = params.get(field);
    if (id && /^[0-9a-f]{64}$/.test(id)) selection[field] = id;
  }
  return selection;
}

function expenseBudgetLayoutChange(field, value) {
  const selection = {...appliedDwh, [field]: value};
  return showPeriod(HISTORY, undefined, undefined, undefined, selection);
}

function crossExpenseBudget(kind, id, state) {
  const field = "eg_cruce_" + kind;
  const value = state.selection[field] === id ? null : id;
  const selection = {...state.selection,
    eg_cruce_tipo: null, eg_cruce_clase: null, [field]: value};
  return showPeriod(HISTORY, undefined, undefined, undefined, selection);
}

function expenseBudgetCells(values, columns, measureCount) {
  return values.flatMap((group, index) => (group ?? Array(measureCount).fill(null)).map((value, measure) => {
    const format = measureCount === 4 && measure === 0 ? detailTwoDecimals : detailInteger;
    const cell = visibleValue(detailMoney(value, format));
    if (value !== null) cell.title = detailMoney(value, detailTwoDecimals) + " COP";
    if (columns[index].subtotal) cell.classList.add("expense-budget-subtotal");
    return cell;
  }));
}

function expenseBudgetRow(item, kind, depth, state, columns) {
  const row = el("tr", null, depth === 0 ? "finance-row-subtotal" : "");
  row.dataset.depth = depth;
  const label = el("th", null, "expense-budget-label");
  label.scope = "row";
  label.style.setProperty("--expense-budget-depth", depth);
  if (item.expandable) {
    const toggle = el("button", "+", "expense-budget-expand");
    toggle.type = "button";
    toggle.setAttribute("aria-label", "Expandir " + item.label);
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => toggleExpenseBudget(row, toggle, item, kind, depth, state, columns));
    label.append(toggle);
  }
  if (item.cross) {
    const select = el("button", item.label, "expense-budget-cross");
    select.type = "button";
    select.title = "Filtrar la otra matriz";
    select.setAttribute("aria-pressed", String(state.selection["eg_cruce_" + kind] === item.cross));
    select.addEventListener("click", () => crossExpenseBudget(kind, item.cross, state));
    label.append(select);
  } else {
    label.append(document.createTextNode(item.label));
  }
  row.append(label, ...expenseBudgetCells(item.values, columns, state.measureCount));
  return row;
}

async function toggleExpenseBudget(row, button, item, kind, depth, state, columns) {
  if (button.getAttribute("aria-expanded") === "true") {
    let next = row.nextElementSibling;
    while (next && Number(next.dataset.depth) > depth) {
      const remove = next;
      next = next.nextElementSibling;
      remove.remove();
    }
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Expandir " + item.label);
    button.textContent = "+";
    return;
  }
  const status = $("expenseBudgetDrillStatus");
  status.textContent = "";
  button.disabled = true;
  try {
    const query = new URLSearchParams({period: HISTORY, matriz: kind, padre: item.id});
    addExpenseBudgetParams(query, state.selection);
    const payload = await getJson("/api/finance/v1/" + expenseBudgetRouteFor() + "?" + query);
    if (!row.isConnected || requestNumber !== state.request) return;
    if (payload.source.instance !== state.instance) throw new Error("Cambió el corte.");
    row.after(...payload.rows.map(child => expenseBudgetRow(child, kind, depth + 1, state, columns)));
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-label", "Contraer " + item.label);
    button.textContent = "−";
  } catch {
    if (requestNumber === state.request) status.textContent = "No se pudo abrir el detalle. Vuelve a intentarlo.";
  } finally {
    button.disabled = false;
  }
}

function drawExpenseBudgetMatrix(table, model, kind, state) {
  const {columns, rows, totals} = model;
  const withLastYear = kind === "tipo" && isExpenseBudgetLy();
  const measures = withLastYear ? ["EjecutadoLy", ...expenseBudgetMeasures] : expenseBudgetMeasures;
  const gridState = {...state, measureCount: measures.length};
  const header = headerCells([kind === "tipo" ? (withLastYear ? "Gastos" : "Tipo") : "Clase"]);
  header.cells[0].rowSpan = columns.length ? 2 : 1;
  for (const column of columns) {
    const cell = el("th", column.label, column.subtotal ? "expense-budget-subtotal" : "");
    cell.scope = "colgroup";
    cell.colSpan = measures.length;
    header.append(cell);
  }
  const values = headerCells(columns.flatMap(() => measures));
  table.tHead.replaceChildren(...(columns.length ? [header, values] : [header]));
  table.tBodies[0].replaceChildren(...rows.map(row => expenseBudgetRow(row, kind, 0, gridState, columns)));
  table.tFoot.replaceChildren();
  if (!rows.length) {
    const empty = el("tr");
    empty.append(el("td", "Sin movimientos para la selección.", "muted"));
    table.tBodies[0].append(empty);
    return;
  }
  const footer = el("tr", null, "finance-row-total");
  const label = el("th", "Total");
  label.scope = "row";
  footer.append(label, ...expenseBudgetCells(totals, columns, measures.length));
  table.tFoot.append(footer);
}

function drawExpenseBudget(payload) {
  const {selection, source, tables, months} = payload;
  const state = {selection, instance: source.instance, request: requestNumber};
  $("expenseBudgetDrillStatus").textContent = "";
  let typeTitle = isExpenseBudgetLy() ? "Presupuesto, ejecución y LY por Gastos" : "Presupuesto y ejecución por tipo y centro de costo";
  if (isExpenseBudgetUnit()) typeTitle = "Presupuesto y ejecución por tipo y unidad de negocio";
  $("expenseBudgetTypeTitle").textContent = typeTitle;
  $("expenseBudgetTypeTable").closest("[role=region]").setAttribute("aria-label", typeTitle + ", desplazable");
  drawExpenseBudgetMatrix($("expenseBudgetTypeTable"), tables.tipo, "tipo", state);
  if (isExpenseBudgetLy()) {
    $("expenseBudgetTypeTable").querySelector('button[aria-label="Expandir 01. Administración"]')?.click();
  }
  const classTitle = isExpenseBudgetUnit() ? "Presupuesto y ejecución por clase y unidad de negocio" : "Presupuesto y ejecución por clase y cuenta";
  $("expenseBudgetClassTitle").textContent = classTitle;
  $("expenseBudgetClassTable").closest("[role=region]").setAttribute("aria-label", classTitle + ", desplazable");
  drawExpenseBudgetMatrix($("expenseBudgetClassTable"), tables.clase, "clase", state);
  const unitMonth = $("eg_mes_unidad");
  unitMonth.replaceChildren(...months.map(month => new Option(month.label, month.id)));
  unitMonth.value = selection.eg_mes_unidad ?? "";
  $("expenseBudgetUnitPeriod").hidden = selection.eg_columnas_tipo !== "unidad";
  $("expenseBudgetCrossReset").hidden = !selection.eg_cruce_tipo && !selection.eg_cruce_clase;
  const localTime = time => new Date(time).toLocaleString("es-CO", {timeZone: "America/Bogota"});
  $("expenseBudgetCut").textContent = "Datos de demostración · " + localTime(source.readAtUtc) + " · COP";
  const comparisonNote = source.comparisonNote;
  $("expenseBudgetDifference").hidden = !comparisonNote;
  $("expenseBudgetDifference").textContent = comparisonNote ?? "";
  showOrigin(source.report + " · " + source.company, [
    ["Presupuesto", "Presupuesto ficticio"], ["Ejecución", "Asientos ficticios"],
    ["Etiquetas de cuentas", "Cuentas ficticias"],
    ["Fecha de preparación", localTime(source.budgetAtUtc) + " · " + localTime(source.actualAtUtc)],
  ], ["Variaciones = Presupuestado menos Ejecutado. Las matrices conservan las claves de ambas fuentes."]);
  $("financeAnnounce").textContent = "Variaciones. Datos actualizados.";
}

function setupExpenseBudget() {
  setupDropdownFilters("expenseBudgetFilters", expenseBudgetDimensions, expenseBudgetPickers, "eg",
    expenseBudgetRoute + "-opciones", field => {
      const query = new URLSearchParams();
      addExpenseBudgetParams(query, readExpenseBudgetFilters());
      query.delete(field);
      return query.toString();
    });
  for (const field of ["eg_columnas_tipo", "eg_columnas_clase", "eg_mes_unidad"]) {
    $(field).addEventListener("change", event => expenseBudgetLayoutChange(field, event.currentTarget.value));
  }
  $("expenseBudgetCrossReset").addEventListener("click", () => showPeriod(HISTORY, undefined, undefined, undefined,
    {...appliedDwh, eg_cruce_tipo: null, eg_cruce_clase: null}));
}
