"use strict";

const unitBudgetRoute = "ppto-un";
const unitBudgetCrossPattern = /^[0-9a-f]{64}(?:\.202[456](?:\.[1-9][0-9]*)?)?$/;
const isUnitBudget = (view = currentView) => view?.id === "RPT07-P07";
const unitBlocksPerPage = 12;
let unitBudgetColumnOrder = "";
let unitBudgetStart = 0;

function unitBudgetCells(values, blocks) {
  return blocks.flatMap(block => {
    const amounts = values.blocks[block.id] ?? [];
    return Array.from({length: 13}, (_, index) => payrollValue(amounts[index] ?? null, false, index === 12));
  });
}

function unitBudgetHeaders(table, blocks) {
  const years = el("tr");
  const units = el("tr");
  const keys = el("th", "Tipo / Cargo o concepto", "expense-budget-label");
  keys.rowSpan = blocks.length ? 3 : 1;
  keys.scope = "col";
  years.append(keys);
  const counts = new Map();
  for (const block of blocks) counts.set(block.year, (counts.get(block.year) ?? 0) + 1);
  for (const [year, count] of counts) {
    const heading = el("th", String(year));
    heading.scope = "colgroup";
    heading.colSpan = 13 * count;
    years.append(heading);
  }
  const months = Array.from({length: 12}, (_, month) => monthName.format(new Date(Date.UTC(2000, month, 1))));
  months.push("Total general");
  const periods = headerCells(blocks.flatMap(() => months));
  for (const [index, cell] of [...periods.cells].entries()) {
    if (index % 13 === 12) cell.classList.add("expense-budget-subtotal");
  }
  for (const block of blocks) {
    const heading = el("th", block.label);
    heading.scope = "colgroup";
    heading.colSpan = 13;
    units.append(heading);
  }
  table.tHead.replaceChildren(years, ...(blocks.length ? [units, periods] : []));
}

function drawUnitBudgetTable(model, selection) {
  const table = $("centerBudgetTypeTable");
  const order = model.columns.map(block => block.id).join(",");
  if (order !== unitBudgetColumnOrder) {
    unitBudgetColumnOrder = order;
    unitBudgetStart = 0;
    table.parentElement.scrollLeft = 0;
  }

  const blocks = model.columns.slice(unitBudgetStart, unitBudgetStart + unitBlocksPerPage);
  const hasMore = model.columns.length > unitBlocksPerPage;
  $("unitBudgetColumns").hidden = !hasMore;
  const previous = $("unitBudgetPrevious");
  const next = $("unitBudgetNext");
  previous.disabled = unitBudgetStart === 0;
  next.disabled = unitBudgetStart + blocks.length >= model.columns.length;
  if (hasMore) {
    const start = unitBudgetStart + 1;
    const finish = unitBudgetStart + blocks.length;
    $("unitBudgetRange").textContent = "Bloques " + start + " a " + finish + " de " + model.columns.length;
  }
  const move = step => {
    unitBudgetStart += step * unitBlocksPerPage;
    table.parentElement.scrollLeft = 0;
    drawUnitBudgetTable(model, selection);
    if (previous.disabled) next.focus();
    else if (next.disabled) previous.focus();
  };
  previous.onclick = () => move(-1);
  next.onclick = () => move(1);

  unitBudgetHeaders(table, blocks);
  centerBudgetBody(table.tBodies[0], model.rows, selection, "tipo", blocks);
  const footer = el("tr", null, "finance-row-total");
  const title = el("th", "Total", "expense-budget-label");
  title.scope = "row";
  title.style.setProperty("--expense-budget-depth", 0);
  footer.append(title, ...unitBudgetCells(model.totals, blocks));
  table.tFoot.replaceChildren(...(model.rows.length ? [footer] : []));
}
