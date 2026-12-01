(() => {
  "use strict";

  const byId = id => document.getElementById(id);
  const main = byId("mainContent");
  const form = byId("costFilters");
  const warning = byId("costError");
  const current = main.querySelector("h2").textContent;
  const draft = new URLSearchParams(JSON.parse(main.dataset.selection));
  let applied = new URLSearchParams(draft);
  let summaryRequest;

  const panels = Array.from(main.querySelectorAll("[data-panel]"), node => ({
    node, name: node.dataset.panel, page: 1, count: 0, pageSize: 50,
    buttons: Array.from(node.querySelectorAll("[data-step]")),
  }));
  const filters = Array.from(form.querySelectorAll("[data-filter]"), node => ({
    field: node.dataset.filter,
    trigger: node.querySelector(".finance-dropdown-trigger"),
    menu: node.querySelector(".finance-dropdown-options"),
    all: node.querySelector(".finance-dropdown-all"),
    status: node.querySelector(".finance-dropdown-status"),
    list: node.querySelector(".finance-dropdown-list"),
    labels: new Map(),
  }));
  const formatters = new Map([0, 2, 4].map(digits => [digits, new Intl.NumberFormat("es-CO", {
    minimumFractionDigits: digits === 4 ? 2 : digits,
    maximumFractionDigits: digits,
  })]));

  async function get(path, params, signal) {
    const response = await fetch(main.dataset.api + path + "?" + params, {cache: "no-store", signal});
    if (!response.ok) throw new Error("No se pudo consultar " + current + ".");
    return response.json();
  }

  function showError(error) {
    warning.textContent = error.message;
    warning.hidden = false;
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function caption(filter) {
    const values = draft.getAll(filter.field);
    const text = values.length === 1 ? filter.labels.get(values[0]) ?? "1 seleccionado"
      : values.length ? values.length + " seleccionados" : "Todos";
    filter.trigger.querySelector("span").textContent = text;
    filter.trigger.title = text;
    filter.all.setAttribute("aria-pressed", String(!values.length));
  }

  function setChoice(filter, id, checked) {
    draft.delete(filter.field, id);
    if (checked) draft.append(filter.field, id);
  }

  function choice(filter, id, label, onChange) {
    filter.labels.set(id, label);
    const box = element("input");
    box.type = "checkbox";
    const wrapper = element("label");
    wrapper.append(box, element("span", label));
    box.addEventListener("change", () => {
      onChange(box.checked);
      filter.sync();
      caption(filter);
    });
    return {box, wrapper};
  }

  function flatChoices(filter, options) {
    const controls = options.map(([id, label]) => (
      [id, choice(filter, id, label, checked => setChoice(filter, id, checked))]
    ));
    filter.list.replaceChildren(...controls.map(([, control]) => control.wrapper));
    filter.sync = () => {
      const selected = new Set(draft.getAll(filter.field));
      for (const [id, {box}] of controls) box.checked = selected.has(id);
    };
  }

  function providerChoices(filter, branches) {
    const tree = element("ul", undefined, "cmp-article-tree");
    const synchronize = [];
    for (const {id, label, leaves, descendants} of branches) {
      const root = element("li");
      const line = element("div", undefined, "cmp-article-option");
      const children = element("ul", undefined, "cmp-article-tree");
      children.hidden = true;
      const parent = choice(filter, id, label, checked => {
        for (const leaf of descendants) setChoice(filter, leaf, false);
        setChoice(filter, id, checked);
      });
      const leafBoxes = new Map();
      synchronize.push(selected => {
        const count = descendants.filter(leaf => selected.has(leaf)).length;
        parent.box.checked = selected.has(id) || count === descendants.length;
        parent.box.indeterminate = !parent.box.checked && count > 0;
        for (const [leaf, box] of leafBoxes) box.checked = selected.has(id) || selected.has(leaf);
      });
      if (leaves.length) {
        const expander = element("button", "▸", "cmp-article-toggle");
        expander.type = "button";
        expander.setAttribute("aria-expanded", "false");
        expander.setAttribute("aria-label", "Expandir " + label);
        expander.addEventListener("click", () => {
          children.hidden = !children.hidden;
          expander.textContent = children.hidden ? "▸" : "▾";
          expander.setAttribute("aria-expanded", String(!children.hidden));
          expander.setAttribute("aria-label", (children.hidden ? "Expandir " : "Contraer ") + label);
          if (leafBoxes.size) return;
          for (const [leaf, name] of leaves) {
            const control = choice(filter, leaf, name, checked => {
              if (draft.getAll(filter.field).includes(id)) {
                setChoice(filter, id, false);
                for (const sibling of descendants) setChoice(filter, sibling, true);
              }
              setChoice(filter, leaf, checked);
            });
            leafBoxes.set(leaf, control.box);
            const row = element("li");
            row.append(control.wrapper);
            children.append(row);
          }
          filter.sync();
        });
        line.append(expander);
      }
      line.append(parent.wrapper);
      root.append(line, children);
      tree.append(root);
    }
    filter.list.replaceChildren(tree);
    filter.sync = () => {
      const selected = new Set(draft.getAll(filter.field));
      for (const update of synchronize) update(selected);
    };
  }

  async function loadOptions(filter) {
    const controller = new AbortController();
    filter.request = controller;
    const params = new URLSearchParams(draft);
    params.set("campo", filter.field);
    try {
      const data = await get("/opciones", params, controller.signal);
      if (controller.signal.aborted) return;
      if (data.branches) providerChoices(filter, data.branches);
      else flatChoices(filter, data.options);
      filter.sync();
      caption(filter);
      filter.status.textContent = !(data.branches ?? data.options).length ? "Sin opciones disponibles."
        : filter.field === "state" ? "Estado es informativo en la vista publicada." : "";
    } catch {
      if (!controller.signal.aborted) filter.status.textContent = "No se pudieron cargar las opciones.";
    }
  }

  function valueText(panel, value, index) {
    const [name, digits] = panel.fields[index];
    if (digits === null) return value;
    if (value !== null) return formatters.get(digits).format(value);
    return panel.pending.has(name) ? "Por conciliar" : "Sin dato";
  }

  function tableRow(panel, cells, kind, toggle) {
    const row = element("tr");
    row.dataset.kind = kind;
    const labelIndex = kind === "year" ? 1 : panel.fields.findLastIndex(([, digits], index) => digits === null && cells[index]);
    cells.forEach((value, index) => {
      const digits = panel.fields[index][1];
      const cell = element(index === labelIndex ? "th" : "td", valueText(panel, value, index));
      if (index === labelIndex) cell.scope = "row";
      if (digits !== null) cell.className = "numeric";
      if (toggle && index === toggle[1]) {
        const id = toggle[0];
        const expanded = panel.expanded.has(id);
        const control = element("button", expanded ? "−" : "+", "cmp-article-toggle costs-matrix-toggle");
        control.type = "button";
        control.dataset.node = id;
        control.setAttribute("aria-expanded", String(expanded));
        control.setAttribute("aria-label", (expanded ? "Contraer " : "Expandir ") + value);
        control.addEventListener("click", () => {
          const next = new Set(panel.expanded);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          void loadPage(panel, panel.page, next, id);
        });
        cell.prepend(control);
      }
      row.append(cell);
    });
    return row;
  }

  function pagination(panel) {
    const start = (panel.page - 1) * panel.pageSize;
    const end = Math.min(start + panel.pageSize, panel.count);
    panel.node.querySelector("[data-range]").textContent = end ? `Filas ${start + 1} a ${end} de ${panel.count}` : "0 filas";
    panel.buttons[0].disabled = panel.page <= 1;
    panel.buttons[1].disabled = end >= panel.count;
  }

  function showRows(panel, rows, toggles = {}) {
    const body = panel.node.querySelector("tbody");
    body.replaceChildren(...rows.map(([kind, ...cells], index) => tableRow(panel, cells, kind, toggles[index])));
    if (!rows.length) {
      const cell = body.insertRow().insertCell();
      cell.colSpan = panel.fields.length;
      cell.textContent = "Sin datos para esta selección.";
    }
    pagination(panel);
  }

  function updateCount(panel, data) {
    panel.count = data.count;
    panel.node.querySelector("[data-count]").textContent = data.count + (data.count === 1 ? " fila" : " filas");
  }

  function showColumns(panel, data) {
    panel.fields = data.fields;
    panel.pending = new Set(data.pending || []);
    const header = element("tr");
    for (const [name, digits] of data.fields) {
      const cell = element("th", name, digits === null ? undefined : "numeric");
      cell.scope = "col";
      header.append(cell);
    }
    panel.node.querySelector("thead").replaceChildren(header);
    const total = element("tr");
    const label = element("th", "Total");
    const width = data.fields.length - data.total.length;
    label.colSpan = width;
    label.scope = "row";
    total.append(label);
    data.total.forEach((value, index) => total.append(element("td", valueText(panel, value, width + index), "numeric")));
    panel.node.querySelector("tfoot").replaceChildren(total);
  }

  function showPanel(panel, data, pageSize) {
    panel.page = 1;
    panel.pageSize = pageSize;
    panel.expanded = new Set();
    updateCount(panel, data);
    showColumns(panel, data);
    showRows(panel, data.rows, data.toggles);
  }

  async function loadPage(panel, page, expanded = panel.expanded, focusId) {
    if (form.hasAttribute("aria-busy")) return;
    panel.request?.abort();
    const controller = new AbortController();
    panel.request = controller;
    const params = new URLSearchParams(applied);
    params.set("panel", panel.name);
    params.set("page", page);
    if (expanded.size) params.set("ramas", Array.from(expanded).join(","));
    for (const button of panel.buttons) button.disabled = true;
    try {
      const data = await get("/filas", params, controller.signal);
      if (controller.signal.aborted) return;
      panel.page = data.page;
      panel.expanded = expanded;
      updateCount(panel, data);
      if (data.fields) showColumns(panel, data);
      showRows(panel, data.rows, data.toggles);
      if (focusId) panel.node.querySelector(`[data-node="${focusId}"]`)?.focus({preventScroll: true});
    } catch (error) {
      if (!controller.signal.aborted) {
        pagination(panel);
        showError(error);
      }
    }
  }

  async function apply(updateLocation) {
    summaryRequest?.abort();
    for (const panel of panels) panel.request?.abort();
    for (const filter of filters) {
      if (filter.menu.matches(":popover-open")) filter.menu.hidePopover();
    }
    const controller = new AbortController();
    summaryRequest = controller;
    const selection = new URLSearchParams(draft);
    form.setAttribute("aria-busy", "true");
    warning.hidden = true;
    try {
      const report = await get("/resumen", selection, controller.signal);
      if (controller.signal.aborted) return;
      applied = selection;
      for (const [field, value, label] of report.selected) {
        filters.find(filter => filter.field === field).labels.set(value, label);
      }
      for (const filter of filters) caption(filter);
      for (const panel of panels) showPanel(panel, report.panels[panel.name], report.pageSize);
      byId("costNotice").hidden = !report.comparisonPending;
      if (updateLocation) history.replaceState(null, "", location.pathname + "?" + (applied.toString() || "seleccion=todas"));
    } catch (error) {
      if (!controller.signal.aborted) {
        for (const panel of panels) if (panel.fields) pagination(panel);
        showError(error);
      }
    } finally {
      if (!controller.signal.aborted) form.removeAttribute("aria-busy");
    }
  }

  for (const filter of filters) {
    filter.menu.addEventListener("beforetoggle", event => {
      filter.request?.abort();
      if (event.newState !== "open") return;
      filter.list.replaceChildren();
      filter.sync = undefined;
      filter.status.textContent = "Cargando opciones…";
    });
    filter.menu.addEventListener("toggle", event => {
      const open = event.newState === "open";
      filter.trigger.setAttribute("aria-expanded", String(open));
      if (open) void loadOptions(filter);
    });
    filter.all.addEventListener("click", () => {
      draft.delete(filter.field);
      filter.sync?.();
      caption(filter);
    });
  }
  for (const panel of panels) {
    for (const button of panel.buttons) {
      button.addEventListener("click", () => void loadPage(panel, panel.page + Number(button.dataset.step)));
    }
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    void apply(true);
  });
  byId("costReset").addEventListener("click", () => {
    for (const field of new Set(draft.keys())) draft.delete(field);
    void apply(true);
  });

  const views = JSON.parse(main.dataset.views);
  const routes = new Map(Object.entries(JSON.parse(main.dataset.routes)));
  window.pacificSalesViewCatalog.create({
    trigger: byId("dimCatalog"), moduleName: "Compras e Importaciones",
    pickerId: "compras2Catalog", searchId: "compras2CatalogSearch", shortNames: ["Todos", "Compras2"],
    reports: [{name: "Compras2", views: views.map(title => [title, routes.has(title) ? "dwh" : "pending"])}],
    activeReport: () => 0,
    current: (_, index) => views[index] === current,
    onSelect: (_, index) => { if (routes.has(views[index])) location.assign(routes.get(views[index])); },
    describe: () => ({shape: "table", legend: "Compras2"}),
  });

  const source = byId("dimSourceDialog");
  let sourceTrigger;
  for (const button of document.querySelectorAll("[data-review]")) {
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", source.id);
    button.addEventListener("click", () => { sourceTrigger = button; source.showModal(); });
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
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") setMenu(false);
  });
  setMenu(false, false);
  void apply(false);
})();
