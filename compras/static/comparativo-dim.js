(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const main = byId("mainContent");
  const api = main.dataset.api;
  const form = byId("cmpFilters");
  const error = byId("cmpError");
  const filters = mountFilters();
  const panels = new Map(Array.from(main.querySelectorAll("[data-panel]"), (node) => {
    const name = node.dataset.panel;
    byId(`cmp-panel-${name}`).hidden = false;
    node.querySelector(".cmp-detail")?.remove();
    return [name, { node, page: 1, request: null }];
  }));
  const draft = new URLSearchParams(JSON.parse(main.dataset.selection));
  let applied = new URLSearchParams(draft);
  let summary;
  let selectionRequest;
  const formatters = [0, 1, 2, 3, 4].map((digits) => new Intl.NumberFormat("es-CO", {
    minimumFractionDigits: digits === 4 ? 2 : digits,
    maximumFractionDigits: digits,
  }));

  function mountFilters() {
    const controls = [];
    const grid = document.createElement("div");
    grid.className = "sales-inline-filter-grid";
    for (const wrapper of form.querySelectorAll(":scope > .filter")) {
      wrapper.classList.replace("filter", "sales-inline-filter");
      wrapper.classList.add("sales-control");
      grid.append(wrapper);
      const disclosure = wrapper.querySelector("[data-filter]");
      if (!disclosure) continue;

      const field = disclosure.dataset.filter;
      const hierarchical = disclosure.hasAttribute("data-hierarchical");
      const label = wrapper.querySelector("label");
      const value = disclosure.querySelector("summary span");
      const menu = disclosure.querySelector(".cmp-filter-options");
      const search = menu.querySelector("input[type=search]");
      const group = menu.querySelector("[role=group]");
      const status = menu.querySelector("[role=status]");
      menu.id = `cmp-${field}-options`;
      menu.className = "finance-dropdown-options cmp-filter-options";
      menu.setAttribute("popover", "auto");
      menu.setAttribute("role", "group");
      menu.setAttribute("aria-labelledby", label.id);
      menu.setAttribute("autofocus", "");
      menu.tabIndex = 0;
      group.removeAttribute("role");
      group.removeAttribute("aria-labelledby");
      group.className = "finance-dropdown-list";
      status.className = "finance-dropdown-status";

      const all = document.createElement("button");
      all.className = "finance-dropdown-all";
      all.type = "button";
      all.textContent = "Todos";
      menu.prepend(all);

      const trigger = document.createElement("button");
      trigger.className = "finance-dropdown-trigger";
      trigger.type = "button";
      trigger.id = `cmp-${field}-trigger`;
      label.htmlFor = trigger.id;
      trigger.setAttribute("aria-labelledby", `${label.id} ${value.id}`);
      trigger.setAttribute("aria-expanded", "false");
      trigger.setAttribute("aria-controls", menu.id);
      trigger.setAttribute("popovertarget", menu.id);
      trigger.append(value);
      disclosure.replaceWith(trigger, menu);
      controls.push({ field, hierarchical, trigger, value, menu, search, group, status, all });
    }
    const actions = document.createElement("div");
    actions.className = "sales-inline-filter-actions";
    byId("cmpReset").className = "btn ghost";
    actions.append(...form.querySelectorAll(":scope > button"));
    form.classList.remove("filters", "dim-report-filters");
    form.classList.add("panel", "sales-inline-filters");
    form.replaceChildren(grid, actions);
    return controls;
  }

  function format(value, digits) {
    if (digits === null) return "Por conciliar";
    if (value === null) return "Sin dato";
    return formatters[digits].format(value);
  }

  async function get(path, params, signal) {
    const response = await fetch(api + path + "?" + params, { cache: "no-store", signal });
    if (!response.ok) throw new Error("La consulta de Comparativo DIM no está disponible.");
    return response.json();
  }

  function showError(failure) {
    if (failure.name === "AbortError") return;
    error.textContent = failure.message;
    error.hidden = false;
  }

  function cell(row, name, text) {
    const node = document.createElement(name);
    node.textContent = text;
    row.append(node);
    return node;
  }

  function numericCells(row, values, fields, total = false) {
    values.forEach((value, index) => {
      const digits = fields[index % fields.length][1];
      const text = digits === null && !total ? "—" : format(value, digits);
      cell(row, "td", text).classList.add("numeric");
    });
  }

  function writeHead(panel, info, years) {
    const head = panel.node.querySelector("thead");
    head.replaceChildren();
    const row = head.insertRow();
    const name = cell(row, "th", info.label);
    name.scope = "col";
    if (panel === panels.get("trm")) {
      cell(row, "th", "TRM").scope = "col";
      return;
    }
    const groups = [...years, "Total"];
    if (info.fields.length === 1) {
      for (const year of groups) cell(row, "th", year).scope = "col";
      return;
    }
    name.rowSpan = 2;
    const labels = head.insertRow();
    for (const year of groups) {
      const group = cell(row, "th", year);
      group.colSpan = info.fields.length;
      group.scope = "colgroup";
      for (const [field] of info.fields) cell(labels, "th", field).scope = "col";
    }
  }

  function writeTotal(panel, info) {
    const foot = panel.node.querySelector("tfoot");
    foot.replaceChildren();
    const row = foot.insertRow();
    cell(row, "th", "Total").scope = "row";
    numericCells(row, info.total, info.fields, true);
  }

  function resetPanel(panel, info) {
    panel.request?.abort();
    panel.page = 1;
    panel.node.querySelector("tbody").replaceChildren();
    panel.node.querySelector("[data-count]").textContent = `${info.count} ${info.count === 1 ? "fila" : "filas"}`;
    panel.node.querySelector("[data-range]").textContent = "";
    writeHead(panel, info, summary.years);
    writeTotal(panel, info);
  }

  async function loadPage(name, page) {
    const panel = panels.get(name);
    panel.request?.abort();
    const controller = new AbortController();
    panel.request = controller;
    const params = new URLSearchParams(applied);
    params.set("panel", name);
    params.set("page", page);
    const range = panel.node.querySelector("[data-range]");
    const buttons = Array.from(panel.node.querySelectorAll("[data-step]"));
    for (const button of buttons) button.disabled = true;
    range.textContent = "Cargando filas…";
    try {
      const data = await get("/filas", params, controller.signal);
      if (controller.signal.aborted) return;
      const detail = panel.node.querySelector("tbody");
      detail.replaceChildren();
      for (const [label, ...values] of data.rows) {
        const row = detail.insertRow();
        cell(row, "th", label).scope = "row";
        numericCells(row, values, summary.panels[name].fields);
      }
      if (!data.rows.length) {
        cell(detail.insertRow(), "td", "Sin datos para esta selección.").colSpan = summary.panels[name].total.length + 1;
      }
      panel.page = data.page;
      const start = (data.page - 1) * data.pageSize;
      range.textContent = data.total ? `Filas ${start + 1} a ${start + data.rows.length} de ${data.total}` : "0 filas";
      buttons[0].disabled = data.page === 1;
      buttons[1].disabled = start + data.rows.length >= data.total;
    } catch (failure) {
      if (controller.signal.aborted) return;
      range.textContent = "No se pudieron cargar las filas.";
      showError(failure);
    }
  }

  const optionRequests = new WeakMap();

  function caption(filter, labels) {
    const values = draft.getAll(filter.field);
    filter.value.textContent = values.length > 1 ? `${values.length} seleccionados`
      : values.length ? labels.get(values[0]) ?? values[0] : "Todos";
    filter.trigger.title = filter.value.textContent;
    filter.all.setAttribute("aria-pressed", String(values.length === 0));
  }

  function articleOptions(group, filter, branches) {
    const roots = new Map();
    const labels = new Map();
    for (const branch of branches) {
      let children = roots;
      branch.forEach(([value, label], level) => {
        labels.set(value, label);
        if (!children.has(value)) children.set(value, { value, label, level, children: new Map() });
        children = children.get(value).children;
      });
    }

    function sync(nodes, selected, inherited = false) {
      for (const node of nodes.values()) {
        const direct = selected.has(node.value) || selected.has(node.legacy);
        node.checkbox.disabled = inherited;
        node.checkbox.checked = inherited || direct;
        node.checkbox.indeterminate = !inherited && !direct && node.keys.some((key) => selected.has(key));
        sync(node.children, selected, inherited || direct);
      }
    }

    function render(nodes) {
      const list = document.createElement("ul");
      list.className = "cmp-article-tree";
      for (const node of nodes.values()) {
        const entry = document.createElement("li");
        entry.dataset.articleLevel = node.level + 1;
        const line = document.createElement("div");
        line.className = "cmp-article-option";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        node.checkbox = checkbox;
        const label = document.createElement("label");
        label.append(checkbox, node.label);
        node.legacy = node.level === 2 ? node.label : null;
        node.keys = node.legacy ? [node.value, node.legacy] : [node.value];
        if (node.legacy) labels.set(node.legacy, node.label);
        if (node.children.size) {
          const nested = render(node.children);
          nested.hidden = true;
          for (const child of node.children.values()) node.keys.push(...child.keys);
          const toggle = document.createElement("button");
          toggle.className = "cmp-article-toggle";
          toggle.type = "button";
          function show(open) {
            nested.hidden = !open;
            toggle.textContent = open ? "▾" : "▸";
            toggle.setAttribute("aria-expanded", String(open));
            toggle.setAttribute("aria-label", (open ? "Contraer " : "Expandir ") + node.label);
          }
          show(false);
          toggle.addEventListener("click", () => show(nested.hidden));
          line.append(toggle);
          entry.append(line, nested);
        } else {
          entry.append(line);
        }
        checkbox.addEventListener("change", () => {
          for (const key of node.keys) draft.delete("item", key);
          if (checkbox.checked) draft.append("item", node.value);
          sync(roots, new Set(draft.getAll("item")));
          caption(filter, labels);
        });
        line.append(label);
        list.append(entry);
      }
      return list;
    }

    group.replaceChildren(render(roots));
    sync(roots, new Set(draft.getAll("item")));
  }

  async function loadOptions(filter) {
    optionRequests.get(filter)?.abort();
    const request = new AbortController();
    optionRequests.set(filter, request);
    const { field, search, status, group, hierarchical } = filter;
    const params = new URLSearchParams(draft);
    params.set("campo", field);
    if (hierarchical) params.set("jerarquia", "1");
    if (search.value) params.set("q", search.value);
    status.textContent = "Cargando opciones…";
    try {
      const result = await get("/opciones", params, request.signal);
      if (request.signal.aborted) return;
      search.hidden = !search.value && result.total <= 12 && !["item", "oc", "ref"].includes(field);
      if (hierarchical) {
        articleOptions(group, filter, result.branches);
        status.textContent = result.truncated ? "Usa Buscar para consultar las demás opciones."
          : result.branches.length ? "" : "Sin opciones para esta selección.";
        return;
      }
      const labels = new Map(result.options);
      const options = Array.from(labels, ([value, label]) => {
        const option = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = draft.getAll(field).includes(value);
        checkbox.addEventListener("change", () => {
          if (checkbox.checked) draft.append(field, value);
          else draft.delete(field, value);
          caption(filter, labels);
        });
        option.append(checkbox, label);
        return option;
      });
      group.replaceChildren(...options);
      status.textContent = result.total > result.options.length ? "Usa Buscar para consultar las demás opciones."
        : result.options.length ? "" : "Sin opciones para esta selección.";
    } catch (failure) {
      if (!request.signal.aborted) status.textContent = "No se pudieron cargar las opciones.";
    }
  }

  function closeFilters() {
    for (const { menu } of filters) {
      if (menu.matches(":popover-open")) menu.hidePopover();
    }
  }

  async function apply(updateUrl) {
    selectionRequest?.abort();
    for (const panel of panels.values()) panel.request?.abort();
    closeFilters();
    const request = new AbortController();
    selectionRequest = request;
    const next = new URLSearchParams(draft);
    error.hidden = true;
    form.setAttribute("aria-busy", "true");
    try {
      const result = await get("/resumen", next, request.signal);
      if (request.signal.aborted) return;
      applied = next;
      summary = result;
      for (const filter of filters) {
        caption(filter, new Map(summary.selected.filter(([name]) => name === filter.field)
          .map(([, value, label]) => [value, label])));
      }
      main.querySelectorAll("[data-indicator]").forEach((node, i) => {
        const value = summary.cards[i];
        node.textContent = i === 0 ? value ?? "Sin dato" : format(value, [0, 2, 0, 4, 0, 0, 0][i]);
      });
      for (const [name, panel] of panels) {
        resetPanel(panel, summary.panels[name]);
        void loadPage(name, 1);
      }
      if (updateUrl) history.replaceState(null, "", location.pathname + "?" + (applied.toString() || "seleccion=todas"));
    } catch (failure) {
      showError(failure);
    } finally {
      if (!request.signal.aborted) form.removeAttribute("aria-busy");
    }
  }

  for (const filter of filters) {
    const { menu, trigger, search, group, all } = filter;
    let timer;
    menu.addEventListener("toggle", (event) => {
      clearTimeout(timer);
      const open = event.newState === "open";
      trigger.setAttribute("aria-expanded", String(open));
      if (open) void loadOptions(filter);
      else optionRequests.get(filter)?.abort();
    });
    search.addEventListener("input", () => {
      clearTimeout(timer);
      optionRequests.get(filter)?.abort();
      group.replaceChildren();
      timer = setTimeout(() => void loadOptions(filter), 160);
    });
    all.addEventListener("click", () => {
      clearTimeout(timer);
      draft.delete(filter.field);
      search.value = "";
      caption(filter, new Map());
      void loadOptions(filter);
    });
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void apply(true);
  });
  byId("cmpReset").addEventListener("click", () => {
    for (const name of new Set(draft.keys())) draft.delete(name);
    for (const { search } of filters) search.value = "";
    void apply(true);
  });

  for (const [name, panel] of panels) {
    for (const button of panel.node.querySelectorAll("[data-step]")) {
      button.addEventListener("click", () => {
        if (!form.hasAttribute("aria-busy")) void loadPage(name, panel.page + Number(button.dataset.step));
      });
    }
  }

  const routes = new Map([
    ["Documento de Importación DIM", "/pacific-web-demo/compras/dim/"], ["Comparativo DIM", location.pathname],
    ...Object.entries(JSON.parse(main.dataset.routes ?? "{}")),
  ]);
  const catalogue = JSON.parse(main.dataset.views);
  window.pacificSalesViewCatalog.create({
    trigger: byId("dimCatalog"), moduleName: "Compras e Importaciones",
    pickerId: "compras2Catalog", searchId: "compras2CatalogSearch", shortNames: ["Todos", "Compras2"],
    reports: [{ name: "Compras2", views: catalogue.map((title) => [title, routes.has(title) ? "dwh" : "pending"]) }],
    activeReport: () => 0,
    current: (_, index) => catalogue[index] === "Comparativo DIM",
    onSelect: (_, index) => { if (routes.has(catalogue[index])) location.assign(routes.get(catalogue[index])); },
    describe: () => ({ shape: "table", legend: "Compras2" }),
  });

  const source = byId("dimSourceDialog");
  let trigger;
  for (const button of document.querySelectorAll("[data-review]")) {
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", source.id);
    button.addEventListener("click", () => { trigger = button; source.showModal(); });
  }
  byId("dimCloseSource").addEventListener("click", () => source.close());
  source.addEventListener("close", () => trigger?.focus());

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
