"use strict";

const POSITION = "RPT06-P15";
const positionDimensions = [
  ["situacion_anio", "Año"], ["situacion_mes", "Mes"], ["situacion_dia", "Día"],
  ["situacion_gasto", "Gasto"], ["situacion_auxiliar", "CuentaNivel3"], ["situacion_cuenta", "Cuenta contable"],
  ["situacion_razon", "Razón social"], ["situacion_unidad", "UdeN"],
  ["situacion_operacion", "Centro de operación"], ["situacion_costo", "C. costo"]
];
const positionPickers = new Map();
const isPositionDwh = (view = currentView) => view?.id === POSITION && isDwhView(view);
let positionMatrix;

function addPositionParams(query, selection) {
  for (const [key] of positionDimensions) {
    const values = selection[key] || [];
    for (const value of values) query.append(key, value);
    if (key === "situacion_anio" && selection[key] && !values.length) query.append(key, "0");
  }
  query.set("nivel", $("positionColumnLevel").value);
}

function drawPosition(payload) {
  const expanded = new Set();
  for (const root of payload.rows) {
    expanded.add(root.path.join("/"));
    for (const branch of root.children) expanded.add(branch.path.join("/"));
  }
  positionMatrix = {payload, expanded};
  const [from, through] = payload.source.dateBounds.map(displayDate);
  $("positionCut").textContent = `Movimientos del ${from} al ${through}`;
  showOrigin("Estado de situación financiera", [["Fuente", payload.source.object], ["Moneda", payload.source.currency],
    ["Movimientos", `${from} a ${through}`]], ["Estados Aprobada y Aprobado", "CuentaNivel2 excluye 4245",
    "La matriz omite la subclase 5. Other"]);
  $("positionEmpty").hidden = payload.rows.length > 0;
  $("positionDetailStatus").textContent = "";
  paintPosition();
}

function positionRows(nodes, expanded, ancestry = []) {
  const rows = [];
  for (const node of nodes) {
    const path = [...ancestry, node];
    if (expanded.has(node.path.join("/")) && node.children.length) {
      rows.push(...positionRows(node.children, expanded, path), {path, subtotal: true});
    } else {
      rows.push({path, subtotal: false});
    }
  }
  return rows;
}

function positionHeaders(columns, labels) {
  const [yearRow, periodRow, measureRow] = [el("tr"), el("tr"), el("tr")];
  const separateYears = columns.some(column => column.label !== String(column.year));
  for (const label of labels) {
    const th = el("th", label);
    th.scope = "col";
    th.rowSpan = separateYears ? 3 : 2;
    yearRow.append(th);
  }
  const years = new Map();
  for (const column of columns) {
    years.set(column.year, (years.get(column.year) || 0) + 1);
    if (separateYears) {
      const period = el("th", column.label, "er-column-group");
      period.colSpan = 2;
      period.scope = "colgroup";
      periodRow.append(period);
    }
    for (const measure of ["Saldo", "YoY%"]) {
      const th = el("th", measure);
      th.scope = "col";
      measureRow.append(th);
    }
  }
  for (const [year, count] of years) {
    const group = el("th", year, "er-column-group");
    group.colSpan = count * 2;
    group.scope = "colgroup";
    yearRow.append(group);
  }
  return separateYears ? [yearRow, periodRow, measureRow] : [yearRow, measureRow];
}

function paintPosition(focusKey) {
  const {payload, expanded} = positionMatrix;
  const rows = positionRows(payload.rows, expanded);
  const width = rows.reduce((deepest, item) => Math.max(deepest, item.path.length), 3);
  const labels = ["0", "1", "2", "NOTA", "Cuenta y descripción", "TERCERO"].slice(0, width);
  let previous = [], focused;
  const body = rows.map(({path, subtotal}) => {
    const last = path.at(-1);
    const row = el("tr", null, subtotal ? "finance-row-subtotal" : null);
    labels.forEach((_, index) => {
      const node = path[index];
      const text = subtotal && node === last ? "Total" : null;
      const th = el("th", text);
      th.scope = "row";
      if (!text && node && node !== previous[index] && !subtotal) {
        if (node.hasDetails || node.children.length) {
          const key = node.path.join("/");
          const open = expanded.has(key);
          const button = el("button", null, "finance-account-toggle");
          button.type = "button";
          button.setAttribute("aria-expanded", String(open));
          const icon = el("span", open ? "−" : "+");
          icon.setAttribute("aria-hidden", "true");
          button.append(icon, document.createTextNode(node.label));
          button.addEventListener("click", () => togglePosition(node, button));
          if (key === focusKey) focused = button;
          th.append(button);
        } else {
          th.textContent = node.label;
        }
      }
      row.append(th);
    });
    previous = subtotal ? path.slice(0, -1) : path;
    row.append(...last.values.map(visibleValue));
    return row;
  });
  const total = el("tr", null, "finance-row-total");
  const totalTitle = el("th", "Total general");
  totalTitle.scope = "row";
  totalTitle.colSpan = width;
  total.append(totalTitle, ...payload.totals.map(visibleValue));
  $("positionHead").replaceChildren(...positionHeaders(payload.columns, labels));
  $("positionBody").replaceChildren(...body);
  $("positionTotal").replaceChildren(...(payload.rows.length ? [total] : []));
  focused?.focus();
}

async function togglePosition(node, button) {
  const matrix = positionMatrix;
  const key = node.path.join("/");
  if (matrix.expanded.delete(key)) {
    paintPosition(key);
    return;
  }
  const status = $("positionDetailStatus");
  if (node.hasDetails && !node.children.length) {
    button.disabled = true;
    status.textContent = "Cargando detalle…";
    try {
      const query = new URLSearchParams({period: HISTORY});
      addPositionParams(query, matrix.payload.selection);
      for (const id of node.path) query.append("padre", id);
      const data = await getJson(`/api/finance/v1/estado-situacion?${query}`);
      if (matrix !== positionMatrix || currentView.id !== POSITION) return;
      node.children = data.rows;
      status.textContent = data.rows.length ? "" : "Sin detalle para esta selección.";
    } catch {
      status.textContent = "No se pudo cargar el detalle de la selección.";
      button.disabled = false;
      return;
    }
  }
  matrix.expanded.add(key);
  paintPosition(key);
}
