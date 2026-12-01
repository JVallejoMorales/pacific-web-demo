"use strict";

const PAYROLL_BUDGET = "RPT07-P06";
const payrollBudgetRoute = "presupuesto-nomina-direccion";
const payrollBudgetPickers = new Map();
const payrollExpanded = new Map();
const payrollBudgetDimensions = [
  ["nm_anio", "Año"], ["nm_clase", "Clase"], ["nm_tipo", "Tipo"],
  ["nm_centro", "Centro de costo"], ["nm_udn", "UdeN"], ["nm_concepto", "Cargo o concepto"],
];
const isPayrollBudgetDwh = (view = currentView) => view?.id === PAYROLL_BUDGET && isDwhView(view);

function setPayrollBudgetFilters(selection) {
  const defaults = catalog.payrollBudgetFilters.defaults;
  for (const [field, picker] of payrollBudgetPickers) picker.set(selection[field] ?? defaults[field] ?? []);
}

function readPayrollBudgetFilters() {
  const selected = Object.fromEntries([...payrollBudgetPickers].map(([field, picker]) => [field, picker.values()]));
  return {...selected, nm_cruce: appliedDwh.nm_cruce};
}

function addPayrollBudgetParams(params, selection) {
  for (const [field] of payrollBudgetDimensions) {
    const ids = selection[field] ?? catalog.payrollBudgetFilters.defaults[field] ?? [];
    for (const id of field === "nm_anio" && ids.length === 0 ? [0] : ids) params.append(field, id);
  }
  if (selection.nm_cruce) params.set("nm_cruce", selection.nm_cruce);
}

function readPayrollBudgetLink(params) {
  const selected = {...catalog.payrollBudgetFilters.defaults};
  for (const [field] of payrollBudgetDimensions) {
    const ids = params.getAll(field).map(Number).filter(id => Number.isSafeInteger(id) && id >= 0);
    if (ids.length) selected[field] = ids.filter(Boolean);
  }
  const cross = params.get("nm_cruce");
  if (/^[0-9a-f]{64}(?:\.202[45])?$/.test(cross ?? "")) selected.nm_cruce = cross;
  return selected;
}

function setupPayrollBudget() {
  setupDropdownFilters("payrollBudgetFilters", payrollBudgetDimensions, payrollBudgetPickers, "nm",
    payrollBudgetRoute + "-opciones", field => {
      const scope = new URLSearchParams();
      const selection = Object.fromEntries([...payrollBudgetPickers].map(([key, picker]) => [key, picker.values()]));
      addPayrollBudgetParams(scope, selection);
      scope.delete(field);
      return scope.toString();
    });
  $("payrollBudgetResetCross").addEventListener("click", () => payrollCross(null, appliedDwh));
}

async function payrollCross(id, selection) {
  const next = {...selection, nm_cruce: id && selection.nm_cruce !== id ? id : null};
  await showPeriod(HISTORY, undefined, undefined, undefined, next);
  if (id && isPayrollBudgetDwh()) document.querySelector(`[data-payroll-cross="${id}"]`)?.focus({preventScroll: true});
}

function payrollValue(value, quantity = false, total = false) {
  const formatted = quantity && value !== null ? detailInteger.format(value) : detailMoney(value, detailInteger);
  const cell = visibleValue(formatted);
  if (quantity) cell.classList.add("payroll-quantity");
  if (total) cell.classList.add("expense-budget-subtotal");
  if (value !== null && !quantity) cell.title = detailMoney(value, detailTwoDecimals) + " COP";
  return cell;
}

function payrollCells(values, quantities, item, selection) {
  return values.years.flatMap(year => {
    const interactiveCell = (value, quantity, total = false) => {
      const cell = payrollValue(value, quantity, total);
      if (!item || value === null) return cell;
      const token = item.id + "." + year.year;
      const amount = el("button", cell.textContent, "expense-budget-cross");
      amount.type = "button";
      amount.dataset.payrollCross = token;
      const measure = quantity ? "Cantidad" : "Presupuesto";
      amount.setAttribute("aria-label", [item.label, year.year, measure, cell.textContent].join(" · "));
      amount.setAttribute("aria-pressed", String(selection.nm_cruce === token));
      amount.addEventListener("click", () => payrollCross(token, selection));
      cell.replaceChildren(amount);
      return cell;
    };
    const cells = year.months.map((value, index) => interactiveCell(value, quantities && index % 2 === 0));
    return [...cells, interactiveCell(year.total, false, true)];
  });
}

function payrollHeaders(table, years, quantities) {
  const height = 2 + Number(quantities);
  const first = el("tr");
  const monthRow = el("tr");
  const names = el("th", quantities ? "Clase / Centro / Cargo" : "Clase / Descripción / Cuenta", "expense-budget-label");
  names.scope = "col";
  names.rowSpan = height;
  first.append(names);
  const unitRow = el("tr");
  const addHeader = (row, text, width = 1, rows = 1, total = false) => {
    const header = el("th", text, total ? "expense-budget-subtotal" : "");
    header.scope = width > 1 ? "colgroup" : "col";
    header.colSpan = width;
    header.rowSpan = rows;
    row.append(header);
  };
  for (const year of years) {
    addHeader(first, String(year), (quantities ? 24 : 12) + 1);
    for (let month = 0; month < 12; month++) {
      const name = monthName.format(new Date(Date.UTC(year, month, 1)));
      addHeader(monthRow, name, quantities ? 2 : 1);
      if (quantities) {
        addHeader(unitRow, "Cant.");
        addHeader(unitRow, "Presupuesto");
      }
    }
    addHeader(monthRow, "Total general", 1, quantities ? 2 : 1, true);
  }
  table.tHead.replaceChildren(first, monthRow, ...(quantities ? [unitRow] : []));
}

function payrollBody(body, nodes, quantities, selection) {
  const rows = [];
  const visit = (items, depth) => {
    for (const item of items) {
      const parent = item.children.length > 0;
      const expanded = payrollExpanded.get(item.id) ?? quantities;
      const row = el("tr", null, parent || item.subtotal ? "finance-row-subtotal" : "");
      row.dataset.payrollRow = item.id;
      const label = el("th", null, "expense-budget-label");
      label.scope = "row";
      label.style.setProperty("--expense-budget-depth", depth);
      if (parent) {
        const expand = el("button", expanded ? "−" : "+", "expense-budget-expand");
        expand.type = "button";
        expand.setAttribute("aria-expanded", String(expanded));
        expand.setAttribute("aria-label", (expanded ? "Contraer " : "Expandir ") + item.label);
        expand.addEventListener("click", () => {
          payrollExpanded.set(item.id, !expanded);
          payrollBody(body, nodes, quantities, selection);
          body.querySelector(`[data-payroll-row="${item.id}"] .expense-budget-expand`)?.focus();
        });
        label.append(expand);
      }
      const cross = el("button", item.label, "expense-budget-cross");
      cross.type = "button";
      cross.dataset.payrollCross = item.id;
      cross.title = "Filtrar la otra matriz";
      cross.setAttribute("aria-pressed", String(selection.nm_cruce === item.id));
      cross.addEventListener("click", () => payrollCross(item.id, selection));
      if (item.code && item.code !== item.label) label.append(el("span", item.code + " ", "muted"));
      label.append(cross);
      row.append(label, ...payrollCells(item.values, quantities, item, selection));
      rows.push(row);
      if (parent && expanded) visit(item.children, depth + 1);
    }
  };
  visit(nodes, 0);
  if (!rows.length) {
    const empty = el("tr");
    empty.append(el("td", "Sin registros para los filtros elegidos.", "muted"));
    rows.push(empty);
  }
  body.replaceChildren(...rows);
}

function drawPayrollTable(table, model, years, selection, quantities) {
  payrollHeaders(table, years, quantities);
  const rows = quantities ? model.rows : model.rows.flatMap(row => [
    ...row.children.map(group => ({...group, code: row.label})),
    {...row, label: row.label + " Total", children: [], subtotal: true},
  ]);
  payrollBody(table.tBodies[0], rows, quantities, selection);
  const total = el("tr", null, "finance-row-total");
  const title = el("th", "Total", "expense-budget-label");
  title.scope = "row";
  title.style.setProperty("--expense-budget-depth", 0);
  total.append(title, ...payrollCells(model.totals, quantities));
  table.tFoot.replaceChildren(...(model.rows.length ? [total] : []));
}

function drawPayrollBudget(payload) {
  const {source, selection, tables, years} = payload;
  drawPayrollTable($("payrollMonthlyTable"), tables.mensual, tables.mensual.years ?? years, selection, true);
  drawPayrollTable($("payrollAccountTable"), tables.cuenta, tables.cuenta.years ?? years, selection, false);
  $("payrollBudgetResetCross").hidden = !selection.nm_cruce;
  const local = time => new Date(time).toLocaleString("es-CO", {timeZone: "America/Bogota"});
  $("payrollBudgetCut").textContent = `Lectura del presupuesto del ${local(source.readAtUtc)} · COP · Datos de demostración`;
  showOrigin(source.report + " · " + source.company, [
    ["Presupuesto", source.table], ["Etiquetas de cuentas", "PUC en memoria"],
    ["Fecha de preparación", local(source.readAtUtc)], ["Origen", source.nativePartition],
  ], ["Gastos de personal de 2024 y 2025. Las dos matrices comparten los filtros."]);
  $("financeAnnounce").textContent = "Presupuesto de nómina. Datos actualizados.";
}
