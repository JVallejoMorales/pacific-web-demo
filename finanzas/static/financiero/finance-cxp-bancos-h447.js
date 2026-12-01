"use strict";

const CXP_BANKS = "RPT06-P17";
const cxpBankDimensions = [
  ["cxpb_clase", "Clase"], ["cxpb_vencido", "Vencido"], ["cxpb_moneda", "MONEDA"],
  ["cxpb_proveedor", "Proveedor"], ["cxpb_auxiliar", "Auxiliar"], ["cxpb_contable", "Fecha Contable"]
];
const cxpBankDates = ["cxpb_fecha_desde", "cxpb_fecha_hasta", "cxpb_vcto_desde", "cxpb_vcto_hasta"];
const cxpBankPickers = new Map();
const isCxpBankDwh = (view = currentView) => view?.id === CXP_BANKS && isDwhView(view);
const cxpBankLoanHeads = ["Razón social", "Tipo de deuda", "Auxiliar", "Documento", "Fecha", "Vencimiento",
  "Plazo", "Cuota actual", "Cuotas faltantes", "Monto COP", "Monto USD", "Saldo COP", "Saldo USD"];
const cxpBankBookLabels = ["Razón social", "Tipo de deuda", "Descripción", "Asiento", "Año", "Trimestre",
  "Mes", "Fecha", "Notas"];
const cxpBankBookValues = ["SI", "DB", "CR", "Balance final", "Movimiento"];
let cxpBankState;

function setCxpBankFilters(selection) {
  const {bounds, defaults} = catalog.cxpBankFilters;
  for (const [index, id] of cxpBankDates.entries()) {
    const input = $(id);
    [input.min, input.max] = bounds[index < 2 ? "fecha" : "vcto"];
    input.value = selection[id] || defaults[id];
  }
  for (const [field, picker] of cxpBankPickers) picker.set(selection[field] || []);
}

function readCxpBankFilters() {
  return {...Object.fromEntries(cxpBankDates.map(id => [id, $(id).value])),
    ...Object.fromEntries([...cxpBankPickers].map(([field, picker]) => [field, picker.values()]))};
}

function addCxpBankParams(query, selection) {
  for (const id of cxpBankDates) if (selection[id]) query.set(id, selection[id]);
  for (const [field] of cxpBankDimensions) {
    for (const id of selection[field] || []) query.append(field, id);
  }
}

function readCxpBankLink(params) {
  const {bounds, defaults} = catalog.cxpBankFilters;
  const selection = {...defaults};
  for (const [index, id] of cxpBankDates.entries()) {
    const value = params.get(id);
    const [first, last] = bounds[index < 2 ? "fecha" : "vcto"];
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value) && first <= value && value <= last) selection[id] = value;
  }
  if (selection.cxpb_fecha_desde > selection.cxpb_fecha_hasta ||
      selection.cxpb_vcto_desde > selection.cxpb_vcto_hasta) return defaults;
  for (const [field] of cxpBankDimensions) {
    const ids = params.getAll(field).map(Number).filter(id => Number.isSafeInteger(id) && id > 0);
    if (ids.length) selection[field] = [...new Set(ids)];
  }
  return selection;
}

function cxpBankHeader(titles) {
  const row = el("tr");
  for (const title of titles) {
    const cell = el("th", title);
    cell.scope = "col";
    row.append(cell);
  }
  return row;
}

function paintCxpBankLoans(loans) {
  $("cxpBankLoanHead").replaceChildren(cxpBankHeader(cxpBankLoanHeads));
  $("cxpBankLoanBody").replaceChildren(...loans.rows.map(item => {
    const row = el("tr");
    for (let index = 0; index < item.labels.length; index++) {
      const value = index === 4 || index === 5 ? displayDate(item.labels[index]) : item.labels[index];
      const cell = el("td", value === "" ? "—" : String(value));
      if (index >= 4) cell.classList.add("cxpb-nowrap");
      row.append(cell);
    }
    row.append(...item.values.map((value, index) => cxpValue(value, index % 2 === 0 ? "COP" : "USD")));
    return row;
  }));
  $("cxpBankLoanEmpty").hidden = loans.rows.length > 0;
}

function visibleCxpBankRows(rows, state) {
  const visible = [];
  for (const row of rows) {
    visible.push(row);
    if (state.expanded.has(row.id)) visible.push(...visibleCxpBankRows(state.children.get(row.id) || [], state));
  }
  return visible;
}

function paintCxpBankBook(moveFocus) {
  const state = cxpBankState;
  const rows = visibleCxpBankRows(state.payload.bank.rows, state);
  const depth = rows.reduce((value, row) => Math.max(value, row.labels.length), 3);
  $("cxpBankBookHead").replaceChildren(cxpBankHeader([...cxpBankBookLabels.slice(0, depth), ...cxpBankBookValues]));
  let focus;
  $("cxpBankBookBody").replaceChildren(...rows.map(item => {
    const row = el("tr", null, item.expandable ? "finance-row-subtotal" : null);
    for (let index = 0; index < depth; index++) {
      const cell = el("td");
      const value = item.labels[index];
      if (value === undefined) {
        row.append(cell);
        continue;
      }
      const label = index === 7 ? displayDate(value) : value || "(En blanco)";
      if (item.expandable && index === item.labels.length - 1) {
        const open = state.expanded.has(item.id);
        const toggle = el("button", null, "finance-account-toggle");
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", String(open));
        const icon = el("span", open ? "−" : "+");
        icon.setAttribute("aria-hidden", "true");
        toggle.append(icon, document.createTextNode(label));
        toggle.addEventListener("click", () => toggleCxpBankRow(item, toggle));
        if (item.id === moveFocus) focus = toggle;
        cell.append(toggle);
      } else {
        cell.textContent = label;
      }
      row.append(cell);
    }
    row.append(...item.values.map(value => cxpValue(value, "COP")));
    return row;
  }));
  $("cxpBankBookEmpty").hidden = rows.length > 0;
  focus?.focus();
}

async function toggleCxpBankRow(item, button) {
  const state = cxpBankState;
  const status = $("cxpBankBookStatus");
  if (state.expanded.delete(item.id)) {
    paintCxpBankBook(item.id);
    return;
  }
  if (!state.children.has(item.id)) {
    button.disabled = true;
    status.textContent = "Cargando detalle…";
    try {
      const request = new URLSearchParams({period: HISTORY, padre: item.id});
      addCxpBankParams(request, state.payload.selection);
      const result = await getJson("/api/finance/v1/cuentas-por-pagar-bancos?" + request);
      if (state !== cxpBankState || !isCxpBankDwh()) return;
      if (result.source.instance !== state.payload.source.instance) throw new Error("corte");
      state.children.set(item.id, result.bank.rows);
      status.textContent = "";
    } catch {
      if (state === cxpBankState && isCxpBankDwh()) status.textContent = "No se pudo cargar el detalle.";
      return;
    } finally {
      button.disabled = false;
    }
  }
  state.expanded.add(item.id);
  paintCxpBankBook(item.id);
}

function drawCxpBank(payload) {
  cxpBankState = {payload, children: new Map(), expanded: new Set()};
  const source = payload.source;
  $("cxpBankLoanCut").textContent = source.comparisonNote;
  $("cxpBankComparison").textContent = source.comparisonNote;
  $("cxpBankBookCut").textContent = "Datos de demostración del " + source.bankAtBogota + " · Saldos en COP.";
  $("cxpBankBookStatus").textContent = "";
  showOrigin("CxP Bancos", [["Obligaciones", "Obligaciones ficticias"],
    ["Plan de cuentas", "Cuentas ficticias"], ["BANCOS", "Asientos ficticios"],
    ["Evaluación de cuotas", displayDate(source.evaluationDate)]], []);
  paintCxpBankLoans(payload.loans);
  paintCxpBankBook();
}
