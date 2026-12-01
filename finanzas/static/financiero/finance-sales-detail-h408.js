"use strict";

const detailTwoDecimals = new Intl.NumberFormat("es-CO", {minimumFractionDigits: 2, maximumFractionDigits: 2});
const detailInteger = new Intl.NumberFormat("es-CO", {maximumFractionDigits: 0});
let salesDetailPage;

function detailMoney(value, formatter) {
  if (value === null) return null;
  return (value.startsWith("-") ? "-$ " : "$ ") + formatter.format(value.replace(/^-/, ""));
}

function detailMeasure(value, column) {
  if (value === null) return null;
  if (column === 7 || column === 14) return detailTwoDecimals.format(value);
  return detailMoney(value, column === 12 ? detailTwoDecimals : detailInteger);
}

function drawSalesDetail(payload) {
  const {source, period, selection, page, totalRows, pageSize, columns, rows, dates, totals} = payload;
  const table = $("salesDetailTable");
  const numeric = new Set([1, 5, 7, 9, 10, 11, 12, 13, 14]);
  table.tHead.replaceChildren(headerCells(columns));
  table.tBodies[0].replaceChildren(...rows.map(values => {
    const row = el("tr");
    row.append(...values.map((value, index) => {
      if (index === 2) return el("td", value ? displayDate(value) : "—");
      if (index === 7 || index >= 9 && index <= 14) return visibleValue(detailMeasure(value, index));
      if (numeric.has(index)) return visibleValue(value === null ? null : String(value));
      return el("td", value || "—");
    }));
    return row;
  }));
  const footer = el("tr", null, "finance-row-total");
  const label = el("th", "Total");
  label.scope = "row";
  label.colSpan = 7;
  footer.append(label, visibleValue(detailMeasure(totals[0], 7)), el("td"),
    ...totals.slice(1, 6).map((value, index) => visibleValue(detailMeasure(value, 9 + index))),
    visibleValue(detailMeasure(totals[6], 14)), el("td"));
  table.tFoot.replaceChildren(...(totalRows ? [footer] : []));
  const pages = Math.max(1, Math.ceil(totalRows / pageSize));
  const from = (page - 1) * pageSize + 1;
  $("salesDetailFrom").textContent = dates[0] ? displayDate(dates[0]) : "—";
  $("salesDetailThrough").textContent = dates[1] ? displayDate(dates[1]) : "—";
  $("salesDetailCount").textContent = totalRows ? `${from}–${Math.min(from + pageSize - 1, totalRows)} de ${totalRows.toLocaleString("es-CO")}` : "Sin ventas para la selección.";
  $("salesDetailPrevious").disabled = page === 1;
  $("salesDetailNext").disabled = page === pages;
  $("salesDetailError").hidden = true;
  salesDetailPage = {page, pages, period: period.id, selection, revision: requestNumber};
  showOrigin(source.report + " · " + source.company, [
    ["Detalle de ventas", source.object],
    ["Lectura", source.dateBounds.map(displayDate).join(" a ")]
  ]);
  $("financeAnnounce").textContent = period.label + ". Detalle de ventas.";
}

async function moveSalesDetail(offset) {
  const current = salesDetailPage;
  if (!current || current.revision !== requestNumber) return;
  const page = current.page + offset;
  if (page < 1 || page > current.pages) return;
  const box = $("salesDetailContent");
  if (box.getAttribute("aria-busy") === "true") return;
  box.setAttribute("aria-busy", "true");
  const query = new URLSearchParams({period: current.period, pagina: page});
  addDwhParams(query, current.selection);
  try {
    const payload = await getJson("/api/finance/v1/detalle-ventas?" + query);
    if (current.revision !== requestNumber) return;
    if (payload.period.id !== current.period || payload.page !== page ||
        payload.source.kind !== "demo") throw new Error("detalle");
    drawSalesDetail(payload);
  } catch {
    if (current.revision === requestNumber) $("salesDetailError").hidden = false;
  } finally {
    if (current.revision === requestNumber) box.setAttribute("aria-busy", "false");
  }
}
