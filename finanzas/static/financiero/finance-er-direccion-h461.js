"use strict";

const DIRECTION_ER = "RPT07-P01";
const directionRoute = "er-direccion";
const directionPickers = new Map();
const directionExpanded = new Map();
const directionDimensions = [
  ["di_periodo", "Año, trimestre y mes"], ["di_pyg", "Grupo PyG, clase y descripción"],
  ["di_udn", "UdeN"], ["di_costo", "Centro de costo"],
];
const directionIndicators = ["M. Bruto", "Ut. Operacional", "M. Operacional", "EBITDA (Mill)", "M. EBITDA", "Margen Neto", "YoY (Ventas)"];
const directionPct = new Intl.NumberFormat("es-CO", {style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2});
const directionExact = new Intl.NumberFormat("es-CO", {minimumFractionDigits: 4, maximumFractionDigits: 4});
const isDirectionDwh = (view = currentView) => view?.id === DIRECTION_ER && isDwhView(view);

function setDirectionFilters(selection) {
  const initial = catalog.directionFilters.defaults;
  for (const [field, picker] of directionPickers) picker.set(selection[field] ?? initial[field] ?? []);
  $("di_columnas").value = selection.di_columnas ?? initial.di_columnas;
}

function readDirectionFilters() {
  const selected = Object.fromEntries([...directionPickers].map(([field, picker]) => [field, picker.values()]));
  return {...selected, di_columnas: $("di_columnas").value};
}

function addDirectionParams(query, selection) {
  const initial = catalog.directionFilters.defaults;
  for (const [key] of directionDimensions) {
    const ids = selection[key] ?? initial[key] ?? [];
    for (const id of key === "di_periodo" && ids.length === 0 ? [0] : ids) query.append(key, id);
  }
  query.set("di_columnas", selection.di_columnas ?? initial.di_columnas);
}

function readDirectionLink(params) {
  const selected = {...catalog.directionFilters.defaults};
  for (const [key] of directionDimensions) {
    const ids = params.getAll(key).map(Number).filter(id => Number.isSafeInteger(id) && id >= 0);
    if (ids.length) selected[key] = ids.filter(Boolean);
  }
  const mode = params.get("di_columnas");
  if (["anio", "trimestre", "mes"].includes(mode)) selected.di_columnas = mode;
  return selected;
}

function setupDirection() {
  setupDropdownFilters("directionFilters", directionDimensions, directionPickers, "di", directionRoute + "-opciones", field => {
    const query = new URLSearchParams();
    addDirectionParams(query, readDirectionFilters());
    query.delete("di_columnas");
    query.delete(field);
    return query.toString();
  });
}

function directionAmount(value, milli, total = false) {
  const cell = visibleValue(detailMoney(value, detailInteger));
  if (value !== null) cell.title = detailMoney(value, milli ? directionExact : detailTwoDecimals) + (milli ? " millones COP" : " COP");
  if (total) cell.classList.add("expense-budget-subtotal");
  return cell;
}

function directionHeader(table, rowLabel, years, columns) {
  const titles = el("tr");
  const label = el("th", rowLabel, "expense-budget-label");
  label.rowSpan = years.size ? 2 : 1;
  label.scope = "col";
  titles.append(label);
  for (const [year, width] of years) {
    const group = el("th", String(year));
    group.scope = "colgroup";
    group.colSpan = width;
    titles.append(group);
  }
  table.tHead.replaceChildren(titles, ...(columns.length ? [headerCells(columns)] : []));
}

function directionLabel(text, depth) {
  const node = el("th", text, "expense-budget-label");
  node.scope = "row";
  node.style.setProperty("--expense-budget-depth", depth);
  return node;
}

function directionBody(table, nodes, columns, milli) {
  const output = [];
  const visit = (items, depth) => {
    for (const item of items) {
      const parent = item.children.length > 0;
      const open = directionExpanded.get(item.id) ?? (milli && depth < 2);
      const row = el("tr", null, parent ? "finance-row-subtotal" : "");
      row.dataset.directionRow = item.id;
      const caption = directionLabel(null, depth);
      if (parent) {
        const button = el("button", open ? "−" : "+", "expense-budget-expand");
        button.type = "button";
        button.setAttribute("aria-expanded", String(open));
        button.setAttribute("aria-label", (open ? "Contraer " : "Expandir ") + item.label);
        button.addEventListener("click", () => {
          directionExpanded.set(item.id, !open);
          directionBody(table, nodes, columns, milli);
          table.querySelector(`[data-direction-row="${item.id}"] button`)?.focus();
        });
        caption.append(button);
      }
      caption.append(document.createTextNode(item.label));
      row.append(caption, ...item.values.map((value, index) => directionAmount(value, milli, columns[index].total)));
      output.push(row);
      if (parent && open) visit(item.children, depth + 1);
    }
  };
  visit(nodes, 0);
  if (!output.length) {
    const empty = el("tr");
    empty.append(el("td", "Sin registros para los filtros elegidos.", "muted"));
    output.push(empty);
  }
  table.tBodies[0].replaceChildren(...output);
}

function drawDirectionMatrix(table, model, columns, milli) {
  const years = new Map();
  for (const {year} of columns) years.set(year, (years.get(year) ?? 0) + 1);
  directionHeader(table, milli ? "Utilidad / Grupo / Auxiliar" : "Ajuste / Auxiliar", years, columns.map(col => col.label));
  directionBody(table, model.rows, columns, milli);
  const footer = el("tr", null, "finance-row-total");
  footer.append(directionLabel("Total", 0), ...model.totals.map((value, index) => directionAmount(value, milli, columns[index].total)));
  table.tFoot.replaceChildren(...(model.rows.length ? [footer] : []));
}

function directionKpiCells(groups) {
  return groups.flatMap(group => directionIndicators.map((_, index) => {
    const value = group[index] ?? null;
    return index === 1 || index === 3 ? directionAmount(value, index === 3)
      : visibleValue(value === null ? null : directionPct.format(Number(value)));
  }));
}

function drawDirectionKpis(table, model) {
  const groups = new Map(model.years.map(year => [year, directionIndicators.length]));
  directionHeader(table, "Mes", groups, model.years.flatMap(() => directionIndicators));
  const rows = model.rows.map(month => {
    const line = el("tr");
    line.append(directionLabel(month.label, 0), ...directionKpiCells(month.values));
    return line;
  });
  if (!rows.length) {
    const empty = el("tr");
    empty.append(el("td", "Sin registros para los filtros elegidos.", "muted"));
    rows.push(empty);
  }
  const footer = el("tr", null, "finance-row-total");
  footer.append(directionLabel("Total", 0), ...directionKpiCells(model.totals));
  table.tBodies[0].replaceChildren(...rows);
  table.tFoot.replaceChildren(...(model.rows.length ? [footer] : []));
}

function drawDirection(payload) {
  const {source, columns, er, adjustments, indicators} = payload;
  drawDirectionMatrix($("directionErTable"), er, columns, true);
  drawDirectionMatrix($("directionAdjustmentsTable"), adjustments, columns, false);
  drawDirectionKpis($("directionKpiTable"), indicators);
  $("directionCut").textContent = source.comparisonNote;
  showOrigin(source.report + " · " + source.company, [
    ["Asientos", source.table], ["Etiquetas", source.dimension], ["Presupuesto", source.budgetTable || "Claves mensuales de Ppto CC en memoria"],
    ["Asientos hasta", displayDate(source.dwhThrough)], ["Corte de ejemplo", displayDate(source.nativeThrough)],
  ], ["El estado de resultados se expresa en millones. La tabla de ajustes conserva los importes en pesos."]);
  $("financeAnnounce").textContent = "Estado de resultados de Dirección. Datos actualizados.";
}
