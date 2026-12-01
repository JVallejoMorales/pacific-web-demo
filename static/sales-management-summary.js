'use strict';

window.pacificManagementSummary = (() => {
  const endpoint = '/api/v1/sales/management-summary';
  const format = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 0});
  const precise = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const percent = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const dateFormat = new Intl.DateTimeFormat('es-CO', {day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'});
  const labels = [['unit', 'Unidad de negocio'], ['family', 'Familia'], ['customer', 'Cliente']];
  const measures = [['sales', 'Ventas (COP)'], ['cost', 'Costo (COP)'], ['margin', 'Margen'], ['participation', 'Participación']];
  const date = value => dateFormat.format(new Date(value + 'T00:00:00Z'));
  const money = value => value == null ? '—' : format.format(Number(value));
  const ratio = value => value == null ? '—' : percent.format(Number(value));
  const label = value => value === '' ? '(En blanco)' : value;
  const clean = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es-CO');
  const id = value => JSON.stringify(value);
  const initial = () => new URLSearchParams({date: '2026'});

  function filterPicker(controls) {
    const {node, button, group, choices} = window.pacificSalesClientStatus.components;
    let calendar;
    let dateMenu;

    function closeMenus() {
      for (const menu of controls.querySelectorAll('details.finance-filter-menu[open]')) menu.open = false;
    }

    function menu(title, fields, value) {
      const slot = node('div', null, 'finance-filter');
      const outer = node('details', null, 'finance-filter-menu');
      const summary = node('summary');
      const body = node('div', null, 'finance-filter-popup');
      const done = button('Listo', 'btn ghost');
      summary.setAttribute('aria-label', title);
      const update = () => {
        summary.textContent = title + ' · ' + value();
        summary.title = summary.textContent;
      };
      fields.addEventListener('change', update);
      done.onclick = () => { outer.open = false; summary.focus(); };
      outer.addEventListener('toggle', () => {
        if (outer.open) for (const other of controls.querySelectorAll('details.finance-filter-menu[open]')) {
          if (other !== outer) other.open = false;
        }
      });
      body.append(fields, done);
      outer.append(summary, body);
      slot.append(outer);
      update();
      return {slot, update};
    }

    function choicesMenu(key, title, available, query) {
      const list = choices(key, title, available[key]);
      const options = list.querySelector('.client-state-options');
      const finder = list.querySelector('input[type="search"]') || node('input');
      const rows = [...options.querySelectorAll('label')];
      const selected = new Set(query.getAll(key));
      for (const input of options.querySelectorAll('input')) input.checked = selected.has(input.value);
      finder.type = 'search';
      finder.placeholder = 'Buscar ' + title.toLocaleLowerCase('es-CO');
      finder.setAttribute('aria-label', finder.placeholder);
      finder.oninput = () => {
        const term = clean(finder.value.trim());
        for (const row of rows) row.hidden = !clean(row.textContent).includes(term);
      };
      if (!list.contains(finder)) list.insertBefore(finder, options);
      return menu(title, list, () => {
        const matches = [...options.querySelectorAll('input:checked')];
        if (!matches.length) return 'Todos';
        return matches.length === 1 ? label(matches[0].value) : matches.length + ' seleccionados';
      }).slot;
    }

    function draw(state, query) {
      if (!calendar) {
        const years = state.calendar.map(value => value.slice(0, 4));
        calendar = window.pacificFinanceQuantity.calendarPicker(node, group,
          [years[0] + '-01-01', years[1] + '-12-31'], {title: 'Año y mes', lastLevel: 'month'});
        dateMenu = menu('Año y mes', calendar.field, calendar.summary);
      }
      dateMenu.update();
      controls.replaceChildren(dateMenu.slot, ...labels.map(([key, title]) => choicesMenu(key, title, state.options, query)));
    }

    function selection() {
      const params = new URLSearchParams();
      const tokens = calendar?.tokens() ?? ['2026'];
      for (const token of tokens.length ? tokens : ['all']) params.append('date', token);
      for (const [name] of labels) {
        for (const input of controls.querySelectorAll('input[name="' + name + '"]:checked')) params.append(name, input.value);
      }
      return params;
    }

    return {draw, selection, close: closeMenus, reset: () => calendar?.reset()};
  }

  function create(source) {
    const {node, button, panel, tableSetup, heading} = window.pacificSalesClientStatus.components;
    const root = node('section', null, 'sales-finance-matrix management-summary');
    root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters');
    form.hidden = true;
    form.setAttribute('aria-label', 'Filtros del Resumen de Ventas General de Gerencia');
    const controls = node('div', null, 'finance-filter-grid');
    const picker = filterPicker(controls);
    const actions = node('div', null, 'sales-inline-filter-actions');
    const apply = button('Aplicar filtros', 'btn primary');
    apply.type = 'submit';
    const reset = button('Limpiar filtros', 'btn ghost');
    actions.append(apply, reset);
    form.append(controls, actions);
    const status = node('p', null, 'finance-matrix-status');
    status.setAttribute('role', 'status');
    const period = node('p', null, 'general-context management-summary-period');
    const cards = node('dl', null, 'sales-kpis general-kpis management-summary-cards');
    cards.hidden = true;
    const matrix = panel('Ventas por unidad, cliente y artículo', 'management-summary-matrix');
    const table = tableSetup('Matriz de ventas de Gerencia');
    const selection = node('div', null, 'finance-city-selection management-summary-selection');
    selection.hidden = true;
    const selectionName = node('span');
    const clearSelection = button('Quitar selección', 'btn ghost');
    selection.append(selectionName, clearSelection);
    const top = panel('Top 10 clientes', 'management-summary-ranking');
    const chart = node('div', null, 'management-summary-chart');
    top.append(chart);
    matrix.append(table.scroll);
    matrix.hidden = top.hidden = true;
    root.append(form, status, period, selection, cards, matrix, top);

    const branches = new Map();
    const matrixPicks = new Set();
    const rankPicks = new Set();
    let state;
    let query = initial();
    let sort = 'label:asc';
    let request;
    let resize;
    let revision = 0;

    function drawCards() {
      const values = state.cards;
      period.textContent = values.first ? date(values.first) + ' – ' + date(values.last) : 'Sin movimientos para la selección.';
      function card(title, value, primary = false) {
        const entry = node('div', null, primary ? 'sales-kpi lead' : 'sales-kpi');
        entry.append(node('dt', title), node('dd', value, 'sales-value'));
        return entry;
      }
      cards.replaceChildren(card('Ventas · COP', money(values.sales), true), card('Rentabilidad', ratio(values.margin)));
      const selected = [...rankPicks].map(label).concat([...matrixPicks].map(path => label(JSON.parse(path).at(-1))));
      selection.hidden = !selected.length;
      selectionName.textContent = selected.length === 1 ? 'Selección · ' + selected[0] : selected.length + ' selecciones';
    }

    function markSelections() {
      for (const control of table.body.querySelectorAll('[data-matrix-key]')) {
        control.setAttribute('aria-pressed', String(matrixPicks.has(control.dataset.matrixKey)));
      }
      for (const control of chart.querySelectorAll('[data-chart-key]')) {
        control.setAttribute('aria-pressed', String(rankPicks.has(control.dataset.chartKey)));
      }
    }

    function select(origin, value, event) {
      const target = origin === 'matrix' ? matrixPicks : rankPicks;
      const oldScope = origin === 'matrix' ? rankPicks : matrixPicks;
      const changedOrigin = oldScope.size > 0;
      oldScope.clear();
      const previous = target.has(value);
      if (!(event.ctrlKey || event.metaKey)) target.clear();
      if (previous) target.delete(value);
      else if (target.size < 64) target.add(value);
      if (origin === 'rank' || changedOrigin) branches.clear();
      markSelections();
      load(query, {matrix: origin === 'rank' || changedOrigin, chart: origin === 'matrix' || changedOrigin});
    }

    function matrixLink(title, path, tooltip) {
      const control = button(title, 'finance-city-cross');
      control.dataset.matrixKey = id(path);
      if (tooltip) control.title = tooltip;
      control.onclick = event => select('matrix', id(path), event);
      return control;
    }

    function marginClass(value, maxPink) {
      if (value == null) return null;
      const rate = Number(value);
      if (rate <= 0) return 'negative';
      if (rate <= .25) return 'low';
      if (rate <= .30) return 'medium';
      if (rate <= .40) return 'good';
      return rate <= maxPink ? 'high' : null;
    }

    function drawMatrix(focus) {
      table.head.replaceChildren();
      for (const [key, title] of [['label', 'Unidad / Cliente / Artículo'], ...measures]) {
        const cell = heading(table.head, '');
        const control = button(title, 'text-btn finance-matrix-sort');
        control.dataset.sort = key;
        const [current, direction] = sort.split(':');
        if (current === key) cell.setAttribute('aria-sort', direction === 'asc' ? 'ascending' : 'descending');
        control.onclick = () => {
          const next = current === key ? direction === 'asc' ? 'desc' : 'asc' : key === 'label' ? 'asc' : 'desc';
          sort = key + ':' + next;
          branches.clear();
          load(query, {matrix: true, focus: key});
        };
        cell.append(control);
      }
      table.body.replaceChildren();
      table.foot.replaceChildren();
      const visible = [];
      function collect(bundle, path = []) {
        for (const row of bundle.rows) {
          const child = branches.get(id(row.path));
          visible.push([row, child]);
          if (child) collect(child, row.path);
        }
        if (bundle.has_more) visible.push([{more: true, path}, bundle]);
      }
      collect(state.matrix);
      const margins = visible.filter(([entry, child]) => !entry.more && !child && entry.margin != null)
        .map(([entry]) => Number(entry.margin));
      const minimum = Math.min(...margins);
      const pink = margins.length ? minimum + (Math.max(...margins) - minimum) / 100 : 0;
      function metrics(tr, amount, path, marked = false) {
        for (const [key] of measures) {
          const value = amount[key];
          const monetary = key === 'sales' || key === 'cost';
          const content = monetary ? money(value) : ratio(value);
          const exact = monetary && value != null ? precise.format(Number(value)) : null;
          const item = path ? matrixLink(content, path, exact) : node('span', content);
          const mark = marked && key === 'margin' ? marginClass(value, pink) : null;
          if (mark) {
            const dot = node('span', null, 'finance-margin-dot is-' + mark);
            dot.setAttribute('aria-hidden', 'true');
            item.classList.add('finance-matrix-value');
            item.prepend(dot);
          }
          tr.insertCell().append(item);
        }
      }
      for (const [row, child] of visible) {
        const tr = table.body.insertRow();
        if (row.more) {
          const cell = tr.insertCell();
          cell.colSpan = 5;
          const more = button('Ver más filas', 'btn ghost');
          more.onclick = () => expand(row.path, more, child.rows.length);
          cell.append(more);
          continue;
        }
        const title = label(row.path.at(-1));
        const descriptor = node('th');
        descriptor.scope = 'row';
        const tree = node('span', null, 'finance-quantity-tree-label');
        tree.style.setProperty('--management-level', row.path.length - 1);
        if (row.expandable) {
          const toggle = button(child ? '−' : '+', 'finance-quantity-tree-toggle');
          toggle.dataset.pathToggle = id(row.path);
          toggle.setAttribute('aria-expanded', String(Boolean(child)));
          toggle.setAttribute('aria-label', (child ? 'Contraer ' : 'Desplegar ') + title);
          toggle.onclick = () => {
            if (child) {
              branches.delete(id(row.path));
              drawMatrix(id(row.path));
            } else expand(row.path, toggle);
          };
          tree.append(toggle);
        }
        tree.append(matrixLink(title, row.path));
        descriptor.append(tree);
        tr.append(descriptor);
        metrics(tr, row, row.path, !child);
      }
      const totals = table.foot.insertRow();
      const totalLabel = node('th', 'Total');
      totalLabel.scope = 'row';
      totals.append(totalLabel);
      metrics(totals, state.matrix.total, null);
      markSelections();
      if (focus) {
        const options = [...table.scroll.querySelectorAll('[data-path-toggle],[data-sort]')];
        options.find(element => (element.dataset.pathToggle ?? element.dataset.sort) === focus)?.focus({preventScroll: true});
      }
    }

    function drawRanking() {
      resize?.abort();
      resize = new AbortController();
      const rows = state.ranking.map(item => ({...item, key: item.name, name: label(item.name)}));
      if (!rows.length) {
        chart.replaceChildren(node('p', 'Sin clientes para esta selección.', 'general-context'));
        return;
      }
      chart.replaceChildren(window.pacificSalesSummaryVisuals.managementRanking(rows, {
        amount: value => value == null ? '—' : precise.format(Number(value)),
        ratio, resizeSignal: resize.signal, isActive: key => rankPicks.has(key),
        onActivate: (index, event) => select('rank', rows[index].key, event)
      }));
      if (rows.length > 10) chart.append(node('p', rows.length + ' clientes por empate en el corte.', 'general-chart-note'));
    }

    async function receive(params, signal) {
      const response = await fetch(endpoint + '?' + params, {signal});
      if (!response.ok) throw new Error('Consulta de Gerencia');
      const result = await response.json();
      if (result.instance_id !== source.comparatives_instance_id || result.view !== 'management-summary') {
        throw new Error('Origen distinto');
      }
      return result;
    }

    function parameters(filters) {
      const params = new URLSearchParams(filters);
      params.set('sort', sort);
      matrixPicks.forEach(path => params.append('matrix_pick', path));
      rankPicks.forEach(name => params.append('rank_pick', name));
      return params;
    }

    async function expand(path, toggle, offset = 0) {
      if (root.hasAttribute('aria-busy')) return;
      const version = revision;
      const params = parameters(query);
      if (path.length) params.set('path', id(path));
      if (offset) params.set('offset', offset);
      toggle.disabled = true;
      try {
        const result = await receive(params);
        if (version !== revision || !toggle.isConnected) return;
        if (path.length) {
          const previous = offset ? branches.get(id(path)).rows : [];
          branches.set(id(path), {...result.matrix, rows: [...previous, ...result.matrix.rows]});
        } else {
          state.matrix.rows.push(...result.matrix.rows);
          state.matrix.has_more = result.matrix.has_more;
        }
        drawMatrix(path.length ? id(path) : null);
      } catch {
        if (version === revision) status.textContent = 'No se pudo consultar este desglose.';
      } finally {
        toggle.disabled = false;
      }
    }

    async function load(filters, changes) {
      ++revision;
      request?.abort();
      request = new AbortController();
      const {signal} = request;
      root.setAttribute('aria-busy', 'true');
      apply.disabled = reset.disabled = true;
      status.textContent = 'Cargando el resumen de Gerencia…';
      try {
        const next = await receive(parameters(filters), signal);
        if (signal.aborted) return;
        const previousMatrix = state?.matrix;
        state = next;
        query = filters;
        if (!changes.matrix && previousMatrix) state.matrix = previousMatrix;
        if (changes.filters) {
          picker.draw(state, query);
          form.hidden = false;
        }
        drawCards();
        if (changes.matrix) drawMatrix(changes.focus);
        if (changes.chart) drawRanking();
        markSelections();
        cards.hidden = matrix.hidden = top.hidden = false;
        status.textContent = '';
      } catch {
        if (!signal.aborted) {
          matrix.hidden = top.hidden = cards.hidden = selection.hidden = true;
          period.textContent = '';
          form.hidden = false;
          status.textContent = 'No se pudo comprobar el resumen de Gerencia. Vuelve a aplicar los filtros.';
        }
      } finally {
        if (!signal.aborted) {
          root.removeAttribute('aria-busy');
          apply.disabled = reset.disabled = false;
        }
      }
    }

    const rebuild = {filters: true, matrix: true, chart: true};
    function applyFilters(filters) {
      matrixPicks.clear();
      rankPicks.clear();
      branches.clear();
      picker.close();
      load(filters, rebuild);
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      applyFilters(picker.selection());
    });
    reset.onclick = () => { picker.reset(); sort = 'label:asc'; applyFilters(initial()); };
    clearSelection.onclick = () => {
      const wasRank = Boolean(rankPicks.size);
      if (wasRank) branches.clear();
      rankPicks.clear();
      matrixPicks.clear();
      load(query, {matrix: wasRank, chart: !wasRank});
    };
    return {root, show(visible) {
      root.hidden = !visible;
      if (visible && !request) load(query, rebuild);
    }};
  }

  return {create, filterPicker};
})();
