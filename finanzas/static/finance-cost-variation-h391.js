"use strict";

const costPercent = new Intl.NumberFormat("es-CO", {
  style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2
});
const costShortMonth = new Intl.DateTimeFormat("es-CO", {month: "short", timeZone: "UTC"});
const costInteger = new Intl.NumberFormat("es-CO", {maximumFractionDigits: 0});
const costRatio = value => value === null ? null : costPercent.format(Number(value));
const costAmount = value => {
  if (value === null) return null;
  const amount = Number(value);
  return (amount < 0 ? "-$ " : "$ ") + costInteger.format(Math.abs(amount));
};

function costCells(values, {columns, measures}) {
  return values.map((value, index) => {
    const measure = measures[index % measures.length];
    const cell = visibleValue(measure === "MoM %" ? costRatio(value) : costAmount(value));
    if (columns[Math.floor(index / measures.length)].id.length === 4) cell.classList.add("er-period-total");
    return cell;
  });
}

function drawCostMatrix(matrix, period, getDetail) {
  const years = headerCells([matrix.levels[0]]);
  years.cells[0].rowSpan = 3;
  const months = el("tr");
  let last, yearCell;
  for (const column of matrix.columns) {
    if (last !== column.year) {
      yearCell = el("th", column.year, "er-column-group");
      yearCell.scope = "colgroup";
      yearCell.colSpan = matrix.measures.length;
      years.append(yearCell);
      last = column.year;
    } else yearCell.colSpan += matrix.measures.length;
    const month = el("th", column.label, "er-column-group");
    month.scope = "colgroup";
    month.colSpan = matrix.measures.length;
    if (column.id.length === 4) month.classList.add("er-period-total");
    months.append(month);
  }
  $("costMatrixHead").replaceChildren(years, months, headerCells(matrix.columns.flatMap(() => matrix.measures)));
  $("costMatrixContext").textContent = balanceRange(period);
  const body = $("costMatrixBody");
  body.setAttribute("aria-busy", "false");
  const notice = $("costMatrixMessage");
  notice.hidden = true;
  body.replaceChildren();
  const activeRequest = requestNumber;

  function addNode(node, level, before) {
    const row = el("tr");
    row.dataset.level = String(level);
    row.classList.toggle("finance-row-subtotal", node.hasChildren);
    const name = node.label || "(En blanco)";
    const label = el("th", null, "finance-cost-label");
    label.scope = "row";
    label.title = matrix.levels[level];
    label.style.setProperty("--cost-level", level);
    const children = [];
    let moreRow, moreButton, expanded = false, loading = false;
    const removeChildren = () => {
      children.splice(0).forEach(remove => remove());
      moreRow?.remove();
    };
    if (node.hasChildren) {
      const toggle = el("button", null, "finance-account-toggle");
      const icon = el("span", "+");
      toggle.type = "button";
      toggle.title = matrix.levels[level] + " · " + name;
      toggle.setAttribute("aria-expanded", "false");
      icon.setAttribute("aria-hidden", "true");
      toggle.append(icon, document.createTextNode(name));
      const setExpanded = value => {
        expanded = value;
        toggle.setAttribute("aria-expanded", String(value));
        icon.textContent = value ? "−" : "+";
      };
      const load = async page => {
        if (loading) return;
        loading = true;
        const button = page === 1 ? toggle : moreButton;
        button.disabled = true;
        notice.hidden = true;
        try {
          const data = await getDetail("detalle", {fila: node.id, pagina: page});
          if (activeRequest !== requestNumber || !row.isConnected) return;
          if (data.period !== period.id || data.parent !== node.id || data.page !== page) throw Error("detalle");
          moreRow?.remove();
          let insertion = row.nextElementSibling;
          while (insertion && Number(insertion.dataset.level) > level) insertion = insertion.nextElementSibling;
          let firstNew;
          for (const child of data.rows) {
            const added = addNode(child, level + 1, insertion);
            children.push(added.remove);
            firstNew ||= added.row;
          }
          setExpanded(true);
          if (page > 1) {
            // El botón paginado se reemplaza. Mantener el recorrido en las nuevas filas.
            const focus = firstNew?.querySelector("button") || firstNew?.cells[0];
            if (focus) {
              if (focus.tagName !== "BUTTON") focus.tabIndex = -1;
              focus.focus({preventScroll: true});
            }
          }
          if (data.hasNext) {
            moreRow = el("tr");
            moreRow.dataset.level = String(level + 1);
            const moreCell = el("th", null, "finance-cost-label");
            moreCell.style.setProperty("--cost-level", level + 1);
            moreCell.scope = "row";
            moreButton = el("button", "Ver más filas", "btn ghost");
            moreButton.type = "button";
            moreButton.addEventListener("click", () => load(page + 1));
            moreCell.append(moreButton);
            moreRow.append(moreCell);
            body.insertBefore(moreRow, insertion);
          }
        } catch {
          if (activeRequest === requestNumber && row.isConnected) {
            notice.textContent = "No se pudo leer el detalle de esta fila.";
            notice.hidden = false;
          }
        } finally {
          loading = false;
          button.disabled = false;
        }
      };
      toggle.addEventListener("click", () => {
        if (expanded) {
          removeChildren();
          setExpanded(false);
        } else load(1);
      });
      label.append(toggle);
    } else label.textContent = name;
    row.append(label, ...costCells(node.values, matrix));
    body.insertBefore(row, before);
    return {row, remove() {
      removeChildren();
      row.remove();
    }};
  }

  matrix.rows.forEach(node => addNode(node, 0, null));
  if (!matrix.rows.length) {
    notice.textContent = "Sin filas para los filtros aplicados.";
    notice.hidden = false;
  }
  const footer = el("tr", null, "finance-row-total");
  const total = el("th", "Total");
  total.scope = "row";
  footer.append(total, ...costCells(matrix.grandTotal, matrix));
  $("costMatrixTotal").replaceChildren(footer);
}

function drawCostLine(line, period, concept) {
  const primary = $("costLineAccount");
  const comparison = $("costLineCompare");
  primary.disabled = comparison.disabled = !line.series.length;
  if (!line.series.length) {
    chartResize?.abort();
    primary.replaceChildren();
    comparison.replaceChildren();
    $("costLineContext").textContent = period.label;
    $("costLineChart").replaceChildren(el("p", "Sin descripciones de cuenta para el corte.", "muted finance-cost-message"));
    $("costLineDataHead").replaceChildren();
    $("costLineDataBody").replaceChildren();
    return;
  }
  const primaryName = primary.selectedOptions[0]?.textContent;
  const comparisonName = comparison.value && comparison.selectedOptions[0]?.textContent;
  const label = item => item.name || "(En blanco)";
  const nameIndex = name => line.series.findIndex(item => label(item) === name);
  const firstMoving = line.series.findIndex(item => item.values.some(value => value !== null && Number(value) !== 0));
  const options = () => line.series.map((item, i) => new Option(label(item), i));
  primary.replaceChildren(...options());
  comparison.replaceChildren(new Option("Ninguna", ""), ...options());
  const selected = nameIndex(primaryName);
  primary.value = String(selected < 0 ? Math.max(firstMoving, 0) : selected);
  const compared = nameIndex(comparisonName);
  comparison.value = compared < 0 ? "" : String(compared);
  $("costLineContext").textContent = [period.label, "MoM %", concept].filter(Boolean).join(" · ");
  const draw = () => {
    for (const option of comparison.options) option.disabled = option.value === primary.value;
    if (primary.value === comparison.value) comparison.value = "";
    const ids = [primary.value, comparison.value].filter(id => id !== "");
    const series = ids.map((id, i) => ({
      key: id, label: label(line.series[id]), line: true,
      color: i === 0 ? "var(--navy)" : "var(--orange)", format: value => costRatio(value) ?? "—"
    }));
    const points = line.months.map((key, i) => {
      const date = new Date(key + "-01T00:00:00Z");
      const year = key.slice(0, 4);
      const point = {name: monthName.format(date) + " " + year,
        axisName: costShortMonth.format(date) + (period.id === HISTORY ? " " + year.slice(2) : "")};
      for (const id of ids) point[id] = line.series[id].values[i];
      return point;
    });
    chartResize?.abort();
    chartResize = new AbortController();
    $("costLineChart").replaceChildren(window.pacificSalesSummaryVisuals.columns(points, {
      series, amountLabel: "%", className: "cost-variation-plot", region: "Meses de la variación",
      plotLabel: "Variación mensual en porcentaje", categoryWidth: 60, resizeSignal: chartResize.signal,
      scrollNote: "Desplaza la gráfica para ver todos los meses."
    }));
    $("costLineDataHead").replaceChildren(headerCells(["Mes", ...series.map(item => item.label)]));
    $("costLineDataBody").replaceChildren(...points.map(point => {
      const row = el("tr");
      const month = el("th", point.name);
      month.scope = "row";
      row.append(month, ...series.map(item => visibleValue(costRatio(point[item.key]))));
      return row;
    }));
  };
  primary.onchange = draw;
  comparison.onchange = draw;
  draw();
}

function drawCostBars(items, period, getDetail, changeConcept) {
  const chart = $("costBarChart");
  const detail = $("costBarDetail");
  const notice = $("costBarMessage");
  const previous = $("costBarPrevious");
  const next = $("costBarNext");
  const count = $("costBarCount");
  const reset = $("costBarClear");
  const dataHead = $("costBarDataHead");
  const dataBody = $("costBarDataBody");
  chart.replaceChildren();
  dataHead.replaceChildren();
  dataBody.replaceChildren();
  count.textContent = "";
  notice.hidden = true;
  detail.setAttribute("aria-busy", "false");
  detail.open = false;
  detail.hidden = true;
  reset.hidden = true;
  reset.onclick = null;
  $("costBarContext").textContent = period.label;
  if (!items.length) {
    chart.append(el("p", "Sin movimientos para el corte.", "muted finance-cost-message"));
    return;
  }

  const min = Math.min(0, ...items.map(item => Number(item.value)));
  const max = Math.max(0, ...items.map(item => Number(item.value)));
  const scale = value => (value - min) / (max - min || 1) * 100;
  const zero = scale(0);
  const list = el("div", null, "finance-cost-bars");
  list.setAttribute("role", "group");
  list.setAttribute("aria-label", "Conceptos con movimiento");
  list.style.setProperty("--cost-zero", zero + "%");
  let selected = null, page = 1, token = 0;
  const activeRequest = requestNumber;
  const buttons = items.map((item, i) => {
    const button = el("button", null, "finance-cost-bar");
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    const track = el("span", null, "finance-cost-track");
    track.setAttribute("aria-hidden", "true");
    const signed = Number(item.value);
    const mark = el("span", null, "finance-cost-mark");
    mark.style.setProperty("--cost-from", Math.min(zero, scale(signed)) + "%");
    mark.style.setProperty("--cost-size", Math.abs(scale(signed) - zero) + "%");
    mark.classList.toggle("is-negative", signed < 0);
    track.append(mark);
    button.append(el("span", item.name, "finance-cost-bar-name"), track,
      el("span", costAmount(item.value), "finance-cost-bar-value"));
    button.addEventListener("click", () => choose(selected === i ? null : i));
    return button;
  });

  function choose(index) {
    if (selected !== null) buttons[selected].setAttribute("aria-pressed", "false");
    selected = index;
    token++;
    page = 1;
    notice.hidden = true;
    dataHead.replaceChildren();
    dataBody.replaceChildren();
    count.textContent = "";
    reset.hidden = detail.hidden = index === null;
    if (index === null) {
      detail.open = false;
      detail.setAttribute("aria-busy", "false");
      changeConcept(null);
      return;
    }
    buttons[index].setAttribute("aria-pressed", "true");
    changeConcept(items[index].name);
    if (detail.open) load(1);
  }

  async function load(requestedPage) {
    const revision = ++token;
    const {name} = items[selected];
    previous.disabled = next.disabled = true;
    notice.hidden = true;
    detail.setAttribute("aria-busy", "true");
    try {
      const data = await getDetail("concepto", {concepto: name, pagina: requestedPage});
      if (revision !== token || activeRequest !== requestNumber) return;
      if (data.period !== period.id || data.concept !== name || data.page !== requestedPage) throw Error("concepto");
      page = requestedPage;
      dataHead.replaceChildren(headerCells(data.fields));
      dataBody.replaceChildren(...data.rows.map(entry => {
        const row = el("tr");
        for (let i = 0; i < entry.length - 1; i++) row.append(el("td", entry[i] ?? "—"));
        row.append(visibleValue(costAmount(entry.at(-1))));
        return row;
      }));
      count.textContent = name + " · " + ((page - 1) * data.pageSize + 1) + "–" +
        ((page - 1) * data.pageSize + data.rows.length) + " de " + data.total;
      previous.disabled = page <= 1;
      next.disabled = !data.hasNext;
    } catch {
      if (revision === token && activeRequest === requestNumber) {
        notice.textContent = "No se pudo leer el detalle de este concepto.";
        notice.hidden = false;
        dataHead.replaceChildren();
        dataBody.replaceChildren();
        count.textContent = "";
      }
    } finally {
      if (revision === token && activeRequest === requestNumber) detail.setAttribute("aria-busy", "false");
    }
  }
  list.append(...buttons);
  chart.append(list);
  reset.onclick = () => {
    const button = buttons[selected];
    choose(null);
    button?.focus({preventScroll: true});
  };
  detail.ontoggle = () => { if (detail.open && selected !== null) load(1); };
  previous.onclick = () => load(page - 1);
  next.onclick = () => load(page + 1);
}

function drawCostVariation(payload, route = "variacion-centro-costo", {areaConceptSelection = false} = {}) {
  const {matrix, period, charts, source} = payload;
  const live = source.kind === "demo";
  const selectionKeys = dwhKeysForView();
  const getDetail = (kind, filters) => {
    const query = new URLSearchParams({period: period.id, ...filters});
    if (live) addDwhParams(query, payload.selection, selectionKeys);
    for (const expense of payload.selection?.expenses || []) query.append("gasto", expense);
    return getJson(`/api/finance/v1/${route}/${kind}?${query}`);
  };
  const revision = requestNumber;
  let matrixRequest = 0;
  $("costMatrixTitle").textContent = areaConceptSelection ? "Gastos Pacific por área" : "Gastos Pacific";
  drawCostMatrix(matrix, period, getDetail);
  drawCostLine(charts.line, period);
  drawCostBars(charts.bar, period, getDetail, async concept => {
    const accounts = concept === null ? null : new Set(charts.conceptAccounts[concept]);
    const line = accounts === null ? charts.line : {
      ...charts.line, series: charts.line.series.filter(item => accounts.has(item.name))
    };
    drawCostLine(line, period, concept);
    if (areaConceptSelection) {
      const request = ++matrixRequest;
      if (concept === null) {
        drawCostMatrix(matrix, period, getDetail);
        return;
      }
      const body = $("costMatrixBody");
      const notice = $("costMatrixMessage");
      body.setAttribute("aria-busy", "true");
      notice.hidden = true;
      try {
        const selected = await getDetail("matriz", {concepto: concept});
        if (request !== matrixRequest || revision !== requestNumber) return;
        if (selected.period !== period.id || !selected.rows.length) throw Error("concepto");
        drawCostMatrix(selected, period, (kind, filters) => getDetail(kind, {...filters, concepto: concept}));
        $("costMatrixContext").textContent = balanceRange(period) + " · " + concept;
      } catch {
        if (request === matrixRequest && revision === requestNumber) {
          drawCostMatrix(matrix, period, getDetail);
          notice.textContent = "No se pudo aplicar el concepto a la matriz.";
          notice.hidden = false;
        }
      }
    } else if (matrix.crossByConcept) {
      if (concept === null) {
        drawCostMatrix(matrix, period, getDetail);
      } else {
        const row = matrix.rows.find(item => item.label === concept);
        const indexes = row.values.flatMap((value, i) => value === null ? [] : [i]);
        const project = values => indexes.map(i => values[i]);
        const projectRows = rows => rows.map(item => ({...item, values: project(item.values)}));
        drawCostMatrix({...matrix, columns: project(matrix.columns), rows: projectRows([row]),
          grandTotal: project(row.values)}, period, async (kind, filters) => {
          const detail = await getDetail(kind, filters);
          return {...detail, rows: projectRows(detail.rows)};
        });
      }
    }
  });
  const [first, last] = live ? [payload.selection.desde, payload.selection.hasta] : source.dateBounds;
  const fields = [["Fecha desde", displayDate(first)], ["Hasta (inclusive)", displayDate(last)], ...payload.fixedFilters];
  if (live) {
    setDwhFilters(payload.selection);
    $("costFixedFilters").hidden = true;
    $("erCaptureNote").hidden = true;
    const expenses = payload.selection.expenses;
    const origin = expenses ? [...fields, ["Tipo de gasto", expenses.join(", ") || "Todos"]] : fields;
    showOrigin(source.report + " · " + source.company, origin, payload.rules);
  } else {
    const expenses = payload.selection?.expenses;
    const fixed = expenses ? fields.filter(([name]) => name !== "Gastos Pacific 2") : fields;
    drawRetainedFilters("costFixedFilters", "costCaptured", fixed);
    $("erCaptureNote").hidden = false;
    $("erCaptureNote").textContent = "Los campos de solo lectura muestran la selección de Power BI.";
    const origin = expenses ? [...fixed, ["Tipo de gasto", expenses.join(", ") || "Todos"]] : fixed;
    showOrigin(source.report + " · " + source.company, origin, payload.rules);
  }
  const groups = areaConceptSelection ? " áreas" : " conceptos";
  $("financeAnnounce").textContent = period.label + ". " + matrix.total + groups + " de Gastos Pacific.";
}
