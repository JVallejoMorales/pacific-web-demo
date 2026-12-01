"use strict";

const EXCHANGE_DIFFERENCE = "RPT06-P18";
const exchangeDimensions = [["fx_anio", "Año"], ["fx_mes", "Mes"]];
const exchangePickers = new Map();
const exchangeLevels = ["anio", "mes", "dia"];
const isExchangeDwh = (view = currentView) => view?.id === EXCHANGE_DIFFERENCE && isDwhView(view);
const exchangeColors = ["var(--navy)", "var(--teal)", "var(--orange)", "#647aa5", "#9252a4", "#367c65"];

function setExchangeFilters(selection) {
  const defaults = catalog.exchangeFilters.defaults;
  for (const [key, picker] of exchangePickers) picker.set(selection[key] ?? defaults[key]);
  $("exchangeColumnLevel").value = selection.fx_columnas ?? defaults.fx_columnas;
}

function readExchangeFilters() {
  return {...Object.fromEntries([...exchangePickers].map(([key, picker]) => [key, picker.values()])),
    fx_columnas: $("exchangeColumnLevel").value};
}

function addExchangeParams(query, selection) {
  const defaults = catalog.exchangeFilters.defaults;
  const years = selection.fx_anio ?? defaults.fx_anio;
  for (const year of years.length ? years : [0]) query.append("fx_anio", year);
  for (const month of selection.fx_mes ?? []) query.append("fx_mes", month);
  query.set("fx_columnas", selection.fx_columnas ?? defaults.fx_columnas);
}

function readExchangeLink(params) {
  const defaults = catalog.exchangeFilters.defaults;
  const years = params.getAll("fx_anio").map(Number);
  const monthIds = params.getAll("fx_mes").map(Number);
  const level = params.get("fx_columnas");
  return {
    fx_anio: years.length === 1 && years[0] === 0 ? []
      : years.length && years.every(year => catalog.exchangeFilters.years.includes(year)) ? [...new Set(years)]
      : defaults.fx_anio,
    fx_mes: [...new Set(monthIds.filter(id => Number.isInteger(id) && id >= 1 && id <= 12))],
    fx_columnas: exchangeLevels.includes(level) ? level : defaults.fx_columnas,
  };
}

function exchangeValues(values) {
  return values.map(value => visibleValue(detailMoney(value, detailInteger)));
}

function exchangeRow(item, kind, depth, state) {
  const row = el("tr", null, depth < 2 ? "finance-row-subtotal" : "");
  row.dataset.depth = depth;
  const label = el("th", null, "exchange-row-label");
  label.scope = "row";
  label.style.setProperty("--exchange-depth", depth);
  if (item.expandable) {
    const toggle = el("button", null, "finance-account-toggle");
    toggle.type = "button";
    const expanded = Boolean(item.children?.length);
    toggle.setAttribute("aria-expanded", String(expanded));
    const icon = el("span", expanded ? "−" : "+");
    icon.setAttribute("aria-hidden", "true");
    toggle.append(icon, document.createTextNode(item.label));
    toggle.addEventListener("click", () => toggleExchange(row, toggle, icon, item, kind, depth, state));
    label.append(toggle);
  } else {
    label.textContent = item.label;
  }
  if (kind === "periodo") {
    row.append(label, ...exchangeValues([...item.values, item.total]));
  } else {
    const blank = el("td");
    row.append(...(depth === 0 ? [label, blank] : [blank, label]), ...exchangeValues(item.values));
  }
  return row;
}

async function toggleExchange(row, button, icon, item, kind, depth, state) {
  if (button.getAttribute("aria-expanded") === "true") {
    let next = row.nextElementSibling;
    while (next && Number(next.dataset.depth) > depth) {
      const current = next;
      next = next.nextElementSibling;
      current.remove();
    }
    button.setAttribute("aria-expanded", "false");
    icon.textContent = "+";
    return;
  }
  const status = $("exchangeDrillStatus");
  status.textContent = "";
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  try {
    const query = new URLSearchParams({period: "historico", matriz: kind, padre: item.id});
    addExchangeParams(query, state.selection);
    const data = await getJson("/api/finance/v1/diferencia-cambio?" + query);
    if (!row.isConnected || state.request !== requestNumber) return;
    if (data.source.instance !== state.instance) throw new Error("Cambió el corte de Asientos.");
    row.after(...data.rows.map(child => exchangeRow(child, kind, depth + 1, state)));
    button.setAttribute("aria-expanded", "true");
    icon.textContent = "−";
  } catch {
    if (state.request === requestNumber) status.textContent = "No se pudo abrir el detalle. Vuelve a intentarlo.";
  } finally {
    button.disabled = false;
    button.removeAttribute("aria-busy");
  }
}

function exchangeHeader(columns, kind) {
  const labels = columns.map(column => column.label);
  if (kind === "periodo") return [headerCells(["Año", ...labels, "Total"])];
  const head = headerCells(["Grupo", "Diferencia en cambio"]);
  if (!columns.length) return [head];
  for (const cell of head.cells) cell.rowSpan = 2;
  const years = new Map();
  for (const {key} of columns) {
    const year = key.slice(0, 4);
    years.set(year, (years.get(year) ?? 0) + 1);
  }
  for (const [year, count] of years) {
    const cell = el("th", year);
    cell.scope = "colgroup";
    cell.colSpan = count;
    head.append(cell);
  }
  return [head, headerCells(labels.map(text => text.replace(/ \d{4}$/, "")))];
}

function drawExchangeMatrix(id, table, kind, state) {
  const target = $(id);
  target.tHead.replaceChildren(...exchangeHeader(table.columns, kind));
  const body = target.tBodies[0];
  body.replaceChildren(...table.rows.flatMap(item => [
    exchangeRow(item, kind, 0, state),
    ...(item.children ?? []).map(child => exchangeRow(child, kind, 1, state)),
  ]));
  target.tFoot.replaceChildren();
  if (!table.rows.length) {
    const row = el("tr");
    const cell = el("td", "Sin movimientos para la selección.", "muted");
    cell.colSpan = table.columns.length + 2;
    row.append(cell);
    body.append(row);
    return;
  }
  const total = el("tr", null, "finance-row-total");
  const title = el("th", "Total");
  title.scope = "row";
  if (kind === "clasificacion") title.colSpan = 2;
  const amounts = kind === "clasificacion" ? table.totals : [...table.totals, table.total];
  total.append(title, ...exchangeValues(amounts));
  target.tFoot.append(total);
}

function drawExchangeChart(id, rows, years, title) {
  const figure = $("exchange" + id);
  if (!rows.length) {
    figure.replaceChildren(el("p", "Sin datos para la selección.", "muted exchange-empty"));
    return;
  }
  const series = years.filter(year => rows.some(row => row[year] !== null)).map(year => ({
    key: String(year), label: String(year), color: exchangeColors[catalog.exchangeFilters.years.indexOf(year)],
    format: value => value === null ? "—" : detailMoney(String(value), detailTwoDecimals),
  }));
  figure.replaceChildren(window.pacificSalesSummaryVisuals.columns(
    rows.map(({label, ...row}) => ({...row, name: label})), {
      series, amountLabel: "$", className: "exchange-plot", region: title,
      plotLabel: title + " por mes y año en COP", categoryWidth: Math.max(55, 25 + series.length * 15),
      resizeSignal: chartResize.signal,
    }));
}

function drawExchangeDifference(payload) {
  const state = {selection: payload.selection, instance: payload.source.instance, request: requestNumber};
  const {tables, charts, source} = payload;
  $("exchangeDrillStatus").textContent = "";
  drawExchangeMatrix("exchangeClassification", tables.clasificacion, "clasificacion", state);
  drawExchangeMatrix("exchangePeriods", tables.periodo, "periodo", state);
  chartResize?.abort();
  chartResize = new AbortController();
  drawExchangeChart("Monthly", charts.monthly, charts.years, "Mes a mes");
  drawExchangeChart("Ytd", charts.accumulated, charts.years, "Acumulado");
  const localTime = time => new Date(time).toLocaleString("es-CO", {timeZone: "America/Bogota"});
  const captured = localTime(source.readAtUtc);
  $("exchangeCut").textContent = "Datos de demostración del " + captured + " · COP";
  showOrigin(source.report + " · " + source.company, [
    ["Origen", source.object], ["Corte de lectura", captured],
    ["Cobertura", source.dateBounds.map(displayDate).join(" a ")],
    ["Origen cotejada", localTime(source.nativeImportUtc)],
  ], ["Movimiento de asientos aprobados en los cuatro auxiliares de diferencia en cambio.",
    "El acumulado suma desde enero de cada año hasta el mes mostrado."]);
  $("financeAnnounce").textContent = "Diferencia en cambio. Datos actualizados.";
}
