'use strict';

window.pacificManagementIntegrator = (() => {
  const endpoint = '/api/v1/sales/management-integrator';
  const money = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 0});
  const precise = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const percent = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const localDate = new Intl.DateTimeFormat('es-CO', {day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'});
  const text = name => name === '' ? '(En blanco)' : name;
  const amount = (value, formatter) => value == null ? '—' : formatter.format(Number(value));
  const date = value => value ? localDate.format(new Date(value + 'T00:00:00Z')) : '—';
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es-CO');
  const pageSize = 36;
  const metrics = [['sales', 'Ventas (COP)'], ['cost', 'Costo (COP)'], ['margin', 'Margen']];
  const initial = () => new URLSearchParams({date: '2026'});

  function create(source) {
    const {node, button, group, choices, panel, tableSetup, heading} = window.pacificSalesClientStatus.components;
    const root = node('section', null, 'sales-finance-matrix management-integrator');
    root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters');
    form.setAttribute('aria-label', 'Filtros de Resumen Integrador');
    form.hidden = true;
    const grid = node('div', null, 'finance-filter-grid');
    const apply = button('Aplicar filtros', 'btn primary');
    apply.type = 'submit';
    const reset = button('Limpiar filtros', 'btn ghost');
    const actions = node('div', null, 'sales-inline-filter-actions');
    actions.append(apply, reset);
    form.append(grid, actions);

    const period = node('p', null, 'general-context management-integrator-period');
    const notice = node('p', null, 'finance-matrix-status');
    notice.setAttribute('role', 'status');
    const cards = node('dl', null, 'sales-kpis general-kpis management-integrator-kpis');
    cards.hidden = true;
    const matrix = panel('Ventas por cliente y artículo', 'sales-integrator-matrix-title');
    const table = tableSetup('Ventas por cliente y artículo de Integrador');
    const selection = node('div', null, 'finance-city-selection management-integrator-selection');
    selection.hidden = true;
    const selectedName = node('p', null, 'general-context');
    const clearSelection = button('Quitar selección', 'btn ghost');
    selection.append(selectedName, clearSelection);
    const more = button('Ver más filas', 'btn ghost management-integrator-more');
    matrix.append(selection, table.scroll, more);
    root.append(form, notice, period, cards, matrix);
    matrix.hidden = true;

    const closedClients = new Set();
    const picks = new Set();
    let closedUnit = false;
    let visibleRows = pageSize;
    let query = initial();
    let state;
    let request;
    let picker;
    let dateMenu;
    let sort = {key: 'client', asc: true};
    let currentMarginRange;

    function menu(label, controls, value) {
      const wrapper = node('div', null, 'finance-filter');
      const details = node('details', null, 'finance-filter-menu');
      const summary = node('summary', null);
      const body = node('div', null, 'finance-filter-popup');
      const done = button('Listo', 'btn ghost');
      const update = () => {
        const current = value();
        summary.textContent = label + ' · ' + current;
        summary.title = summary.textContent;
      };
      done.onclick = () => { details.open = false; summary.focus(); };
      body.append(controls, done);
      summary.setAttribute('aria-label', label);
      details.append(summary, body);
      details.addEventListener('toggle', () => {
        if (details.open) for (const peer of grid.querySelectorAll('details.finance-filter-menu[open]')) {
          if (peer !== details) peer.open = false;
        }
      });
      controls.addEventListener('change', update);
      wrapper.append(details);
      update();
      return {wrapper, update};
    }

    function selectedValues(field) {
      return [...grid.querySelectorAll('input[name="' + field + '"]:checked')].map(input => input.value);
    }

    function list(field, label, values) {
      const controls = choices(field, label, values);
      const choicesList = controls.querySelector('.client-state-options');
      const finder = controls.querySelector('input[type="search"]') || node('input');
      const selectAll = node('input');
      const allLabel = node('label', 'Seleccionar todo', 'management-integrator-select-all');
      selectAll.type = 'checkbox';
      allLabel.prepend(selectAll);
      const entries = [...choicesList.querySelectorAll('label')];
      const inputs = entries.map(entry => entry.querySelector('input'));
      const chosen = new Set(query.getAll(field));
      for (const input of inputs) input.checked = chosen.has(input.value);
      finder.type = 'search';
      finder.placeholder = 'Buscar ' + label.toLocaleLowerCase('es-CO');
      finder.setAttribute('aria-label', finder.placeholder);
      finder.oninput = () => {
        const term = normalize(finder.value.trim());
        for (const entry of entries) entry.hidden = !normalize(entry.textContent).includes(term);
      };
      if (!controls.contains(finder)) controls.insertBefore(finder, choicesList);
      controls.insertBefore(allLabel, choicesList);
      const sync = () => {
        const count = inputs.filter(input => input.checked).length;
        selectAll.checked = count > 0 && count === inputs.length;
        selectAll.indeterminate = count > 0 && !selectAll.checked;
        selectAll.disabled = !inputs.length;
      };
      selectAll.onchange = () => { for (const input of inputs) input.checked = selectAll.checked; };
      controls.addEventListener('change', sync);
      sync();
      return menu(label, controls, () => {
        const selected = inputs.filter(input => input.checked);
        if (!selected.length || selected.length === values.length) return 'Todos';
        return selected.length === 1 ? text(selected[0].value) : selected.length + ' seleccionados';
      }).wrapper;
    }

    function drawFilters() {
      if (!picker) {
        picker = window.pacificFinanceQuantity.calendarPicker(node, group, state.calendar,
          {title: 'Año y mes', lastLevel: 'month'});
        dateMenu = menu('Año y mes', picker.field, picker.summary);
      }
      dateMenu.update();
      grid.replaceChildren(dateMenu.wrapper, list('family', 'Familia', state.options.family),
        list('client', 'Cliente', state.options.client));
      form.hidden = false;
    }

    function closeMenus() {
      for (const details of grid.querySelectorAll('details.finance-filter-menu[open]')) details.open = false;
    }

    function card(label, value, tooltip, primary = false) {
      const container = node('div', null, primary ? 'sales-kpi lead' : 'sales-kpi');
      const total = node('dd', value, 'sales-value');
      if (tooltip) total.title = tooltip;
      container.append(node('dt', label), total);
      return container;
    }

    function drawCards() {
      const values = state.cards;
      period.textContent = values.first ? date(values.first) + ' – ' + date(values.last) : 'Sin movimientos para la selección.';
      cards.replaceChildren(card('Ventas · COP', amount(values.sales, money), amount(values.sales, precise), true),
        card('Rentabilidad', amount(values.margin, percent)));
      selection.hidden = !picks.size;
      selectedName.textContent = picks.size === 1
        ? 'Tarjetas filtradas por ' + text(JSON.parse([...picks][0]).at(-1) ?? state.business)
        : 'Tarjetas filtradas por ' + picks.size + ' selecciones';
    }

    function updatePressed() {
      for (const control of table.body.querySelectorAll('[data-pick]')) {
        control.setAttribute('aria-pressed', String(picks.has(control.dataset.pick)));
      }
    }

    function pick(path, event) {
      const key = JSON.stringify(path);
      const selected = picks.has(key);
      if (!event.ctrlKey && !event.metaKey) picks.clear();
      if (selected) picks.delete(key);
      else if (picks.size < 64) picks.add(key);
      updatePressed();
      load(query, false);
    }

    function select(label, path, value) {
      const control = button(label, 'finance-city-cross');
      control.dataset.pick = JSON.stringify(path);
      if (value) control.title = value;
      control.onclick = event => pick(path, event);
      return control;
    }

    function expand(label, expanded, key, onToggle) {
      const control = button(expanded ? '−' : '+', 'finance-quantity-tree-toggle');
      control.dataset.toggle = key;
      control.setAttribute('aria-expanded', String(expanded));
      control.setAttribute('aria-label', (expanded ? 'Contraer ' : 'Desplegar ') + text(label));
      control.onclick = () => {
        onToggle();
        drawMatrix();
        [...table.body.querySelectorAll('[data-toggle]')].find(el => el.dataset.toggle === key)?.focus();
      };
      return control;
    }

    function marginMark(value) {
      if (value == null || !currentMarginRange) return null;
      const margin = Number(value);
      if (margin <= 0) return 'negative';
      if (margin <= 0.25) return 'low';
      if (margin <= 0.30) return 'medium';
      if (margin <= 0.40) return 'good';
      return margin <= currentMarginRange.pinkLimit ? 'high' : null;
    }

    function metricCells(row, total, path, detail) {
      for (const [key] of metrics) {
        const cell = row.insertCell();
        const value = total[key];
        const label = amount(value, key === 'margin' ? percent : money);
        const control = path === null ? node('span', label) : select(label, path);
        if (key !== 'margin' && value != null) control.title = amount(value, precise);
        const mark = detail && key === 'margin' ? marginMark(value) : null;
        if (mark) {
          const dot = node('span', null, 'finance-margin-dot is-' + mark);
          dot.setAttribute('aria-hidden', 'true');
          control.prepend(dot);
          control.classList.add('finance-matrix-value');
        }
        cell.append(control);
      }
    }

    function row(target, names, total, path, kind = '') {
      const tr = target.insertRow();
      if (kind) tr.className = kind;
      for (const name of names) {
        const cell = node('th');
        cell.scope = 'row';
        if (name) cell.append(name);
        tr.append(cell);
      }
      metricCells(tr, total, path, kind === 'management-integrator-item');
    }

    function sorted(items, level) {
      const {key, asc} = sort;
      const defaultKey = level === 'client' ? 'client' : 'item';
      if (key === 'unit' || key === 'client' || key === 'item') {
        return key === defaultKey && !asc ? [...items].reverse() : items;
      }
      return [...items].sort((a, b) => {
        const first = a.total[key], second = b.total[key];
        if (first == null || second == null) return Number(first == null) - Number(second == null);
        return (Number(first) - Number(second)) * (asc ? 1 : -1);
      });
    }

    function drawHead() {
      table.head.replaceChildren();
      const columns = [['unit', 'Unidad de negocio'], ['client', 'Cliente'], ['item', 'Artículo'], ...metrics];
      for (const [key, label] of columns) {
        const cell = heading(table.head, '');
        const control = button(label, 'text-btn finance-matrix-sort');
        if (key === sort.key) cell.setAttribute('aria-sort', sort.asc ? 'ascending' : 'descending');
        control.onclick = () => {
          sort = {key, asc: key === sort.key ? !sort.asc : !metrics.some(metric => metric[0] === key)};
          drawMatrix();
          table.head.cells[columns.findIndex(column => column[0] === key)].firstElementChild.focus();
        };
        cell.append(control);
      }
    }

    function drawMatrix() {
      drawHead();
      const margins = state.rows.flatMap(client => client.items.map(item => item.total.margin))
        .filter(value => value != null).map(Number);
      const min = Math.min(...margins);
      currentMarginRange = margins.length ? {pinkLimit: min + (Math.max(...margins) - min) / 100} : null;
      table.body.replaceChildren();
      table.foot.replaceChildren();
      const all = [];
      const unit = node('span', null, 'finance-quantity-tree-label');
      if (state.rows.length) {
        unit.append(expand(state.business, !closedUnit, 'unit', () => { closedUnit = !closedUnit; }),
          select(state.business, []));
        all.push([[unit, null, null], state.total, [], 'management-integrator-unit']);
      }
      if (!closedUnit) for (const client of sorted(state.rows, 'client')) {
        const open = !closedClients.has(client.label);
        const clientName = node('span', null, 'finance-quantity-tree-label');
        clientName.append(expand(client.label, open, 'client:' + client.label, () => {
          if (open) closedClients.add(client.label);
          else closedClients.delete(client.label);
        }), select(text(client.label), [client.label]));
        all.push([[null, clientName, null], client.total, [client.label], 'management-integrator-client']);
        if (open) for (const item of sorted(client.items, 'item')) {
          const path = [client.label, item.label];
          all.push([[null, null, select(text(item.label), path)], item.total, path, 'management-integrator-item']);
        }
      }
      for (const args of all.slice(0, visibleRows)) row(table.body, ...args);
      row(table.foot, [node('span', 'Total'), null, null], state.total, null);
      more.hidden = visibleRows >= all.length;
      updatePressed();
    }

    async function load(params, refreshTable) {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      const url = new URLSearchParams(params);
      picks.forEach(path => url.append('pick', path));
      root.setAttribute('aria-busy', 'true');
      notice.textContent = 'Cargando Resumen Integrador…';
      apply.disabled = reset.disabled = true;
      try {
        const response = await fetch(endpoint + '?' + url, {signal: controller.signal});
        if (!response.ok) throw new Error('Consulta de Resumen Integrador');
        const result = await response.json();
        if (result.instance_id !== source.comparatives_instance_id || result.view !== 'management-integrator') {
          throw new Error('Origen distinto');
        }
        if (controller.signal.aborted) return;
        state = result;
        query = params;
        drawCards();
        if (refreshTable) {
          drawFilters();
          drawMatrix();
        }
        cards.hidden = matrix.hidden = false;
        notice.textContent = '';
      } catch {
        if (!controller.signal.aborted) {
          cards.hidden = matrix.hidden = true;
          period.textContent = '';
          notice.textContent = 'No se pudo comprobar el corte de Resumen Integrador. Vuelve a aplicar los filtros.';
          form.hidden = false;
        }
      } finally {
        if (!controller.signal.aborted) {
          root.removeAttribute('aria-busy');
          apply.disabled = reset.disabled = false;
        }
      }
    }

    function reloadWith(params) {
      picks.clear();
      closedClients.clear();
      closedUnit = false;
      visibleRows = pageSize;
      closeMenus();
      load(params, true);
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      const params = new URLSearchParams();
      const tokens = picker?.tokens() ?? ['2026'];
      for (const token of tokens.length ? tokens : ['all']) params.append('date', token);
      for (const field of ['family', 'client']) {
        for (const value of selectedValues(field)) params.append(field, value);
      }
      reloadWith(params);
    });
    reset.onclick = () => { picker?.reset(); sort = {key: 'client', asc: true}; reloadWith(initial()); };
    clearSelection.onclick = () => { picks.clear(); updatePressed(); load(query, false); };
    more.onclick = () => { visibleRows += pageSize; drawMatrix(); };
    return {root, show(visible) {
      root.hidden = !visible;
      if (visible && !request) load(query, true);
    }};
  }

  return {create};
})();
