"use strict";

function drawComerFinMatrix(id, matrix, selection) {
  const table = $(id + "Table");
  const notice = $(id + "Message");
  const body = table.tBodies[0];
  const revision = requestNumber;
  notice.hidden = true;
  table.tHead.replaceChildren(headerCells([matrix.labels[0], ...matrix.measureLabels]));
  body.replaceChildren();
  const cells = values => values.map(value => visibleValue(value === null ? null : amount(value)));

  function addRow(node, depth, before) {
    const row = el("tr");
    row.dataset.level = String(depth);
    const label = node.label ?? "(En blanco)";
    const heading = el("th", null, "finance-bank-label");
    heading.scope = "row";
    heading.style.setProperty("--bank-level", depth);
    heading.title = matrix.labels[depth];
    const branchRows = [];
    let nextRow, nextButton;
    const clear = () => {
      branchRows.splice(0).forEach(remove => remove());
      nextRow?.remove();
    };
    if (node.hasChildren) {
      const toggle = el("button", null, "finance-account-toggle");
      const mark = el("span", "+");
      toggle.type = "button";
      toggle.title = matrix.labels[depth] + " · " + label;
      toggle.setAttribute("aria-expanded", "false");
      mark.setAttribute("aria-hidden", "true");
      toggle.append(mark, document.createTextNode(label));

      const load = async page => {
        const button = page === 1 ? toggle : nextButton;
        const query = new URLSearchParams({period: matrix.period, visual: matrix.visual, fila: node.id, pagina: page});
        addDwhParams(query, selection);
        toggle.disabled = button.disabled = true;
        notice.hidden = true;
        try {
          const detail = await getJson("/api/finance/v1/comer-fin/detalle?" + query);
          if (revision !== requestNumber || !row.isConnected) return;
          if (detail.period !== matrix.period || detail.visual !== matrix.visual ||
              detail.parent !== node.id || detail.page !== page) throw Error("detalle");
          nextRow?.remove();
          let beforeBranch = row.nextElementSibling;
          while (beforeBranch && Number(beforeBranch.dataset.level) > depth) {
            beforeBranch = beforeBranch.nextElementSibling;
          }
          let firstNew;
          for (const child of detail.rows) {
            const added = addRow(child, depth + 1, beforeBranch);
            firstNew ||= added.heading;
            branchRows.push(added.remove);
          }
          if (detail.hasNext) {
            nextRow = el("tr");
            nextRow.dataset.level = String(depth + 1);
            const cell = el("td", null, "finance-bank-label");
            cell.style.setProperty("--bank-level", depth + 1);
            nextButton = el("button", "Ver más filas", "btn ghost");
            nextButton.type = "button";
            nextButton.addEventListener("click", () => load(page + 1));
            cell.append(nextButton);
            nextRow.append(cell);
            body.insertBefore(nextRow, beforeBranch);
          }
          toggle.setAttribute("aria-expanded", "true");
          mark.textContent = "−";
          if (page > 1 && firstNew) {
            firstNew.tabIndex = -1;
            (firstNew.querySelector("button") || firstNew).focus({preventScroll: true});
          }
        } catch {
          if (revision === requestNumber && row.isConnected) {
            notice.textContent = "No se pudo leer el detalle de esta fila.";
            notice.hidden = false;
          }
        } finally {
          toggle.disabled = button.disabled = false;
        }
      };
      toggle.addEventListener("click", () => {
        if (toggle.getAttribute("aria-expanded") === "false") load(1);
        else {
          clear();
          toggle.setAttribute("aria-expanded", "false");
          mark.textContent = "+";
        }
      });
      heading.append(toggle);
    } else {
      heading.textContent = label;
    }
    row.append(heading, ...cells(node.values));
    body.insertBefore(row, before);
    return {heading, remove() { clear(); row.remove(); }};
  }

  matrix.rows.forEach(node => addRow(node, 0, null));
  const totalRow = el("tr", null, "finance-row-total");
  const total = el("th", "Total");
  total.scope = "row";
  totalRow.append(total, ...cells(matrix.total));
  table.tFoot.replaceChildren(totalRow);
}

function drawComerFin(payload) {
  const {source, period, dates, tables, selection} = payload;
  $("comerFrom").textContent = dates[0] ? displayDate(dates[0]) : "—";
  $("comerThrough").textContent = dates[1] ? displayDate(dates[1]) : "—";
  drawComerFinMatrix("comerSales", tables.sales, selection);
  drawComerFinMatrix("comerEntries", tables.entries, selection);
  showOrigin(source.report + " · " + source.company, [
    ["VENTAS", source.objects.sales],
    ["ASIENTOS", source.objects.entries],
    ["Calendario de Ventas", source.dateBounds.map(displayDate).join(" a ")],
    ["Lectura de Asientos", source.entriesDateBounds.map(displayDate).join(" a ")]
  ]);
  $("financeAnnounce").textContent = period.label + ". Matrices Ventas y Asientos.";
}
