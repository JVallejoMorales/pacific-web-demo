"use strict";

const CENTER_BUDGET = "RPT07-P05";
const directionCenterBudget = {
  id: "RPT07-P08",
  route: "ppto-cc-direccion",
  title: "Por tipo y centro de costo",
  region: "Presupuesto por tipo y centro de costo, desplazable",
  description: "Presupuesto mensual por tipo, centro de costo y cuenta."
};
function centerViewRoute(view) {
  if (view.id === directionCenterBudget.id) return directionCenterBudget.route;
  return isUnitBudget(view) ? unitBudgetRoute : centerBudgetRoute;
}
function centerViewDescription(view) {
  if (view.id === directionCenterBudget.id) return directionCenterBudget.description;
  return isUnitBudget(view) ? "Presupuesto mensual por unidad de negocio." : "Presupuesto mensual por tipo, cargo y cuenta.";
}
const centerBudgetRoute = "ppto-concepto";
const centerBudgetPickers = new Map();
const centerBudgetExpanded = new Map();
const centerBudgetDimensions = [
  ["pc_anio", "Año"], ["pc_clase", "Clase"], ["pc_tipo", "Tipo"],
  ["pc_centro", "Centro de costo"], ["pc_udn", "UdeN"], ["pc_concepto", "Cargo o concepto"],
];
const isCenterBudgetDwh = (view = currentView) => (view?.id === CENTER_BUDGET || view?.id === directionCenterBudget.id || isUnitBudget(view)) && isDwhView(view);

function setCenterBudgetFilters(selection) {
  for (const [field, picker] of centerBudgetPickers) picker.set(selection[field] ?? catalog.centerBudgetFilters.defaults[field] ?? []);
}

function readCenterBudgetFilters() {
  const selected = Object.fromEntries([...centerBudgetPickers].map(([field, picker]) => [field, picker.values()]));
  return selected;
}

function addCenterBudgetParams(params, selection) {
  for (const [field] of centerBudgetDimensions) {
    const ids = selection[field] ?? catalog.centerBudgetFilters.defaults[field] ?? [];
    for (const id of field === "pc_anio" && !ids.length ? [0] : ids) params.append(field, id);
  }
  if (selection.pc_cruce) params.set("pc_cruce", selection.pc_cruce);
}

function readCenterBudgetLink(params, view) {
  const selection = {...catalog.centerBudgetFilters.defaults};
  for (const [field] of centerBudgetDimensions) {
    const ids = params.getAll(field).map(Number)
      .filter(id => Number.isSafeInteger(id) && (id > 0 || id === 0 && field === "pc_anio"));
    if (ids.length) selection[field] = ids.filter(Boolean);
  }
  const cross = params.get("pc_cruce");
  if ((isUnitBudget(view) ? unitBudgetCrossPattern : /^[0-9a-f]{64}(?:\.202[456])?$/).test(cross ?? "")) selection.pc_cruce = cross;
  return selection;
}

function setupCenterBudget() {
  setupDropdownFilters("centerBudgetFilters", centerBudgetDimensions, centerBudgetPickers, "pc",
    centerBudgetRoute + "-opciones", field => {
      const scope = new URLSearchParams();
      for (const [key, picker] of centerBudgetPickers) {
        if (key === field) continue;
        const ids = picker.values();
        for (const id of key === "pc_anio" && !ids.length ? [0] : ids) scope.append(key, id);
      }
      return scope.toString();
    });
  $("centerBudgetResetCross").addEventListener("click", () => centerBudgetCross(null, appliedDwh));
}

async function centerBudgetCross(id, selection) {
  const next = {...selection, pc_cruce: id && id !== selection.pc_cruce ? id : null};
  await showPeriod(HISTORY, undefined, undefined, undefined, next);
  if (id && isCenterBudgetDwh()) document.querySelector(`[data-concept-cross="${id}"]`)?.focus({preventScroll: true});
}

function centerBudgetCells(values) {
  return values.years.flatMap(year => [
    ...year.months.map(amount => payrollValue(amount)), payrollValue(year.total, false, true),
  ]);
}

function centerBudgetBody(body, nodes, selection, kind, unitBlocks) {
  const rows = [];
  const visit = (items, depth) => {
    for (const item of items) {
      const parent = item.children.length > 0;
      const expansion = currentView.id + "/" + item.id;
      const expanded = centerBudgetExpanded.get(expansion) ?? false;
      const row = el("tr", null, parent || item.subtotal ? "finance-row-subtotal" : "");
      row.dataset.centerBudgetRow = item.id;
      const caption = el("th", null, "expense-budget-label");
      caption.scope = "row";
      caption.style.setProperty("--expense-budget-depth", depth);
      if (parent) {
        const toggle = el("button", expanded ? "−" : "+", "expense-budget-expand");
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", String(expanded));
        toggle.setAttribute("aria-label", (expanded ? "Contraer " : "Expandir ") + item.label);
        toggle.addEventListener("click", () => {
          centerBudgetExpanded.set(expansion, !expanded);
          centerBudgetBody(body, nodes, selection, kind, unitBlocks);
          body.querySelector(`[data-center-budget-row="${item.id}"] .expense-budget-expand`)?.focus();
        });
        caption.append(toggle);
      }
      if (item.code && item.code !== item.label) caption.append(el("span", item.code, "center-budget-code"));
      const cross = el("button", item.label, "expense-budget-cross");
      cross.type = "button";
      cross.dataset.conceptCross = item.id;
      cross.title = "Filtrar la otra matriz";
      cross.setAttribute("aria-pressed", String(item.id === selection.pc_cruce));
      cross.addEventListener("click", () => centerBudgetCross(item.id, selection));
      caption.append(cross);
      const cells = unitBlocks ? unitBudgetCells(item.values, unitBlocks) : centerBudgetCells(item.values);
      for (const [index, cell] of cells.entries()) {
        if (cell.textContent === "—") continue;
        const group = Math.floor(index / 13);
        const column = unitBlocks?.[group];
        const period = column?.id ?? item.values.years[group].year;
        const token = item.id + "." + period;
        const amount = el("button", cell.textContent, "expense-budget-cross");
        amount.type = "button";
        amount.dataset.conceptCross = token;
        const context = column ? column.year + " · " + column.label : period;
        amount.setAttribute("aria-label", item.label + " · " + context + " · " + cell.textContent);
        amount.setAttribute("aria-pressed", String(token === selection.pc_cruce));
        amount.addEventListener("click", () => centerBudgetCross(token, selection));
        cell.replaceChildren(amount);
      }
      row.append(caption, ...cells);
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

function drawCenterBudgetTable(table, model, selection, kind, classSubtotals = true) {
  const heading = el("tr");
  const rowTitle = kind === "tipo" ? "Tipo / Cargo o concepto" : "Clase / Descripción / Cuenta";
  const left = el("th", rowTitle, "expense-budget-label");
  left.scope = "col";
  left.rowSpan = model.years.length ? 2 : 1;
  heading.append(left);
  const periods = [];
  for (const year of model.years) {
    const group = el("th", String(year));
    group.colSpan = 13;
    group.scope = "colgroup";
    heading.append(group);
    periods.push(...Array.from({length: 12}, (_, month) => monthName.format(new Date(Date.UTC(year, month, 1)))),
      "Total general");
  }
  const labels = headerCells(periods);
  for (const [index, cell] of [...labels.cells].entries()) if (index % 13 === 12) cell.classList.add("expense-budget-subtotal");
  table.tHead.replaceChildren(heading, ...(periods.length ? [labels] : []));
  const rows = kind === "clase" ? model.rows.flatMap(row => [
    ...row.children.map(group => ({...group, code: row.label})),
    ...(classSubtotals ? [{...row, label: row.label + " Total", children: [], subtotal: true}] : []),
  ]) : model.rows;
  centerBudgetBody(table.tBodies[0], rows, selection, kind);
  const footer = el("tr", null, "finance-row-total");
  const title = el("th", "Total", "expense-budget-label");
  title.scope = "row";
  title.style.setProperty("--expense-budget-depth", 0);
  footer.append(title, ...centerBudgetCells(model.totals));
  table.tFoot.replaceChildren(...(model.rows.length ? [footer] : []));
}

function drawCenterBudget(payload) {
  const {source, selection, tables} = payload;
  const unitView = isUnitBudget();
  const centerView = currentView.id === directionCenterBudget.id;
  let title = "Por tipo y cargo o concepto";
  let region = "Presupuesto por tipo y cargo o concepto, desplazable";
  if (unitView) {
    title = "Por tipo y unidad de negocio";
    region = "Presupuesto por unidad de negocio, desplazable";
  } else if (centerView) {
    title = directionCenterBudget.title;
    region = directionCenterBudget.region;
  }
  $("centerBudgetTypeTitle").textContent = title;
  $("unitBudgetColumns").hidden = true;
  $("centerBudgetTypeTable").closest("[role=region]").setAttribute("aria-label", region);
  if (unitView) drawUnitBudgetTable(tables.tipo, selection);
  else drawCenterBudgetTable($("centerBudgetTypeTable"), tables.tipo, selection, "tipo");
  drawCenterBudgetTable($("centerBudgetClassTable"), tables.clase, selection, "clase", !unitView && !centerView);
  $("centerBudgetResetCross").hidden = !selection.pc_cruce;
  const local = time => new Date(time).toLocaleString("es-CO", {timeZone: "America/Bogota"});
  $("centerBudgetCut").textContent = `Lectura del presupuesto del ${local(source.readAtUtc)} · COP · Datos de demostración`;
  showOrigin(source.report + " · " + source.company, [
    ["Presupuesto", source.table], ["Etiquetas de cuentas", source.dimension],
    ["Fecha de preparación", local(source.readAtUtc)], ["Origen", source.nativePartition],
  ], ["El total general suma los doce meses de cada año."]);
  $("financeAnnounce").textContent = currentView.name + ". Datos actualizados.";
}
