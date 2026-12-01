(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const main = byId("mainContent");
  const form = byId("impoFilters");
  const error = byId("impoError");
  const parameter = byId("impoParameter");
  const dates = Array.from(form.querySelectorAll('input[type="date"]'));
  const draft = new URLSearchParams(JSON.parse(main.dataset.selection));
  let applied = new URLSearchParams(draft);
  let applyRequest;
  const numbers = [0, 1, 2, 3, 4].map((digits) => new Intl.NumberFormat("es-CO", {
    minimumFractionDigits: digits === 4 ? 0 : digits, maximumFractionDigits: digits,
  }));
  const percent = new Intl.NumberFormat("es-CO", {
    style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2,
  });

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  async function get(path, params, signal) {
    const response = await fetch(main.dataset.api + path + "?" + params, { cache: "no-store", signal });
    if (!response.ok) throw new Error("No se pudo cargar Comparativa Costos Impo para esta selección.");
    return response.json();
  }

  function showError(message) {
    error.textContent = message;
    error.hidden = false;
  }

  const filters = Array.from(form.querySelectorAll("[data-filter]"), (wrapper) => {
    const field = wrapper.dataset.filter;
    const menu = wrapper.querySelector("[popover]");
    const search = element("input");
    search.type = "search";
    search.placeholder = "Buscar";
    search.setAttribute("aria-label", "Buscar en " + wrapper.querySelector("label").textContent);
    search.hidden = true;
    menu.querySelector(".finance-dropdown-all").after(search);
    return { field, menu, search, trigger: wrapper.querySelector("button"), labels: new Map(),
      all: menu.querySelector(".finance-dropdown-all"), group: menu.querySelector(".finance-dropdown-list"),
      status: menu.querySelector("[role=status]") };
  });

  function caption(filter) {
    const values = draft.getAll(filter.field);
    const label = values.length > 1 ? values.length + " seleccionados"
      : values.length ? filter.labels.get(values[0]) ?? values[0] : "Todos";
    filter.trigger.firstElementChild.textContent = label;
    filter.trigger.title = label;
    filter.all.setAttribute("aria-pressed", String(values.length === 0));
  }

  function checkChoice(filter, value, label, onChange) {
    filter.labels.set(value, label);
    const input = element("input");
    input.type = "checkbox";
    input.checked = draft.getAll(filter.field).includes(value);
    input.addEventListener("change", () => {
      if (input.checked) draft.append(filter.field, value);
      else draft.delete(filter.field, value);
      caption(filter);
      onChange?.();
    });
    const node = element("label");
    node.append(input, label);
    return node;
  }

  function renderArticles(filter, branches) {
    const root = new Map();
    for (const branch of branches) {
      let level = root;
      for (const [token, label] of branch) {
        if (!level.has(token)) level.set(token, { label, children: new Map() });
        level = level.get(token).children;
      }
    }
    const update = () => {
      for (const item of filter.group.querySelectorAll(".cmp-article-option")) {
        const input = item.querySelector("input");
        let parent = item.closest("ul").parentElement.closest("li");
        let inherited = false;
        while (parent) {
          inherited ||= parent.querySelector("input").checked;
          parent = parent.closest("ul").parentElement.closest("li");
        }
        input.disabled = inherited;
      }
    };
    function render(level) {
      const list = element("ul", undefined, "cmp-article-tree");
      for (const [token, { label, children }] of level) {
        const li = element("li");
        const line = element("div", undefined, "cmp-article-option");
        if (children.size) {
          const subtree = render(children);
          subtree.hidden = !filter.search.value;
          const toggle = element("button", subtree.hidden ? "+" : "−", "cmp-article-toggle");
          toggle.type = "button";
          toggle.setAttribute("aria-label", "Niveles de " + label);
          toggle.setAttribute("aria-expanded", String(!subtree.hidden));
          toggle.addEventListener("click", () => {
            subtree.hidden = !subtree.hidden;
            toggle.textContent = subtree.hidden ? "+" : "−";
            toggle.setAttribute("aria-expanded", String(!subtree.hidden));
          });
          line.append(toggle);
          li.append(line, subtree);
        } else li.append(line);
        line.append(checkChoice(filter, token, label, update));
        list.append(li);
      }
      return list;
    }
    filter.group.replaceChildren(render(root));
    update();
  }

  async function loadOptions(filter) {
    filter.request?.abort();
    const request = new AbortController();
    filter.request = request;
    const params = new URLSearchParams(draft);
    params.set("campo", filter.field);
    if (filter.search.value) params.set("q", filter.search.value);
    filter.status.textContent = "Cargando opciones…";
    try {
      const data = await get("/opciones", params, request.signal);
      if (request.signal.aborted) return;
      filter.search.hidden = !filter.search.value && data.total <= 12
        && !["oc", "ref", "proveedor", "item"].includes(filter.field);
      if (data.branches) renderArticles(filter, data.branches);
      else filter.group.replaceChildren(...data.options.map(([value, label]) => checkChoice(filter, value, label)));
      filter.status.textContent = data.truncated || (data.options && data.total > data.options.length)
        ? "Usa Buscar para consultar las demás opciones." : data.total ? "" : "Sin opciones para esta selección.";
    } catch {
      if (!request.signal.aborted) filter.status.textContent = "No se pudieron cargar las opciones.";
    }
  }

  for (const filter of filters) {
    let debounce;
    filter.menu.addEventListener("toggle", ({ newState }) => {
      clearTimeout(debounce);
      const open = newState === "open";
      filter.trigger.setAttribute("aria-expanded", String(open));
      if (open) void loadOptions(filter);
      else filter.request?.abort();
    });
    filter.search.addEventListener("input", () => {
      clearTimeout(debounce);
      filter.request?.abort();
      filter.group.replaceChildren();
      debounce = setTimeout(() => void loadOptions(filter), 160);
    });
    filter.all.addEventListener("click", () => {
      clearTimeout(debounce);
      draft.delete(filter.field);
      filter.search.value = "";
      caption(filter);
      void loadOptions(filter);
    });
  }

  function renderPagination(view, data, unit) {
    const range = view.node.querySelector("[data-range]");
    const start = (data.page - 1) * data.pageSize + 1;
    range.textContent = data.total ? unit + " " + start + " a " + Math.min(start + data.pageSize - 1, data.total)
      + " de " + data.total : "0 " + unit.toLowerCase();
    view.buttons[0].disabled = data.page === 1;
    view.buttons[1].disabled = data.page * data.pageSize >= data.total;
  }

  function appendCell(row, tag, text, scope, className) {
    const cell = element(tag, text, className);
    if (scope) cell.scope = scope;
    row.append(cell);
    return cell;
  }

  function appendMeasures(row, values, fields) {
    values.forEach((value, i) => {
      const digits = fields[i % fields.length][1];
      const label = value === null ? "—" : digits === "percent" ? percent.format(value) : numbers[digits].format(value);
      appendCell(row, "td", label, "", "numeric");
    });
  }

  function renderMatrix(view, data) {
    view.data = data;
    const head = view.node.querySelector("thead");
    const body = view.node.querySelector("tbody");
    const foot = view.node.querySelector("tfoot");
    head.replaceChildren();
    body.replaceChildren();
    foot.replaceChildren();
    const grouping = head.insertRow();
    for (const label of data.columns) {
      appendCell(grouping, "th", label, "col").rowSpan = data.years.length ? 2 : 1;
    }
    if (data.years.length) {
      const fields = head.insertRow();
      for (const year of data.years) {
        appendCell(grouping, "th", String(year), "colgroup").colSpan = data.fields.length;
        for (const [name] of data.fields) appendCell(fields, "th", name, "col");
      }
    }
    for (const record of data.rows) {
      const row = body.insertRow();
      if (record.labels[1] === "Total") row.classList.add("impo-subtotal");
      for (let i = 0; i < data.columns.length; i++) {
        const label = record.labels[i] ?? "";
        const cell = appendCell(row, i === 0 ? "th" : "td", undefined, i === 0 ? "row" : "");
        if (record.node && record.control === i) {
          const toggle = element("button", record.opened ? "−" : "+", "impo-row-toggle");
          toggle.type = "button";
          toggle.dataset.node = record.node;
          toggle.setAttribute("aria-expanded", String(record.opened));
          toggle.setAttribute("aria-label", (record.opened ? "Contraer " : "Expandir ")
            + record.labels.slice(0, i + 1).join(" · "));
          cell.append(toggle);
        }
        cell.append(label);
      }
      appendMeasures(row, record.values, data.fields);
    }
    if (!data.rows.length) {
      appendCell(body.insertRow(), "td", "Sin datos para esta selección.").colSpan = data.columns.length + data.footer.length;
    } else {
      const total = foot.insertRow();
      appendCell(total, "th", "Total", "row").colSpan = data.columns.length;
      appendMeasures(total, data.footer, data.fields);
    }
    view.node.querySelector("[data-count]").textContent = data.total + (data.total === 1 ? " fila" : " filas");
    renderPagination(view, data, "Filas");
  }

  const matrices = new Map(Array.from(main.querySelectorAll("[data-panel]"), (node) => [
    node.dataset.panel, { node, buttons: Array.from(node.querySelectorAll("[data-step]")), toggles: new Set() },
  ]));
  const chart = { node: byId("impoChart"), buttons: Array.from(byId("impoChart").querySelectorAll("[data-step]")) };

  async function page(view, number, panel, toggle) {
    if (form.getAttribute("aria-busy") || !view.data || view.request) return;
    error.hidden = true;
    const request = new AbortController();
    view.request = request;
    const params = new URLSearchParams(applied);
    params.set("page", number);
    const toggles = new Set(view.toggles);
    if (toggle && !toggles.delete(toggle)) toggles.add(toggle);
    if (panel) {
      params.set("panel", panel);
      for (const node of toggles) params.append("abierto", node);
    }
    for (const button of view.buttons) button.disabled = true;
    try {
      const data = await get(panel ? "/filas" : "/mom", params, request.signal);
      if (request.signal.aborted) return;
      if (panel) {
        view.toggles = toggles;
        renderMatrix(view, data);
        const table = view.node.querySelector(".table-wrap");
        if (toggle) (view.node.querySelector('button[data-node="' + toggle + '"]') ?? table).focus();
        else table.scrollTop = 0;
      } else renderChart(data);
    } catch (failure) {
      if (!request.signal.aborted) {
        showError(failure.message);
        renderPagination(view, view.data, panel ? "Filas" : "Proveedores");
      }
    } finally {
      if (view.request === request) view.request = null;
    }
  }

  for (const [name, view] of matrices) {
    for (const button of view.buttons) {
      button.addEventListener("click", () => void page(view, view.data.page + Number(button.dataset.step), name));
    }
    view.node.addEventListener("click", (event) => {
      const toggle = event.target.closest("button[data-node]");
      if (toggle) void page(view, 1, name, toggle.dataset.node);
    });
  }
  for (const button of chart.buttons) {
    button.addEventListener("click", () => void page(chart, chart.data.page + Number(button.dataset.step)));
  }

  function readInputs() {
    for (const date of dates) date.value = draft.get(date.name) ?? "";
    parameter.value = draft.get("parametro") ?? "destino";
  }
  readInputs();
  for (const input of [...dates, parameter]) {
    input.addEventListener("change", () => {
      if (input.value && (input !== parameter || input.value !== "destino")) draft.set(input.name, input.value);
      else draft.delete(input.name);
    });
  }

  async function apply(updateLocation) {
    applyRequest?.abort();
    const request = new AbortController();
    applyRequest = request;
    for (const filter of filters) if (filter.menu.matches(":popover-open")) filter.menu.hidePopover();
    error.hidden = true;
    if (dates[0].value && dates[1].value && dates[0].value > dates[1].value) {
      showError("La fecha inicial debe ser anterior o igual a la fecha final.");
      form.removeAttribute("aria-busy");
      return;
    }
    for (const view of [...matrices.values(), chart]) {
      view.request?.abort();
      view.request = null;
    }
    const next = new URLSearchParams(draft);
    form.setAttribute("aria-busy", "true");
    try {
      const data = await get("/resumen", next, request.signal);
      if (request.signal.aborted) return;
      applied = next;
      for (const [field, value, label] of data.selected) {
        filters.find((filter) => filter.field === field).labels.set(value, label);
      }
      filters.forEach(caption);
      byId("impoNotice").hidden = data.momAvailable;
      byId("impoChartParam").textContent = data.parameter;
      chart.momAvailable = data.momAvailable;
      for (const [name, view] of matrices) {
        view.toggles.clear();
        renderMatrix(view, data.panels[name]);
        view.node.querySelector(".table-wrap").scrollTo(0, 0);
      }
      renderChart(data.chart);
      if (updateLocation) history.replaceState(null, "", location.pathname + "?" + (next.toString() || "seleccion=todas"));
    } catch (failure) {
      if (!request.signal.aborted) {
        showError(failure.message);
        for (const view of matrices.values()) if (view.data) renderPagination(view, view.data, "Filas");
        if (chart.data) renderPagination(chart, chart.data, "Proveedores");
      }
    } finally {
      if (!request.signal.aborted) form.removeAttribute("aria-busy");
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void apply(true);
  });
  byId("impoReset").addEventListener("click", () => {
    for (const key of new Set(draft.keys())) draft.delete(key);
    for (const filter of filters) filter.search.value = "";
    readInputs();
    void apply(true);
  });
  const palette = ["#1d385d", "#ac4625", "#176b66", "#7357a1", "#836100", "#305f81", "#a33a64", "#507128"];
  const canvas = chart.node.querySelector("canvas");
  const legend = byId("impoLegend");
  const chartEmpty = byId("impoChartEmpty");
  let plot;

  function drawChart() {
    if (canvas.hidden) return;
    const { periods, series } = chart.data;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = devicePixelRatio || 1;
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    const points = series.flatMap(([, values]) => values.filter((v) => v !== null).map(Number));
    const min = Math.min(0, ...points);
    const max = Math.max(0.01, ...points);
    const left = width < 450 ? 58 : 76;
    const right = width - 20;
    const x = (i) => periods.length === 1 ? (left + right) / 2 : left + i * (right - left) / (periods.length - 1);
    const y = (n) => 16 + (max - n) * (height - 48) / (max - min);
    plot = { x, width: right - left, left, length: periods.length };
    ctx.font = "11px system-ui";
    ctx.fillStyle = "#485c74";
    ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) {
      const n = min + (max - min) * i / 4;
      ctx.strokeStyle = "#dbe3ea";
      ctx.beginPath();
      ctx.moveTo(left, y(n));
      ctx.lineTo(right, y(n));
      ctx.stroke();
      ctx.fillText(percent.format(n), left - 6, y(n) + 4);
    }
    ctx.textAlign = "center";
    const interval = Math.ceil(periods.length / Math.max(1, Math.floor((right - left) / 72)));
    for (let i = 0; i < periods.length; i += interval) ctx.fillText(periods[i], x(i), height - 8);
    series.forEach(([, values], seriesIndex) => {
      ctx.strokeStyle = ctx.fillStyle = palette[seriesIndex];
      ctx.lineWidth = 2;
      let prior = null;
      values.forEach((value, i) => {
        if (value === null) {
          prior = null;
          return;
        }
        if (prior !== null) {
          ctx.beginPath();
          ctx.moveTo(x(i - 1), y(prior));
          ctx.lineTo(x(i), y(value));
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(x(i), y(value), 3, 0, 2 * Math.PI);
        ctx.fill();
        prior = value;
      });
    });
  }

  function renderChart(data) {
    chart.data = data;
    canvas.hidden = !data.series.length;
    canvas.title = "";
    chartEmpty.hidden = data.series.length > 0;
    chartEmpty.textContent = chart.momAvailable ? "Sin variación mensual para esta selección."
      : "Usa Year y Month para calcular MoM.";
    legend.replaceChildren(...data.series.map(([name], i) => {
      const item = element("li");
      const swatch = element("span", undefined, "impo-chart-swatch");
      swatch.style.backgroundColor = palette[i];
      swatch.setAttribute("aria-hidden", "true");
      item.append(swatch, name);
      return item;
    }));
    chart.node.querySelector(".cmp-pagination").hidden = data.total <= data.pageSize;
    renderPagination(chart, data, "Proveedores");
    drawChart();
  }

  new ResizeObserver(drawChart).observe(canvas);
  canvas.addEventListener("pointermove", (event) => {
    if (!plot) return;
    const index = Math.round((event.offsetX - plot.left) * (plot.length - 1) / plot.width);
    if (index < 0 || index >= plot.length) {
      canvas.title = "";
      return;
    }
    const values = chart.data.series.filter(([, points]) => points[index] !== null)
      .map(([name, points]) => name + " · " + percent.format(points[index]));
    canvas.title = [chart.data.periods[index], ...values].join("\n");
  });

  const routes = JSON.parse(main.dataset.routes);
  const catalogue = JSON.parse(main.dataset.views);
  window.pacificSalesViewCatalog.create({
    trigger: byId("dimCatalog"), moduleName: "Compras e Importaciones",
    pickerId: "compras2Catalog", searchId: "compras2CatalogSearch", shortNames: ["Todos", "Compras2"],
    reports: [{ name: "Compras2", views: catalogue.map((title) => [title, Object.hasOwn(routes, title) ? "dwh" : "pending"]) }],
    activeReport: () => 0,
    current: (_, index) => routes[catalogue[index]] === location.pathname,
    onSelect: (_, index) => { if (Object.hasOwn(routes, catalogue[index])) location.assign(routes[catalogue[index]]); },
    describe: () => ({ shape: "table", legend: "Compras2" }),
  });

  const source = byId("dimSourceDialog");
  let sourceTrigger;
  for (const button of document.querySelectorAll("[data-review]")) {
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", source.id);
    button.addEventListener("click", () => {
      sourceTrigger = button;
      source.showModal();
    });
  }
  byId("dimCloseSource").addEventListener("click", () => source.close());
  source.addEventListener("close", () => sourceTrigger?.focus());
  const sidebar = byId("sidebar");
  const menu = byId("menuBtn");
  const backdrop = byId("mobileBackdrop");
  const mobile = matchMedia("(max-width: 650px)");
  menu.querySelector("[data-icon]")?.classList.add("dim-menu-bars");
  function setMenu(open, focus = true) {
    sidebar.classList.toggle("open", open);
    backdrop.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    sidebar.inert = mobile.matches && !open;
    byId("appMain").inert = open;
    document.body.style.overflow = open ? "hidden" : "";
    if (focus) (open ? sidebar.querySelector(".nav-btn") : menu).focus();
  }
  menu.addEventListener("click", () => setMenu(true));
  backdrop.addEventListener("click", () => setMenu(false));
  mobile.addEventListener("change", () => setMenu(false, false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") setMenu(false);
  });
  setMenu(false, false);
  void apply(false);
})();
