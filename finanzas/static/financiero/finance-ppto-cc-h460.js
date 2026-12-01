"use strict";

const CENTER_BUDGET = "RPT05-P04";
const centerBudgetRoute = "ppto-cc";
const centerBudgetPickers = new Map();
const centerBudgetExpanded = new Map();
const centerBudgetDimensions = [
  ["pc_anio", "Año"], ["pc_clase", "Clase"], ["pc_tipo", "Tipo"],
  ["pc_centro", "Centro de costo"], ["pc_udn", "UdeN"], ["pc_concepto", "Cargo o concepto"],
];
const isCenterBudgetDwh = (view = currentView) => view?.id === CENTER_BUDGET && isDwhView(view);

function setCenterBudgetFilters(selection) {
  for (const [field, picker] of centerBudgetPickers) picker.set(selection[field] ?? []);
}

function readCenterBudgetFilters() {
  const selected = Object.fromEntries([...centerBudgetPickers].map(([field, picker]) => [field, picker.values()]));
  return {...selected, pc_cruce: appliedDwh.pc_cruce};
}

function addCenterBudgetParams(params, selection) {
  for (const [field] of centerBudgetDimensions) {
    for (const id of selection[field] ?? []) params.append(field, id);
  }
  if (selection.pc_cruce) params.set("pc_cruce", selection.pc_cruce);
}

function readCenterBudgetLink(params) {
  const selection = Object.fromEntries(centerBudgetDimensions.map(([field]) => [field,
    params.getAll(field).map(Number).filter(id => Number.isSafeInteger(id) && id > 0),
  ]));
  const cross = params.get("pc_cruce");
  if (/^[0-9a-f]{64}$/.test(cross ?? "")) selection.pc_cruce = cross;
  return selection;
}

function setupCenterBudget() {
  setupDropdownFilters("centerBudgetFilters", centerBudgetDimensions, centerBudgetPickers, "pc",
    centerBudgetRoute + "-opciones", field => {
      const scope = new URLSearchParams();
      for (const [key, picker] of centerBudgetPickers) {
        if (key !== field) for (const id of picker.values()) scope.append(key, id);
      }
      return scope.toString();
    });
  $("centerBudgetResetCross").addEventListener("click", () => centerBudgetCross(null, appliedDwh));
}

async function centerBudgetCross(id, selection) {
  const next = {...selection, pc_cruce: id && id !== selection.pc_cruce ? id : null};
  await showPeriod(HISTORY, undefined, undefined, undefined, next);
  if (id && isCenterBudgetDwh()) document.querySelector(`[data-center-budget-row="${id}"] .expense-budget-cross`)?.focus();
}

function centerBudgetCells(values) {
  return values.years.flatMap(year => [
    ...year.months.map(amount => payrollValue(amount)), payrollValue(year.total, false, true),
  ]);
}

function centerBudgetBody(body, nodes, selection, kind) {
  const rows = [];
  const visit = (items, depth, parentLabel = "") => {
    for (const item of items) {
      const parent = item.children.length > 0;
      const opening = kind === "tipo" && (depth === 0 && item.label === "Costos" ||
        depth === 1 && parentLabel === "Costos");
      const expanded = centerBudgetExpanded.get(item.id) ?? opening;
      const row = el("tr", null, parent ? "finance-row-subtotal" : "");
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
          centerBudgetExpanded.set(item.id, !expanded);
          centerBudgetBody(body, nodes, selection, kind);
          body.querySelector(`[data-center-budget-row="${item.id}"] .expense-budget-expand`)?.focus();
        });
        caption.append(toggle);
      }
      if (item.code && item.code !== item.label) caption.append(el("span", item.code, "center-budget-code"));
      const cross = el("button", item.label, "expense-budget-cross");
      cross.type = "button";
      cross.title = "Filtrar la otra matriz";
      cross.setAttribute("aria-pressed", String(item.id === selection.pc_cruce));
      cross.addEventListener("click", () => centerBudgetCross(item.id, selection));
      caption.append(cross);
      row.append(caption, ...centerBudgetCells(item.values));
      rows.push(row);
      if (parent && expanded) visit(item.children, depth + 1, item.label);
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

function drawCenterBudgetTable(table, model, selection, kind) {
  const heading = el("tr");
  const rowTitle = kind === "tipo" ? "Tipo / Centro / Cargo" : "Clase / Descripción / Cuenta";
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
  const rows = kind === "clase" ? model.rows.flatMap(row => row.children.map(group => ({...group, code: row.label}))) : model.rows;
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
  drawCenterBudgetTable($("centerBudgetTypeTable"), tables.tipo, selection, "tipo");
  drawCenterBudgetTable($("centerBudgetClassTable"), tables.clase, selection, "clase");
  $("centerBudgetResetCross").hidden = !selection.pc_cruce;
  const local = time => new Date(time).toLocaleString("es-CO", {timeZone: "America/Bogota"});
  $("centerBudgetCut").textContent = `Lectura del presupuesto del ${local(source.readAtUtc)} · COP · Datos de demostración`;
  showOrigin(source.report + " · " + source.company, [
    ["Presupuesto", source.table], ["Etiquetas de cuentas", source.dimension],
    ["Fecha de preparación", local(source.readAtUtc)], ["Origen", local(source.nativeImportAtUtc)],
  ], ["El total general suma los doce meses de cada año."]);
  $("financeAnnounce").textContent = "Presupuesto por centro de costo. Datos actualizados.";
}
