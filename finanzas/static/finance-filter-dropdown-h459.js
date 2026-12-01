"use strict";

async function loadDropdownOptions(route, field, scope) {
  const getPage = page => {
    const query = new URLSearchParams(scope);
    query.set("filtro", field);
    query.set("pagina", page);
    return getJson("/api/finance/v1/" + route + "?" + query);
  };
  const first = await getPage(1);
  const remaining = await Promise.all(Array.from({length: first.pages - 1}, (_, index) => getPage(index + 2)));
  return [first, ...remaining].flatMap(page => page.options);
}

function setupDropdownFilters(container, dimensions, pickers, prefix, route, scopeFor = () => "") {
  $(container).replaceChildren(...dimensions.map(([field, name]) => {
    const wrapper = el("div", null, "sales-inline-filter finance-filter-field");
    wrapper.id = prefix + "Field-" + field;
    const label = el("label", name);
    label.id = prefix + "Label-" + field;
    const trigger = el("button", null, "finance-dropdown-trigger");
    trigger.id = prefix + "Trigger-" + field;
    trigger.type = "button";
    label.htmlFor = trigger.id;
    const caption = el("span", "Todos");
    caption.id = prefix + "Caption-" + field;
    trigger.setAttribute("aria-labelledby", label.id + " " + caption.id);
    trigger.setAttribute("aria-expanded", "false");
    trigger.append(caption);

    const menu = el("div", null, "finance-dropdown-options");
    menu.id = prefix + "Options-" + field;
    menu.setAttribute("popover", "auto");
    menu.setAttribute("role", "group");
    menu.setAttribute("aria-labelledby", label.id);
    menu.tabIndex = 0;
    menu.setAttribute("autofocus", "");
    trigger.setAttribute("popovertarget", menu.id);
    trigger.setAttribute("aria-controls", menu.id);
    const all = el("button", "Todos", "finance-dropdown-all");
    all.type = "button";
    const status = el("p", null, "finance-dropdown-status");
    status.setAttribute("role", "status");
    const list = el("div", null, "finance-dropdown-list");
    menu.append(all, status, list);
    wrapper.append(label, trigger, menu);

    const choices = new Map();
    let selected = new Set();
    let pending = null;
    let loadedScope = null;

    function updateCaption() {
      const count = selected.size;
      const option = choices.get(selected.values().next().value);
      caption.textContent = count === 1 && option ? option.label
        : count ? count + (count === 1 ? " seleccionado" : " seleccionados") : "Todos";
      trigger.title = caption.textContent;
      all.setAttribute("aria-pressed", String(count === 0));
    }

    function setSelection(ids) {
      selected = new Set(ids);
      for (const [id, {box}] of choices) box.checked = selected.has(id);
      updateCaption();
    }

    async function load() {
      const scope = scopeFor(field);
      if (scope === loadedScope || scope === pending?.scope) return;
      const request = {scope};
      pending = request;
      loadedScope = null;
      choices.clear();
      list.replaceChildren();
      status.textContent = "Cargando opciones…";
      list.setAttribute("aria-busy", "true");
      try {
        const options = await loadDropdownOptions(route, field, scope);
        if (pending !== request) return;
        list.replaceChildren(...options.map(({id, label: text}) => {
          const row = el("label");
          const box = el("input");
          box.type = "checkbox";
          box.checked = selected.has(id);
          box.addEventListener("change", () => {
            if (box.checked) selected.add(id);
            else selected.delete(id);
            updateCaption();
          });
          choices.set(id, {label: text, box});
          row.append(box, el("span", text));
          return row;
        }));
        status.textContent = options.length ? "" : "Sin opciones disponibles.";
        loadedScope = scope;
        updateCaption();
      } catch {
        if (pending === request) status.textContent = "No se pudieron cargar las opciones. Vuelve a abrir el filtro.";
      } finally {
        if (pending === request) {
          pending = null;
          list.setAttribute("aria-busy", "false");
        }
      }
    }

    all.addEventListener("click", () => setSelection([]));
    menu.addEventListener("toggle", event => {
      const open = event.newState === "open";
      trigger.setAttribute("aria-expanded", String(open));
      if (open) load();
    });
    pickers.set(field, {
      values: () => [...selected],
      set(ids) {
        setSelection(ids);
        if (menu.matches(":popover-open")) menu.hidePopover();
        if (selected.size) load();
      }
    });
    updateCaption();
    return wrapper;
  }));
}
