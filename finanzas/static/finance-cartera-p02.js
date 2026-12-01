"use strict";

(() => {
  const byId = (id) => document.getElementById(id);
  const route = "/api/finance/v1/cartera-vendedor";
  const periods = byId("carteraPeriod");
  const sellers = byId("carteraSeller");
  const thirds = byId("carteraThird");
  const apply = byId("carteraApply");
  const status = byId("carteraStatus");
  const metrics = byId("carteraMetrics");
  const matrix = byId("carteraMatrix");
  const table = byId("carteraTable");
  const money = new Intl.NumberFormat("es-CO", {style: "currency", currency: "COP", maximumFractionDigits: 2});
  const decimal = new Intl.NumberFormat("es-CO", {maximumFractionDigits: 2});
  const days = new Intl.NumberFormat("es-CO");
  const date = new Intl.DateTimeFormat("es-CO", {month: "short", year: "numeric", timeZone: "UTC"});
  const labels = [
    ["days", "Días del período", days], ["sales", "Movimiento de ventas", money],
    ["opening", "Saldo inicial", money], ["closing", "Saldo final", money],
    ["average", "Promedio de cartera", money], ["turnover", "Rotación", decimal],
    ["indicator", "Indicador de cartera", decimal],
  ];

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function fill(select, rows, emptyLabel) {
    const previous = select.value;
    const start = emptyLabel === undefined ? [] : [new Option(emptyLabel, "")];
    select.replaceChildren(...start, ...rows.map(({id, label}) => new Option(label, id)));
    if ([...select.options].some((item) => item.value === previous)) select.value = previous;
  }

  function format(value, formatter) {
    return value === null ? "—" : formatter.format(Number(value));
  }

  function monthLabel(value) {
    return date.format(new Date(value + "-01T00:00:00Z"));
  }

  async function fetchJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error("El corte solicitado no está disponible.");
    return response.json();
  }

  function dataRow(heading, values, className) {
    const row = element("tr");
    const label = element("th");
    label.scope = "row";
    if (className) label.className = className;
    label.append(heading);
    row.append(label, ...values.map((value) => element("td", format(value, days))));
    return row;
  }

  function render(payload) {
    const {source} = payload;
    byId("financeSourceText").textContent = source.label;
    byId("financeCompany").textContent = source.company;
    byId("carteraSource").textContent =
      [source.label, source.units, `Asientos hasta ${source.through}`, source.assignmentCut, source.note]
        .filter(Boolean).join(" · ");

    metrics.replaceChildren(...labels.map(([field, label, formatter]) => {
      const card = element("article");
      card.className = "panel";
      card.append(element("p", label), element("strong", format(payload.metrics[field], formatter)));
      return card;
    }));
    const heading = element("tr");
    for (const label of ["Vendedor / Tercero", ...payload.periods.map(monthLabel)]) {
      const col = element("th", label);
      col.scope = "col";
      heading.append(col);
    }
    table.tHead.replaceChildren(heading);
    const rows = payload.matrix.rows.flatMap((seller) => {
      const toggle = element("button", seller.seller);
      toggle.type = "button";
      toggle.className = "btn ghost";
      toggle.setAttribute("aria-expanded", "false");
      const children = seller.thirds.map((third) => {
        const row = dataRow(third.third, third.values, "cartera-third");
        row.hidden = true;
        return row;
      });
      toggle.addEventListener("click", () => {
        const open = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!open));
        children.forEach((row) => { row.hidden = open; });
      });
      return [dataRow(toggle, seller.values, "cartera-seller"), ...children];
    });
    table.tBodies[0].replaceChildren(...rows);
    table.tFoot.replaceChildren(dataRow("Total general", payload.matrix.total));
    metrics.hidden = false;
    matrix.hidden = false;
    status.hidden = rows.length > 0;
    status.textContent = rows.length ? "" : "La selección no contiene pares con indicador distinto de cero.";
  }

  async function load() {
    apply.disabled = true;
    status.hidden = false;
    status.textContent = "Calculando Cartera…";
    metrics.hidden = true;
    matrix.hidden = true;
    try {
      const filters = new URLSearchParams({periodo: periods.value});
      if (sellers.value) filters.set("vendedor", sellers.value);
      if (thirds.value) filters.set("tercero", thirds.value);
      render(await fetchJson(route + "?" + filters));
    } catch (error) {
      status.textContent = error.message;
    } finally {
      apply.disabled = false;
    }
  }

  function toggleDisclosure(button, panel) {
    panel.hidden = !panel.hidden;
    button.setAttribute("aria-expanded", String(!panel.hidden));
  }

  byId("financeOriginToggle").addEventListener("click", () => {
    toggleDisclosure(byId("financeOriginToggle"), byId("financeOrigin"));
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
  navToggle.addEventListener("click", () => sidebarOpen(navToggle.getAttribute("aria-expanded") !== "true"));
  backdrop.addEventListener("click", () => sidebarOpen(false));

  byId("carteraFilters").addEventListener("submit", (event) => {
    event.preventDefault();
    void load();
  });

  async function init() {
    try {
      const options = await fetchJson(route + "-opciones");
      const choices = options.periods.map((id) => ({id, label: monthLabel(id)}));
      if (options.annual) choices.unshift({id: options.annual, label: options.annual + " · Selección anual"});
      fill(periods, choices);
      periods.value = options.default;
      fill(sellers, options.sellers, "Todos");
      const updateThirds = () => fill(thirds, options.thirds.filter((row) =>
        !sellers.value || row.seller === sellers.value), "Todos");
      sellers.addEventListener("change", updateThirds);
      updateThirds();
      [periods, sellers, thirds].forEach((select) => { select.disabled = false; });
      await load();
    } catch (error) {
      status.textContent = error.message;
    }
  }

  const script = document.currentScript?.src;
  if (script && new URL(script).pathname.startsWith("/pacific-web-demo/finanzas/static/")) {
    void import("/pacific-web-demo/finanzas/static/finance-razones.js").catch((error) => {
      console.warn("No se pudo cargar la navegación de Razones Financieras.", error);
    });
  }

  void init();
})();
