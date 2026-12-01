"use strict";

let ledgerDetailPage;

function drawLedgerDetail(payload) {
  const {source, period, selection, page, totalRows, pageSize, columns, rows, totals} = payload;
  const table = $("ledgerDetailTable");
  const headers = headerCells(columns);
  headers.children[3].setAttribute("aria-sort", "ascending");
  table.tHead.replaceChildren(headers);
  table.tBodies[0].replaceChildren(...rows.map(values => {
    const row = el("tr");
    row.append(...values.map((value, index) => {
      if (index === 1) return el("td", displayDate(value.slice(0, 10)));
      if (index >= 4 && index <= 6) return visibleValue(detailMoney(value, detailInteger));
      return el("td", value ?? "—");
    }));
    return row;
  }));
  const footer = el("tr", null, "finance-row-total");
  const label = el("th", "Total");
  label.scope = "row";
  label.colSpan = 4;
  footer.append(label, ...totals.map(value => visibleValue(detailMoney(value, detailInteger))), el("td"));
  table.tFoot.replaceChildren(...(totalRows ? [footer] : []));
  const pages = Math.max(1, Math.ceil(totalRows / pageSize));
  const from = (page - 1) * pageSize + 1;
  $("ledgerDetailCount").textContent = totalRows
    ? `${from}–${Math.min(from + pageSize - 1, totalRows)} de ${totalRows.toLocaleString("es-CO")}`
    : "Sin asientos para la selección.";
  $("ledgerDetailPrevious").disabled = page === 1;
  $("ledgerDetailNext").disabled = page === pages;
  $("ledgerDetailError").hidden = true;
  ledgerDetailPage = {page, pages, period: period.id, selection, revision: requestNumber};
  showOrigin(source.report + " · " + source.company, [
    ["Detalle Asientos", source.object],
    ["Lectura", source.dateBounds.map(displayDate).join(" a ")]
  ]);
  $("financeAnnounce").textContent = period.label + ". Detalle Asientos.";
}

async function moveLedgerDetail(offset) {
  const current = ledgerDetailPage;
  if (!current || current.revision !== requestNumber) return;
  const page = current.page + offset;
  if (page < 1 || page > current.pages) return;
  const box = $("ledgerDetailContent");
  if (box.getAttribute("aria-busy") === "true") return;
  box.setAttribute("aria-busy", "true");
  const query = new URLSearchParams({period: current.period, pagina: page});
  addDwhParams(query, current.selection);
  try {
    const payload = await getJson("/api/finance/v1/detalle-contable?" + query);
    if (current.revision !== requestNumber) return;
    if (payload.period.id !== current.period || payload.page !== page ||
        payload.source.kind !== "demo") throw new Error("detalle contable");
    drawLedgerDetail(payload);
  } catch {
    if (current.revision === requestNumber) $("ledgerDetailError").hidden = false;
  } finally {
    if (current.revision === requestNumber) box.setAttribute("aria-busy", "false");
  }
}

