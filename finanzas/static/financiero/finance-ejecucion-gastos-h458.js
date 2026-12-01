"use strict";

const EXECUTION_EXPENSES = "RPT05-P02";
const executionExpensesRoute = "ejecucion-gastos";
const executionExpensePickers = new Map();
const executionExpenseDimensions = [
  ["gx_fecha", "Año, mes y día"], ["gx_cuenta", "Clase, grupo y cuenta"],
  ["gx_tercero", "Razón social"], ["gx_centro", "Centro de costo"],
  ["gx_operacion", "Centro de operación"], ["gx_unidad", "UdeN"],
  ["gx_gasto", "Gastos Pacific 2"], ["gx_concepto", "Gastos Pacific y descripción"],
];
const isExecutionExpenseDwh = (view = currentView) => view?.id === EXECUTION_EXPENSES && isDwhView(view);
let executionChartObserver;

function setExecutionExpenseFilters(selection) {
  const defaults = catalog.expenseExecutionFilters.defaults;
  for (const [key, picker] of executionExpensePickers) picker.set(selection[key] ?? defaults[key] ?? []);
  $("gx_hasta").value = selection.gx_hasta ?? "";
}

function readExecutionExpenseFilters() {
  const selected = Object.fromEntries([...executionExpensePickers].map(([field, picker]) => [field, picker.values()]));
  return {...selected, gx_hasta: $("gx_hasta").value || null, gx_cruce: appliedDwh.gx_cruce};
}

function addExecutionExpenseParams(query, selection) {
  const defaults = catalog.expenseExecutionFilters.defaults;
  for (const [field] of executionExpenseDimensions) {
    const ids = selection[field] ?? defaults[field] ?? [];
    for (const id of field === "gx_fecha" && ids.length === 0 ? [0] : ids) query.append(field, id);
  }
  for (const field of ["gx_hasta", "gx_cruce"]) {
    if (selection[field]) query.set(field, selection[field]);
  }
}

function readExecutionExpenseLink(params) {
  const selected = {...catalog.expenseExecutionFilters.defaults};
  for (const [field] of executionExpenseDimensions) {
    const ids = params.getAll(field).map(Number).filter(id => Number.isSafeInteger(id) && id >= 0);
    if (ids.length) selected[field] = ids.filter(Boolean);
  }
  const limit = params.get("gx_hasta");
  if (/^\d{4}-\d{2}-\d{2}$/.test(limit ?? "")) selected.gx_hasta = limit;
  const cross = Number(params.get("gx_cruce"));
  if (Number.isSafeInteger(cross) && cross > 0) selected.gx_cruce = cross;
  return selected;
}

function setupExecutionExpense() {
  setupDropdownFilters("executionExpenseFilters", executionExpenseDimensions, executionExpensePickers, "gx",
    executionExpensesRoute + "-opciones");
  [$("gx_hasta").min, $("gx_hasta").max] = catalog.expenseExecutionFilters.dateBounds;
}

function expenseExecutionCells(values) {
  return values.flatMap(([amount, ratio]) => [visibleValue(costAmount(amount)), visibleValue(costRatio(ratio))]);
}

function executionExpenseDetail(state, path, page) {
  const query = new URLSearchParams();
  addExecutionExpenseParams(query, state.selection);
  for (const id of path) query.append("rama", id);
  query.set("pagina", page);
  return getJson("/api/finance/v1/" + executionExpensesRoute + "?" + query);
}

function executionExpenseRows(body, items, depth, state, anchor) {
  const rows = items.map(item => {
    const row = el("tr");
    row.dataset.depth = depth;
    const label = el("th");
    label.scope = "row";
    label.style.paddingInlineStart = (12 + depth * 18) + "px";
    if (item.expandable) {
      const button = el("button", "+", "matrix-expander");
      button.type = "button";
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Desplegar " + item.label);
      button.onclick = async () => {
        if (button.getAttribute("aria-expanded") === "true") {
          while (row.nextElementSibling && Number(row.nextElementSibling.dataset.depth) > depth) {
            row.nextElementSibling.remove();
          }
          button.textContent = "+";
          button.setAttribute("aria-expanded", "false");
          button.setAttribute("aria-label", "Desplegar " + item.label);
          return;
        }
        button.disabled = true;
        try {
          const {matrix} = await executionExpenseDetail(state, item.path, 1);
          if (state.request !== requestNumber || !row.isConnected) return;
          appendExecutionExpenseBranch(body, matrix, item.path, depth + 1, state, row);
          button.textContent = "−";
          button.setAttribute("aria-expanded", "true");
          button.setAttribute("aria-label", "Contraer " + item.label);
          $("executionExpenseStatus").textContent = "";
        } catch {
          if (state.request === requestNumber) $("executionExpenseStatus").textContent = "No se pudo cargar el detalle.";
        } finally {
          button.disabled = false;
        }
      };
      label.append(button);
    }
    label.append(el("span", item.label));
    row.append(label, ...expenseExecutionCells(item.values));
    return row;
  });
  if (anchor) anchor.after(...rows);
  else body.append(...rows);
  return rows.at(-1) ?? anchor;
}

function appendExecutionExpenseBranch(body, matrix, path, depth, state, anchor) {
  const tail = executionExpenseRows(body, matrix.rows, depth, state, anchor);
  if (!matrix.hasNext) return;
  const row = el("tr");
  row.dataset.depth = depth;
  const cell = el("td");
  cell.colSpan = 1 + matrix.columns.length * 2;
  const more = el("button", "Ver más", "button button-secondary");
  more.type = "button";
  more.onclick = async () => {
    more.disabled = true;
    try {
      const detail = await executionExpenseDetail(state, path, matrix.page + 1);
      if (state.request !== requestNumber || !row.isConnected) return;
      const previous = row.previousElementSibling;
      row.remove();
      appendExecutionExpenseBranch(body, detail.matrix, path, depth, state, previous);
    } catch {
      if (state.request === requestNumber) $("executionExpenseStatus").textContent = "No se pudo cargar la siguiente página.";
      more.disabled = false;
    }
  };
  cell.append(more);
  row.append(cell);
  if (tail) tail.after(row);
  else body.append(row);
}

function drawExecutionExpenseMatrix(matrix, state) {
  const table = $("executionExpenseTable");
  const columnNames = el("tr");
  const root = el("th", "Gastos Pacific");
  root.rowSpan = 2;
  root.scope = "col";
  columnNames.append(root);
  for (const name of matrix.columns) {
    const column = el("th", name);
    column.scope = "colgroup";
    column.colSpan = 2;
    columnNames.append(column);
  }
  table.tHead.replaceChildren(columnNames, headerCells(matrix.columns.flatMap(() => ["Mov", "MoM %"])));
  table.tBodies[0].replaceChildren();
  appendExecutionExpenseBranch(table.tBodies[0], matrix, [], 0, state);
  const footer = el("tr", null, "finance-row-total");
  const label = el("th", "Total");
  label.scope = "row";
  footer.append(label, ...expenseExecutionCells(matrix.totals));
  table.tFoot.replaceChildren(footer);
}

function drawExecutionExpenseLine(columns, series) {
  const select = $("executionExpenseSeries");
  const canvas = $("executionExpenseLine");
  const chart = canvas.parentElement;
  const previous = select.value;
  select.replaceChildren(new Option("Todas", ""), ...series.map(item => new Option(item.label, item.id)));
  if ([...select.options].some(option => option.value === previous)) select.value = previous;
  const plot = () => {
    const width = Math.max(chart.clientWidth, columns.length * 46 + 85, 360);
    const height = 248;
    const scale = window.devicePixelRatio || 1;
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.style.width = width + "px";
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    const visible = select.value ? series.filter(item => String(item.id) === select.value) : series;
    const values = visible.flatMap(item => item.ratios).filter(value => value !== null).map(Number);
    const min = Math.min(0, ...values);
    const max = Math.max(0, ...values);
    const range = max - min || 1;
    const left = 68, top = 16, bottom = 210, right = width - 20;
    const x = index => left + index * (right - left) / Math.max(columns.length - 1, 1);
    const y = value => bottom - (value - min) * (bottom - top) / range;
    ctx.font = "11px sans-serif";
    ctx.fillStyle = "#4e6277";
    ctx.strokeStyle = "#e0e7ed";
    for (let i = 0; i <= 4; i++) {
      const value = min + i * range / 4;
      ctx.fillText(costRatio(value), 5, y(value));
      ctx.beginPath();
      ctx.moveTo(left, y(value));
      ctx.lineTo(right, y(value));
      ctx.stroke();
    }
    columns.forEach((label, index) => ctx.fillText(label.split(" ")[0].slice(0,3) + " " + label.slice(-2), x(index) - 12, 230));
    const colors = ["#1d4774", "#dd693a", "#377a7d", "#8373a2", "#488564"];
    visible.forEach((item, index) => {
      ctx.strokeStyle = colors[index % colors.length];
      ctx.lineWidth = visible.length === 1 ? 2 : 1;
      ctx.globalAlpha = visible.length > 12 ? 0.42 : 1;
      ctx.beginPath();
      let isolated = true;
      item.ratios.forEach((value, position) => {
        if (value === null) { isolated = true; return; }
        if (isolated) ctx.moveTo(x(position), y(Number(value)));
        else ctx.lineTo(x(position), y(Number(value)));
        isolated = false;
      });
      ctx.stroke();
      if (columns.length === 1 && item.ratios[0] !== null) {
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.arc(x(0), y(Number(item.ratios[0])), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
    const table = $("executionExpenseLineData");
    const accessible = visible;
    table.tHead.replaceChildren(headerCells(["Mes", ...accessible.map(item => item.label)]));
    table.tBodies[0].replaceChildren(...columns.map((label, index) => {
      const row = el("tr");
      row.append(el("th", label), ...accessible.map(item => visibleValue(costRatio(item.ratios[index]))));
      return row;
    }));
  };
  select.onchange = plot;
  executionChartObserver?.disconnect();
  executionChartObserver = new ResizeObserver(plot);
  executionChartObserver.observe(chart.closest("section"));
  plot();
}

async function openExecutionExpenseBar(path, state) {
  if (!path.length) {
    drawExecutionExpenseBars(state.bars, state);
    return;
  }
  const query = new URLSearchParams();
  addExecutionExpenseParams(query, state.selection);
  for (const id of path) query.append("barra", id);
  const list = $("executionExpenseBars");
  list.setAttribute("aria-busy", "true");
  try {
    const payload = await getJson("/api/finance/v1/" + executionExpensesRoute + "?" + query);
    if (state.request !== requestNumber) return;
    drawExecutionExpenseBars(payload.bars, state, path);
    $("executionExpenseStatus").textContent = "";
  } catch {
    if (state.request === requestNumber) $("executionExpenseStatus").textContent = "No se pudo abrir el detalle de la barra.";
  } finally {
    if (state.request === requestNumber) list.setAttribute("aria-busy", "false");
  }
}

function drawExecutionExpenseBars(bars, state, path = []) {
  const list = $("executionExpenseBars");
  const largest = Math.max(1, ...bars.map(item => Math.abs(Number(item.amount))));
  list.replaceChildren(...bars.map(item => {
    const row = el("div", null, "execution-expense-bar-row");
    const barItem = el(path.length ? "div" : "button", null, "execution-expense-bar");
    const active = state.selection.gx_cruce === item.id;
    if (!path.length) {
      barItem.type = "button";
      barItem.setAttribute("aria-pressed", String(active));
      barItem.onclick = () => showPeriod(HISTORY, undefined, undefined, undefined,
        {...state.selection, gx_cruce: active ? null : item.id});
    }
    const bar = el("span", null, "execution-expense-track");
    const fill = el("span");
    fill.style.width = Math.abs(Number(item.amount)) / largest * 100 + "%";
    if (Number(item.amount) < 0) fill.classList.add("is-negative");
    bar.append(fill);
    barItem.append(el("span", item.label), el("strong", costAmount(item.amount)), bar);
    row.append(barItem);
    if (item.expandable) {
      const detail = el("button", "+", "matrix-expander");
      detail.type = "button";
      detail.setAttribute("aria-label", "Desplegar barra " + item.label);
      detail.onclick = () => openExecutionExpenseBar([...path, item.id], state);
      row.append(detail);
    }
    return row;
  }));
  const back = $("executionExpenseBack");
  back.hidden = !path.length;
  back.onclick = () => openExecutionExpenseBar(path.slice(0, -1), state);
  const reset = $("executionExpenseReset");
  reset.hidden = !state.selection.gx_cruce;
  reset.onclick = () => showPeriod(HISTORY, undefined, undefined, undefined, {...state.selection, gx_cruce: null});
}

function drawExecutionExpense(payload) {
  const {matrix, charts, source, selection} = payload;
  const state = {selection, request: requestNumber, bars: charts.bars};
  $("executionExpenseBars").setAttribute("aria-busy", "false");
  drawExecutionExpenseMatrix(matrix, state);
  drawExecutionExpenseLine(matrix.columns.slice(0, -1), charts.series);
  drawExecutionExpenseBars(charts.bars, state);
  $("executionExpenseStatus").textContent = matrix.rows.length ? "" : "Sin movimientos para los filtros seleccionados.";
  const at = new Date(source.readAtUtc).toLocaleString("es-CO", {timeZone: "America/Bogota"});
  $("executionExpenseCut").textContent = "Datos de demostración del " + at + " · COP";
  $("executionExpenseComparison").textContent = source.comparisonNote;
  showOrigin(source.report + " · " + source.company, [
    ["Asientos", "Asientos ficticios"],
    ["Lectura", at], ["Fechas de asiento", source.dateBounds.join(" a ")]
  ], ["Mov conserva el signo del modelo. MoM compara con el mes anterior. Una fecha hasta explícita aplica la regla de Power BI y muestra MoM en cero."]);
}
