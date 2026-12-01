"use strict";

const CXP = "RPT06-P16";
const cxpDimensions = [
  ["cxp_clase", "Clase"], ["cxp_tipo", "Tipo"], ["cxp_auxiliar", "Auxiliar"],
  ["cxp_proveedor", "Proveedor"], ["cxp_vencido", "Vencido"], ["cxp_edad", "Edades"]
];
const cxpPickers = new Map();
const isCxpDwh = (view = currentView) => view?.id === CXP && isDwhView(view);
let cxpMatrix;

function setCxpFilters(selection) {
  const {bounds, defaults} = catalog.cxpFilters;
  for (const [id, key] of [["dwhDateFrom", "desde"], ["dwhDateTo", "hasta"]]) {
    const input = $(id);
    input.min = bounds[0];
    input.max = bounds[1];
    input.value = selection[key] || defaults[key];
  }
  $("cxpMoneda").value = selection.cxp_moneda || defaults.cxp_moneda;
  for (const [key, picker] of cxpPickers) picker.set(selection[key] || []);
}

function readCxpFilters() {
  return {
    desde: $("dwhDateFrom").value, hasta: $("dwhDateTo").value, cxp_moneda: $("cxpMoneda").value,
    ...Object.fromEntries([...cxpPickers].map(([key, picker]) => [key, picker.values()]))
  };
}

function addCxpParams(query, selection) {
  for (const key of ["desde", "hasta", "cxp_moneda"]) {
    if (selection[key]) query.set(key, selection[key]);
  }
  for (const [key] of cxpDimensions) {
    for (const id of selection[key] || []) query.append(key, id);
  }
}

function readCxpLink(params) {
  const selection = {...catalog.cxpFilters.defaults};
  const [first, last] = catalog.cxpFilters.bounds;
  for (const key of ["desde", "hasta"]) {
    const value = params.get(key);
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= first && value <= last) selection[key] = value;
  }
  if (selection.desde > selection.hasta) return catalog.cxpFilters.defaults;
  const currency = params.get("cxp_moneda");
  if (["COP", "USD"].includes(currency)) selection.cxp_moneda = currency;
  for (const [key] of cxpDimensions) {
    const ids = params.getAll(key).map(Number).filter(id => Number.isSafeInteger(id) && id > 0);
    if (ids.length) selection[key] = [...new Set(ids)];
  }
  return selection;
}

function drawCxp(payload) {
  cxpMatrix = {payload, children: new Map(), open: new Set()};
  const source = payload.source;
  const from = displayDate(payload.selection.desde);
  const through = displayDate(payload.selection.hasta);
  $("cxpCut").textContent = "Datos de demostración del " + source.readAtBogota + " · Vencimientos del " + from + " al " + through;
  $("cxpComparison").textContent = source.comparisonNote;
  $("cxpEmpty").hidden = payload.rows.length > 0;
  $("cxpEmpty").textContent = payload.sourceRows
    ? "Sin saldos distintos de cero en " + source.currency + " para esta selección."
    : "Sin registros para esta selección.";
  $("cxpDetailStatus").textContent = "";
  showOrigin("CxP", [["Fuente", source.object], ["Datos de demostración", source.readAtBogota],
    ["Moneda", source.currency], ["Fecha de evaluación", displayDate(source.evaluationDate)]],
    ["La matriz excluye razones sociales que contienen banco, itaú o colpatria.", "La selección compara el saldo distinto de cero."]);
  paintCxp();
}

function flattenCxp(nodes, matrix) {
  const result = [];
  for (const node of nodes) {
    result.push(node);
    if (matrix.open.has(node.id)) result.push(...flattenCxp(matrix.children.get(node.id) || [], matrix));
  }
  return result;
}

function cxpValue(amount, currency) {
  const cell = el("td", amount?.display ?? "—");
  if (amount) cell.title = amount.decimal + " " + currency;
  return cell;
}

function paintCxp(focusId) {
  const matrix = cxpMatrix;
  const {payload} = matrix;
  const currency = payload.source.currency;
  const rows = flattenCxp(payload.rows, matrix);
  const width = rows.reduce((depth, row) => Math.max(depth, row.depth + 1), 1);
  const labels = ["Razón social", "Documento", "Días", "Vencimiento", "Notas"].slice(0, width);
  const header = el("tr");
  for (const title of [...labels, ...payload.columns, "Total " + currency]) {
    const heading = el("th", title);
    heading.scope = "col";
    header.append(heading);
  }
  let focusButton;
  const rendered = rows.map(node => {
    const row = el("tr", null, node.expandable ? "finance-row-subtotal" : null);
    labels.forEach((_, index) => {
      const cell = el("th");
      if (index === node.depth) {
        cell.scope = "row";
        const name = index === 3 ? displayDate(node.label) : String(node.label || (node.label === 0 ? "0" : "(En blanco)"));
        if (node.expandable) {
          const open = matrix.open.has(node.id);
          const button = el("button", null, "finance-account-toggle");
          button.type = "button";
          button.setAttribute("aria-expanded", String(open));
          const icon = el("span", open ? "−" : "+");
          icon.setAttribute("aria-hidden", "true");
          button.append(icon, document.createTextNode(name));
          button.addEventListener("click", () => toggleCxp(node, button));
          if (focusId === node.id) focusButton = button;
          cell.append(button);
        } else {
          cell.textContent = name;
        }
      }
      row.append(cell);
    });
    row.append(...node.values.map(value => cxpValue(value, currency)), cxpValue(node.total, currency));
    return row;
  });
  const footer = el("tr", null, "finance-row-total");
  const summary = el("th", "Total general");
  summary.scope = "row";
  summary.colSpan = width;
  footer.append(summary, ...payload.totals.map(value => cxpValue(value, currency)), cxpValue(payload.total, currency));
  $("cxpHead").replaceChildren(header);
  $("cxpBody").replaceChildren(...rendered);
  $("cxpTotal").replaceChildren(...(payload.total !== null ? [footer] : []));
  focusButton?.focus();
}

async function toggleCxp(node, button) {
  const matrix = cxpMatrix;
  if (matrix.open.delete(node.id)) {
    paintCxp(node.id);
    return;
  }
  if (!matrix.children.has(node.id)) {
    const status = $("cxpDetailStatus");
    status.textContent = "Cargando detalle…";
    button.disabled = true;
    try {
      const query = new URLSearchParams({period: HISTORY, padre: node.id});
      addCxpParams(query, matrix.payload.selection);
      const payload = await getJson("/api/finance/v1/cuentas-por-pagar?" + query);
      if (cxpMatrix !== matrix || !isCxpDwh()) return;
      if (payload.source.instance !== matrix.payload.source.instance) throw new Error("corte");
      matrix.children.set(node.id, payload.rows);
      status.textContent = "";
    } catch {
      if (cxpMatrix === matrix && isCxpDwh()) status.textContent = "No se pudo cargar el detalle. Intenta abrir la rama de nuevo.";
      return;
    } finally {
      button.disabled = false;
    }
  }
  matrix.open.add(node.id);
  paintCxp(node.id);
}
