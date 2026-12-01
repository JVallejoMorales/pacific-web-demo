'use strict';

window.pacificManagementFamily = (() => {
  const whole = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 0});
  const quantity = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const precise = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const percent = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const dateFormat = new Intl.DateTimeFormat('es-CO', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});
  const monthFormat = new Intl.DateTimeFormat('es-CO', {month: 'long', timeZone: 'UTC'});
  const title = value => value === '' ? '(En blanco)' : value;
  const format = (formatter, value) => value == null ? '—' : formatter.format(Number(value));
  const amount = value => format(precise, value);
  const ratio = value => format(percent, value);
  const date = value => dateFormat.format(new Date(value + 'T00:00:00Z'));
  const month = value => monthFormat.format(new Date(value + '-01T00:00:00Z'));
  const periodName = value => value === 'total' ? 'Total general' : value.length === 4 ? 'Total ' + value :
    value.includes('-T') ? value.slice(5) + ' de ' + value.slice(0, 4) : month(value) + ' de ' + value.slice(0, 4);
  const encode = JSON.stringify;

  function budgetPicker(cells, form, {node, choices, group}, {indicator = false} = {}) {
    const fields = [['year', 'Año'], ['seller', 'Vendedor'], ['city', 'Ciudad'], ['customer', 'Cliente'],
      ['center', 'Centro de operación'], ['business', 'Unidad de negocio'], ['family', 'Familia']];
    function draw(state, params) {
      const periods = group('Períodos');
      for (const [name, label, fallback] of [['start', 'Mes desde', 1], ['end', 'Mes hasta', 12]]) {
        const field = node('label', label, 'rotation-month');
        const input = node('input');
        Object.assign(input, {name, type: 'number', min: 1, max: 12, required: true,
          defaultValue: params.get(name) ?? fallback});
        field.append(input);
        periods.append(field);
      }
      const start = periods.querySelector('[name=start]');
      const end = periods.querySelector('[name=end]');
      start.oninput = end.oninput = () => {
        end.setCustomValidity(end.valueAsNumber < start.valueAsNumber ? 'El mes final debe ser igual o posterior al inicial.' : '');
      };
      const controls = fields.map(([key, label]) => {
        const choicesForField = choices(key, label, state.options[key], key !== 'year');
        const active = new Set(params.getAll(key));
        for (const input of choicesForField.querySelectorAll('input[type=checkbox]')) input.checked = active.has(input.value);
        return choicesForField;
      });
      const items = [controls[0], periods];
      if (indicator) {
        const measure = group('Indicador');
        const options = node('div', null, 'budget-participation-indicator');
        for (const [value, text] of [['qty', 'Cantidad'], ['sales', 'Ventas']]) {
          const label = node('label');
          const input = node('input');
          Object.assign(input, {name: 'indicator', type: 'radio', value, checked: value === (params.get('indicator') ?? 'qty')});
          label.append(input, node('span', text));
          options.append(label);
        }
        measure.append(options);
        items.push(measure);
      }
      cells.replaceChildren(...items, ...controls.slice(1));
    }
    return {draw, selection() {
      const selected = new URLSearchParams(new FormData(form));
      if (!selected.has('year')) selected.set('year', 'all');
      return selected;
    }};
  }

  function create(source, {budget = false} = {}) {
    const variant = budget ? 'budget-sales-family' : 'management-family';
    const endpoint = '/api/v1/sales/' + variant;
    const initial = () => new URLSearchParams(budget ? {year: '2026', start: '1', end: '12'} : {date: '2026'});
    const initialOrder = () => ['', 'label', budget ? 'desc' : 'asc'];
    const metrics = budget ? [['prior', 'Ventas LY'], ['sales', 'Ventas'], ['qty', 'Qty'], ['margin', 'Margen']] :
      [['sales', 'Ventas'], ['cost', 'Costo'], ['margin', 'Margen']];
    const parts = window.pacificSalesClientStatus.components;
    const {node, button, panel, tableSetup, heading} = parts;
    const root = node('section', null, 'sales-finance-matrix management-summary management-family');
    if (budget) root.classList.add('sales-budget-family');
    root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters');
    form.setAttribute('aria-label', 'Filtros de Ventas x Familia de ' + (budget ? 'Presupuesto Comercial' : 'Gerencia'));
    form.hidden = true;
    const controls = node('div', null, 'finance-filter-grid');
    const picker = budget ? budgetPicker(controls, form, parts) : window.pacificManagementSummary.filterPicker(controls);
    const actions = node('div', null, 'sales-inline-filter-actions');
    const apply = button('Aplicar filtros', 'btn primary');
    apply.type = 'submit';
    const reset = button('Limpiar filtros', 'btn ghost');
    actions.append(apply, reset);
    form.append(controls, actions);
    const notice = node('p', null, 'finance-matrix-status');
    notice.setAttribute('role', 'status');
    const overview = node('section', null, 'management-family-overview');
    overview.hidden = true;
    const interval = node('p', null, 'general-context');
    const cards = node('dl', null, 'sales-kpis general-kpis management-summary-cards');
    overview.append(interval, cards);

    const content = node('div', null, 'management-family-content');
    content.hidden = true;
    const selected = node('div', null, 'finance-city-selection management-summary-selection');
    const selectedName = node('span');
    const clear = button('Quitar selección', 'btn ghost');
    selected.append(selectedName, clear);
    const matrix = panel('Ventas por familia y artículo', 'management-family-matrix');
    const meta = node('p', 'Importes en COP', 'general-context');
    const pages = node('div', null, 'management-family-pages');
    const table = tableSetup('Matriz mensual por familia y artículo');
    const tableHead = table.head.parentElement;
    const more = node('div', null, 'management-family-more');
    table.scroll.classList.add('management-family-scroll');
    matrix.append(meta);
    const axis = node('select');
    if (budget) {
      const level = node('label', 'Columnas por período', 'budget-family-axis');
      for (const [value, label] of [['month', 'Mes'], ['quarter', 'Trimestre'], ['year', 'Año']]) {
        const option = node('option', label);
        option.value = value;
        axis.append(option);
      }
      level.append(axis);
      matrix.append(level);
    }
    matrix.append(pages, table.scroll, more);
    const clients = panel('Top 10 clientes', 'management-family-clients');
    const products = panel('Top 10 productos por margen', 'management-family-products');
    products.append(node('p', 'Ventas netas de los grupos documentales F y AC.', 'general-context'));
    const clientChart = node('div');
    const productChart = node('div');
    clients.append(clientChart);
    products.append(productChart);
    content.append(selected, matrix, clients, products);
    root.append(form, notice, overview, content);

    let params = initial();
    let state;
    let request;
    let resize;
    let sort = initialOrder();
    let page = 0;
    let origin = null;
    let revision = 0;
    const active = new Set();
    const expanded = new Map();

    function parameters(filters) {
      const values = new URLSearchParams(filters);
      values.set('sort', encode(sort));
      values.set('page', page);
      if (budget) values.set('axis', axis.value);
      if (origin) for (const key of active) values.append(origin + '_pick', key);
      return values;
    }

    async function receive(values, signal) {
      const response = await fetch(endpoint + '?' + values, {signal});
      if (!response.ok) throw new Error('Consulta de ventas por familia');
      const report = await response.json();
      if (report.instance_id !== source.comparatives_instance_id || report.view !== variant) throw new Error('Origen distinto');
      return report;
    }

    function drawOverview() {
      if (!budget) {
        const values = state.cards;
        interval.textContent = 'Acumulado ' + state.cards_year + ' del informe · ' + date(values.first) + ' – ' + date(values.last);
        cards.replaceChildren(...[['Ventas · COP', format(whole, values.sales)], ['Rentabilidad', ratio(values.margin)]].map(([name, value], i) => {
          const entry = node('div', null, i ? 'sales-kpi' : 'sales-kpi lead');
          entry.append(node('dt', name), node('dd', value, 'sales-value'));
          return entry;
        }));
      }
      selected.hidden = active.size === 0;
      const label = [...active].map(key => origin === 'matrix' ? title(JSON.parse(key).at(-1)) : title(key));
      selectedName.textContent = label.length === 1 ? 'Selección · ' + label[0] : label.length + ' selecciones';
    }

    function select(kind, key, event, focus) {
      const wasMatrix = origin === 'matrix' || !origin;
      const wasSelected = origin === kind && active.has(key);
      if (origin !== kind || !(event.ctrlKey || event.metaKey)) active.clear();
      if (wasSelected) active.delete(key);
      else if (active.size < 64) active.add(key);
      origin = active.size ? kind : null;
      if (!wasMatrix || kind !== 'matrix') expanded.clear();
      load(params, {focus});
    }

    function sortButton(cell, name, column, key) {
      const current = sort[0] === column && sort[1] === key;
      const control = button(name, 'text-btn finance-matrix-sort');
      control.dataset.familySort = encode([column, key]);
      if (current) cell.setAttribute('aria-sort', sort[2] === 'desc' ? 'descending' : 'ascending');
      control.setAttribute('aria-label', 'Ordenar por ' + name.toLocaleLowerCase('es-CO') + (column ? ' de ' + periodName(column) : ''));
      control.onclick = () => {
        sort = [column, key, current && sort[2] === 'asc' ? 'desc' : 'asc'];
        expanded.clear();
        load(params, {focus: {field: 'familySort', key: control.dataset.familySort}});
      };
      cell.append(control);
    }

    function drawHead(columns) {
      tableHead.replaceChildren();
      const years = tableHead.insertRow();
      const periods = tableHead.insertRow();
      const measures = tableHead.insertRow();
      const label = heading(years, '');
      label.rowSpan = 3;
      sortButton(label, budget ? 'Familia / Artículo / Cliente / UM' : 'Familia / Artículo', '', 'label');
      let yearCell;
      let previous;
      for (const column of columns) {
        const year = column === 'total' ? column : column.slice(0, 4);
        if (year !== previous) {
          previous = year;
          yearCell = heading(years, year === 'total' ? 'Total general' : year);
          yearCell.scope = 'colgroup';
          yearCell.colSpan = metrics.length;
        } else yearCell.colSpan += metrics.length;
        const period = heading(periods, column === 'total' ? 'Todos los meses seleccionados' :
          budget ? periodName(column) : column.length === 4 ? 'Total ' + column : month(column));
        period.scope = 'colgroup';
        period.colSpan = metrics.length;
        period.dataset.subtotal = String(column.length !== 7);
        for (const [key, name] of metrics) {
          const measure = heading(measures, '');
          measure.dataset.subtotal = period.dataset.subtotal;
          sortButton(measure, name, column, key);
        }
      }
    }

    function selectionButton(label, key, metric, exact, description) {
      const item = button(label, 'finance-city-cross');
      item.dataset.familyPick = key;
      item.dataset.metric = metric;
      item.setAttribute('aria-pressed', String(origin === 'matrix' && active.has(key)));
      if (description) item.setAttribute('aria-label', description);
      item.title = exact ?? label;
      item.onclick = event => select('matrix', key, event, {field: 'familyPick', key, metric});
      return item;
    }

    function addCells(row, values, columns, path) {
      for (const [index, column] of columns.entries()) {
        const value = values[index];
        for (const [metric, name] of metrics) {
          const cell = row.insertCell();
          cell.dataset.subtotal = String(column.length !== 7);
          const isMargin = metric === 'margin';
          const display = isMargin ? ratio(value?.[metric]) : format(metric === 'qty' ? quantity : whole, value?.[metric]);
          if (!path || value?.[metric] == null) {
            cell.textContent = display;
            continue;
          }
          const description = title(path.at(-1)) + ' · ' + periodName(column) + ' · ' + name + ' · ' + display;
          const item = selectionButton(display, encode([column, ...path]), metric, isMargin ? display : amount(value[metric]), description);
          if (isMargin && column.length === 7) {
            const rate = Number(value.margin);
            const tone = rate < 0 ? 'negative' : rate <= .25 ? 'low' : rate <= .30 ? 'medium' : rate <= .40 ? 'good' : 'high';
            const point = node('span', null, 'finance-margin-dot is-' + tone);
            point.setAttribute('aria-hidden', 'true');
            item.classList.add('finance-matrix-value');
            item.prepend(point);
          }
          cell.append(item);
        }
      }
    }

    function drawRows() {
      const {columns, rows, total, has_more: hasMore, pages: count} = state.matrix;
      table.body.replaceChildren();
      table.foot.replaceChildren();
      drawHead(columns);
      pages.replaceChildren();
      if (count > 1) {
        const prev = button('Meses anteriores', 'btn ghost');
        const next = button('Meses siguientes', 'btn ghost');
        prev.disabled = page === 0;
        next.disabled = page + 1 >= count;
        const go = step => {
          page += step;
          expanded.clear();
          table.scroll.scrollLeft = 0;
          load(params);
        };
        prev.onclick = () => go(-1);
        next.onclick = () => go(1);
        pages.append(prev, node('span', (page + 1) + ' de ' + count), next);
      }
      more.replaceChildren();
      function entry(line) {
        const tr = table.body.insertRow();
        const name = title(line.path.at(-1));
        const descriptor = node('th');
        descriptor.scope = 'row';
        const tree = node('span', null, 'finance-quantity-tree-label');
        const key = encode(line.path);
        const branch = expanded.get(key);
        tree.style.setProperty('--management-level', line.path.length - 1);
        if (line.can_expand) {
          const toggle = button(branch ? '−' : '+', 'finance-quantity-tree-toggle');
          toggle.setAttribute('aria-expanded', String(Boolean(branch)));
          toggle.setAttribute('aria-label', (branch ? 'Contraer ' : 'Desplegar ') + name);
          toggle.dataset.familyToggle = key;
          toggle.onclick = () => {
            if (!branch) extend(line.path, toggle);
            else {
              expanded.delete(key);
              drawRows();
              restore({field: 'familyToggle', key});
            }
          };
          tree.append(toggle);
        }
        tree.append(selectionButton(name, encode(['total', ...line.path]), 'label'));
        descriptor.append(tree);
        tr.append(descriptor);
        addCells(tr, line.cells, columns, line.path);
        return branch;
      }
      function appendMore(path, length, container) {
        const control = button(path.length ? (budget ? 'Más filas de ' : 'Más artículos de ') + title(path.at(-1)) : 'Más familias', 'btn ghost');
        control.onclick = () => extend(path, control, length);
        container.append(control);
      }
      function renderRows(items) {
        for (const line of items) {
          const branch = entry(line);
          if (!branch) continue;
          renderRows(branch.rows);
          if (branch.has_more) {
            const cell = table.body.insertRow().insertCell();
            cell.colSpan = columns.length * metrics.length + 1;
            appendMore(line.path, branch.rows.length, cell);
          }
        }
      }
      renderRows(rows);
      if (hasMore) appendMore([], rows.length, more);
      const foot = table.foot.insertRow();
      const totalLabel = node('th', 'Total');
      totalLabel.scope = 'row';
      foot.append(totalLabel);
      addCells(foot, total, columns, null);
    }

    function restore(focus) {
      if (!focus) return;
      [...root.querySelectorAll('[data-family-toggle],[data-family-sort],[data-family-pick],[data-chart-key]')]
        .find(el => el.dataset[focus.field] === focus.key && (focus.metric == null || el.dataset.metric === focus.metric))
        ?.focus({preventScroll: true});
    }

    function drawRankings() {
      resize?.abort();
      resize = new AbortController();
      const graphs = window.pacificSalesSummaryVisuals;
      const hydrate = rows => rows.map(item => ({...item, key: item.name, name: title(item.name)}));
      const clientele = hydrate(state.clients);
      const items = hydrate(state.products);
      const cross = (kind, rows) => ({
        isActive: key => origin === kind && active.has(key),
        onActivate: (index, event) => {
          const key = rows[index].key;
          select(kind, key, event, {field: 'chartKey', key});
        }
      });
      clientChart.replaceChildren(clientele.length ? graphs.clientSalesAndMargin(clientele, amount, ratio, resize.signal, cross('client', clientele))
        : node('p', 'Sin clientes para esta selección.', 'general-context'));
      productChart.replaceChildren(items.length ? graphs.productsByMargin(items, amount, ratio, {...cross('product', items), highlight: origin === 'client'})
        : node('p', 'Sin productos con margen para esta selección.', 'general-context'));
    }

    async function extend(path, control, offset = 0) {
      if (root.hasAttribute('aria-busy')) return;
      const expected = revision;
      const values = parameters(params);
      if (path.length) values.set('path', encode(path));
      if (offset) values.set('offset', offset);
      control.disabled = true;
      try {
        const {matrix} = await receive(values);
        if (revision !== expected || !control.isConnected) return;
        const prior = path.length ? expanded.get(encode(path)) : state.matrix;
        if (offset) matrix.rows = [...prior.rows, ...matrix.rows];
        if (path.length) expanded.set(encode(path), matrix);
        else state.matrix = matrix;
        drawRows();
        if (path.length) restore({field: 'familyToggle', key: encode(path)});
      } catch {
        if (revision === expected) notice.textContent = 'No se pudo cargar el desglose.';
      } finally {
        control.disabled = false;
      }
    }

    async function load(filters, {redrawFilters = false, focus} = {}) {
      revision += 1;
      request?.abort();
      request = new AbortController();
      const {signal} = request;
      root.setAttribute('aria-busy', 'true');
      apply.disabled = reset.disabled = true;
      notice.textContent = 'Cargando ventas por familia…';
      try {
        state = await receive(parameters(filters), signal);
        if (signal.aborted) return;
        params = filters;
        page = state.matrix.page;
        if (redrawFilters) picker.draw(state, params);
        form.hidden = content.hidden = false;
        overview.hidden = budget;
        drawOverview();
        drawRows();
        drawRankings();
        restore(focus);
        notice.textContent = '';
      } catch {
        if (!signal.aborted) {
          overview.hidden = content.hidden = true;
          form.hidden = false;
          notice.textContent = 'No se pudo consultar Ventas x Familia. Vuelve a aplicar los filtros.';
        }
      } finally {
        if (!signal.aborted) {
          root.removeAttribute('aria-busy');
          apply.disabled = reset.disabled = false;
        }
      }
    }

    function applyFilters(filters) {
      origin = null;
      active.clear();
      expanded.clear();
      page = 0;
      table.scroll.scrollLeft = 0;
      picker.close?.();
      load(filters, {redrawFilters: true});
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      applyFilters(picker.selection());
    });
    reset.onclick = () => { picker.reset?.(); sort = initialOrder(); if (budget) axis.value = 'month'; applyFilters(initial()); };
    if (budget) axis.onchange = () => {
      sort = initialOrder();
      page = 0;
      expanded.clear();
      table.scroll.scrollLeft = 0;
      load(params);
    };
    clear.onclick = () => {
      if (origin !== 'matrix') expanded.clear();
      origin = null;
      active.clear();
      load(params);
    };

    return {root, show(visible) {
      root.hidden = !visible;
      if (visible && !request) load(params, {redrawFilters: true});
    }};
  }

  return {create, budgetPicker};
})();
