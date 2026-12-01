"use strict";

(() => {
  const byId = (id) => document.getElementById(id);
  const app = byId("razonesApp");
  const heading = (app || document).querySelector(".sales-report-heading");
  if (heading && (app || byId("carteraFilters"))) {
    heading.querySelector('a[href="/pacific-web-demo/finanzas/"]')?.remove();
    void mountNavigation(app?.dataset.view || "RPT08-P02", heading).catch(() => {
      const notice = element("p", "No se pudo cargar el catálogo de Finanzas. Recarga la página.");
      notice.setAttribute("role", "status");
      heading.after(notice);
    });
  }
  if (!app) return;
  const view = app.dataset.view;
  const cartera = view === "RPT08-P01";
  const route = "/api/finance/v1/" + (cartera ? "cartera" : "ventas-cxc");
  const form = byId("razonesFilters");
  const fields = byId("razonesFields");
  const period = byId("razonesPeriod");
  const units = byId("razonesUnits");
  const unitList = byId("razonesUnitList");
  const third = byId("razonesThird");
  const from = byId("razonesFrom");
  const to = byId("razonesTo");
  const apply = byId("razonesApply");
  const status = byId("razonesStatus");
  const results = byId("razonesResults");
  const metrics = byId("razonesMetrics");
  const matrices = byId("razonesMatrices");
  const money = new Intl.NumberFormat("es-CO", {style: "currency", currency: "COP", maximumFractionDigits: 2});
  const decimal = new Intl.NumberFormat("es-CO", {maximumFractionDigits: 2});
  const days = new Intl.NumberFormat("es-CO", {maximumFractionDigits: 0});
  const date = new Intl.DateTimeFormat("es-CO", {day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC"});
  const cards = [
    ["days", "Días del período", days], ["sales", "Movimiento de ventas", money],
    ["opening", "Saldo inicial", money], ["closing", "Saldo final", money],
    ["average", "Promedio de cartera", money], ["turnover", "Rotación", decimal],
    ["indicator", "Indicador de cartera", decimal],
  ];
  let request;

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  async function mountNavigation(view, heading) {
    const [catalog] = await Promise.all([
      get("/api/finance/v1/catalog"),
      import("/pacific-web-demo/finanzas/static/sales-view-catalog.js"),
    ]);
    const activeReport = catalog.reports.findIndex((report) => report.id === "RPT08");
    const groups = catalog.reports.map((report) => catalog.views.filter((item) => item.report === report.id));
    const current = groups[activeReport]?.find((item) => item.id === view);
    if (!current) throw new Error("La vista no figura en Razones Financieras.");

    const open = (item) => location.assign("/pacific-web-demo/finanzas/?vista=" + encodeURIComponent(item.id));
    const nav = element("nav");
    nav.className = "sales-report-nav";
    nav.setAttribute("aria-label", "Informes de Finanzas");
    const tabs = element("div");
    tabs.id = "financeReportTabs";
    tabs.className = "sales-report-buttons";
    for (const [index, report] of catalog.reports.entries()) {
      const active = index === activeReport;
      const group = groups[index];
      const target = group.find((item) => item.state === "observed") || group[0];
      const button = element("button", report.label);
      button.type = "button";
      button.className = "sales-report-button";
      button.dataset.report = report.id;
      button.setAttribute("aria-pressed", String(active));
      if (!active && target) button.addEventListener("click", () => open(target));
      button.disabled = !active && !target;
      tabs.append(button);
    }
    nav.append(tabs);

    const trigger = element("button");
    trigger.id = "showCatalog";
    trigger.className = "btn view-catalog-trigger";
    trigger.type = "button";
    const icon = element("span");
    icon.className = "view-catalog-trigger-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.append(element("i"), element("i"), element("i"), element("i"));
    trigger.append(icon, "Cambiar vista");

    const dwh = new Set(catalog.dwhViews);
    const shortNames = {RPT06: "Financiero", RPT05: "Gastos", RPT07: "Presupuesto", RPT08: "Razones financieras"};
    window.pacificSalesViewCatalog.create({
      trigger, moduleName: "Finanzas", pickerId: "financeCatalog", searchId: "financeCatalogSearch",
      searchPlaceholder: "Ej. balance, cartera o presupuesto",
      shortNames: ["Todos", ...catalog.reports.map((report) => shortNames[report.id] || report.label)],
      reports: catalog.reports.map((report, index) => ({name: report.label,
        views: groups[index].map((item) => [item.name, item.state === "observed" ? "retained" : null])})),
      activeReport: () => activeReport,
      current: (index, position) => groups[index][position] === current,
      onSelect: (index, position) => open(groups[index][position]),
      describe: (index, position) => {
        const item = groups[index][position];
        return {description: item.group, legend: item.name, shape: "table",
          ...(dwh.has(item.id) ? {mode: "dwh"} : {})};
      },
    });
    heading.before(nav);
    heading.append(trigger);
  }

  function format(value, formatter) {
    return value == null ? "—" : formatter.format(value);
  }

  async function get(url, signal) {
    const response = await fetch(url, {signal});
    if (!response.ok) throw new Error("La selección solicitada no está disponible.");
    return response.json();
  }

  function selectedUnits() {
    return Array.from(unitList.querySelectorAll("input:checked"));
  }

  function summarizeUnits() {
    const choices = selectedUnits();
    const summary = byId("razonesUnitValue");
    if (choices.length === 0) summary.textContent = "Todas";
    else if (choices.length === 1) summary.textContent = choices[0].parentElement.textContent.trim();
    else summary.textContent = choices.length + " seleccionadas";
  }

  function filters() {
    const params = new URLSearchParams({periodo: period.value});
    const choices = selectedUnits();
    if (choices.length === 0) params.append("unidad", "todas");
    for (const choice of choices) params.append("unidad", choice.value);
    if (third.value) params.set("tercero", third.value);
    if (cartera && from.value) params.set("desde", from.value);
    if (cartera && to.value) params.set("hasta", to.value);
    return params;
  }

  function renderSource(source) {
    const name = source.mode === "dwh" ? "Datos de demostración" : source.label || "Origen de la lectura";
    const cut = source.through && "Asientos hasta " + date.format(new Date(source.through + "T00:00:00Z"));
    const sourceText = byId("financeSourceText");
    if (sourceText) sourceText.textContent = name;
    const company = byId("financeCompany");
    if (company && source.company) company.textContent = source.company;
    byId("razonesSource").textContent = [name, source.company, cut].filter(Boolean).join(" · ");
    const note = byId("razonesNote");
    note.textContent = [cut, source.comparisonNote].filter(Boolean).join(" · ");
    note.hidden = !note.textContent;
    if (cartera && source.through) {
      from.max = source.through;
      to.max = source.through;
    }
  }

  function renderMetrics(values) {
    metrics.hidden = !values;
    if (!values) return;
    metrics.replaceChildren(...cards.map(([field, label, formatter]) => {
      const card = element("article");
      card.className = "panel";
      card.append(element("p", label), element("strong", format(values[field], formatter)));
      return card;
    }));
  }

  function dataRow(heading, values, matrix) {
    const row = element("tr");
    const label = element("th");
    label.scope = "row";
    label.className = "razones-axis";
    label.append(heading);
    row.append(label);
    for (const [index] of matrix.columns.entries()) {
      for (const measure of matrix.measures) {
        const value = values?.[index]?.[measure.key];
        const cell = element("td", format(value, measure.format === "cop" ? money : days));
        row.append(cell);
      }
    }
    return row;
  }

  function statusRow(message, matrix) {
    const row = element("tr");
    const cell = element("td", message);
    cell.colSpan = matrix.columns.length * matrix.measures.length + 1;
    cell.setAttribute("role", "status");
    row.append(cell);
    row.className = "razones-row-status";
    return row;
  }

  function expandableRow(record, matrix, params, signal) {
    const label = record.label ?? "Sin tercero";
    const button = element("button", label);
    button.type = "button";
    button.className = "btn ghost razones-expand";
    button.setAttribute("aria-expanded", "false");
    const row = dataRow(button, record.values, matrix);
    let children = null;
    let notice = null;
    let loading = false;

    button.addEventListener("click", async () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      if (notice) notice.hidden = !open;
      if (children) children.forEach((child) => { child.hidden = !open; });
      if (!open || loading || children || signal.aborted) return;

      loading = true;
      notice?.remove();
      notice = statusRow("Cargando asientos…", matrix);
      row.after(notice);
      const selection = new URLSearchParams(params);
      selection.set("tercero", record.id);
      try {
        const payload = await get(route + "-asientos?" + selection, signal);
        if (signal.aborted) return;
        children = payload.rows.map((entry) => {
          const detail = dataRow(entry.label ?? "Sin asiento", entry.values, matrix);
          detail.className = "razones-asiento";
          return detail;
        });
        if (children.length === 0) children.push(statusRow("Sin asientos para la selección.", matrix));
        children.forEach((child) => {
          child.hidden = button.getAttribute("aria-expanded") !== "true";
        });
        notice.replaceWith(...children);
        notice = null;
      } catch {
        if (!signal.aborted) notice.cells[0].textContent = "No se pudieron cargar los asientos. Vuelve a abrir el tercero.";
      } finally {
        loading = false;
      }
    });
    return row;
  }

  function matrixHead(table, matrix) {
    const first = element("tr");
    const axis = element("th", cartera && matrix.measures[0].key === "sales" ? "Tercero / Asiento" : "Tercero");
    const grouped = matrix.measures.length > 1;
    axis.scope = "col";
    axis.className = "razones-axis";
    axis.rowSpan = grouped ? 2 : 1;
    first.append(axis);
    const second = element("tr");
    if (grouped) table.append(element("colgroup"));
    for (const {label} of matrix.columns) {
      const column = element("th", label);
      column.scope = grouped ? "colgroup" : "col";
      column.colSpan = matrix.measures.length;
      first.append(column);
      if (grouped) {
        const group = element("colgroup");
        group.span = matrix.measures.length;
        table.append(group);
        for (const measure of matrix.measures) {
          const field = element("th", measure.label);
          field.scope = "col";
          second.append(field);
        }
      }
    }
    const head = table.createTHead();
    head.append(first);
    if (grouped) head.append(second);
  }

  function renderMatrix(matrix, params, signal) {
    const panel = element("section");
    panel.className = "panel razones-matrix";
    const headline = element("div");
    headline.className = "panel-head";
    const title = element("h3", matrix.title);
    title.id = "razonesMatrix-" + matrix.id;
    headline.append(title);

    const wrap = element("div");
    wrap.className = "table-wrap razones-scroll";
    wrap.tabIndex = 0;
    wrap.setAttribute("role", "region");
    wrap.setAttribute("aria-labelledby", title.id);
    const table = element("table");
    table.setAttribute("aria-labelledby", title.id);
    matrixHead(table, matrix);

    const body = table.createTBody();
    const rows = matrix.rows.map((row) => row.expandable && cartera
      ? expandableRow(row, matrix, params, signal)
      : dataRow(row.label ?? "Sin tercero", row.values, matrix));
    if (rows.length > 0) body.append(...rows);
    else body.append(statusRow("Sin resultados para la selección.", matrix));
    table.createTFoot().append(dataRow("Total general", matrix.total, matrix));
    wrap.append(table);
    panel.append(headline, wrap);
    return panel;
  }

  async function load(params) {
    request?.abort();
    const controller = new AbortController();
    request = controller;
    apply.disabled = true;
    status.hidden = false;
    status.textContent = "Calculando la selección…";
    results.hidden = true;
    form.setAttribute("aria-busy", "true");
    try {
      const payload = await get(route + "?" + params, controller.signal);
      if (controller.signal.aborted) return;
      if (payload.view !== view) throw new Error("La respuesta no corresponde a esta vista.");
      renderMetrics(payload.metrics);
      matrices.replaceChildren(...payload.matrices.map((matrix) => renderMatrix(matrix, params, controller.signal)));
      renderSource(payload.source);
      results.hidden = false;
      status.textContent = "";
      status.hidden = true;
    } catch (error) {
      if (!controller.signal.aborted) status.textContent = error.message;
    } finally {
      if (request === controller) {
        apply.disabled = false;
        form.setAttribute("aria-busy", "false");
      }
    }
  }

  function closeUnits(focus) {
    if (!units.open) return;
    units.open = false;
    if (focus) units.querySelector("summary").focus();
  }

  const originToggle = byId("financeOriginToggle");
  const origin = byId("financeOrigin");
  originToggle?.addEventListener("click", () => {
    origin.hidden = !origin.hidden;
    originToggle.setAttribute("aria-expanded", String(!origin.hidden));
  });
  const sidebar = byId("financeSidebar");
  const navToggle = byId("financeNavToggle");
  const backdrop = byId("financeNavBackdrop");
  function sidebarOpen(open) {
    sidebar.classList.toggle("open", open);
    backdrop.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    backdrop.hidden = !open;
  }
  if (sidebar && navToggle && backdrop) {
    navToggle.addEventListener("click", () => sidebarOpen(navToggle.getAttribute("aria-expanded") !== "true"));
    backdrop.addEventListener("click", () => sidebarOpen(false));
  }

  document.addEventListener("click", (event) => {
    if (!units.contains(event.target)) closeUnits(false);
  });
  units.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && units.open) {
      event.preventDefault();
      closeUnits(true);
    }
  });
  byId("razonesAllUnits").addEventListener("click", () => {
    selectedUnits().forEach((input) => { input.checked = false; });
    summarizeUnits();
    closeUnits(true);
  });
  unitList.addEventListener("change", summarizeUnits);
  period.addEventListener("change", () => {
    from.value = "";
    to.value = "";
    to.setCustomValidity("");
  });
  [from, to].forEach((input) => input.addEventListener("input", () => to.setCustomValidity("")));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (cartera && from.value && to.value && from.value > to.value) {
      to.setCustomValidity("La fecha hasta debe ser igual o posterior a la fecha desde.");
      to.reportValidity();
      return;
    }
    closeUnits(false);
    void load(filters());
  });

  async function init() {
    try {
      const options = await get(route + "-opciones");
      period.replaceChildren(...options.periods.map(({id, label}) => new Option(label, id)));
      period.value = options.defaultPeriod;
      third.append(new Option("Todos", ""), ...options.thirds.map(({id, label}) => new Option(label, id)));
      const defaults = new Set(options.defaultUnits.map(String));
      unitList.replaceChildren(...options.units.map(({id, label}) => {
        const item = element("label");
        const box = element("input");
        box.type = "checkbox";
        box.value = id;
        box.checked = defaults.has(String(id));
        item.append(box, element("span", label));
        return item;
      }));
      summarizeUnits();
      app.querySelectorAll("[data-razones-date]").forEach((field) => { field.hidden = !cartera; });
      fields.disabled = false;
      await load(filters());
    } catch (error) {
      status.textContent = error.message;
    }
  }

  void init();
})();
