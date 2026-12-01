'use strict';

window.pacificBudgetParticipation = (() => {
  const endpoint = '/api/v1/sales/budget-participation';
  const decimal = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const percentage = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const dateFormat = new Intl.DateTimeFormat('es-CO', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});
  const monthFormat = new Intl.DateTimeFormat('es-CO', {month: 'short', year: 'numeric', timeZone: 'UTC'});
  const levelLabels = {item: 'Artículo', customers: 'Cliente', pairs: 'Artículo y cliente'};
  const matrixLabels = {document: 'Cliente documental', branch: 'Sucursal', family: 'Familia', product: 'Artículo'};
  const calendarLabels = {year: 'Año', quarter: 'Trimestre', month: 'Mes', day: 'Día', family: 'Familia'};
  const documentKeys = ['kind', 'consecutive', 'day', 'business', 'document', 'item', 'description', 'unit', 'seller'];
  const moneyLabels = [['gross', 'Venta'], ['discount', 'Descuento'], ['sales', 'Venta − Descuento']];
  const columns = [['kind', 'Tipo'], ['consecutive', 'Consecutivo'], ['day', 'Fecha'], ['business', 'Unidad de negocio'],
    ['document', 'Cliente'], ['item', 'Id. artículo'], ['description', 'Descripción'], ['qty', 'Cantidad'], ['unit', 'UM'],
    ...moneyLabels.slice(0, 2), ['unit_price', 'Valor unitario'], moneyLabels[2], ['cost', 'Costo'], ['tax', 'Impuesto'],
    ['margin', 'Margen'], ['seller', 'Vendedor']];
  const label = value => value === '' ? '(En blanco)' : value;
  const value = (formatter, number) => number == null ? '—' : formatter.format(Number(number));
  const amount = number => value(decimal, number);
  const ratio = number => value(percentage, number);
  const dateName = day => day ? dateFormat.format(new Date(day + 'T00:00:00Z')) : '—';
  const monthName = period => monthFormat.format(new Date(period + '-01T00:00:00Z'));
  const periodName = period => period.length === 4 ? period : period.includes('-T') ?
    'T' + period.slice(-1) + ' · ' + period.slice(0, 4) : period.length === 7 ? monthName(period) : dateName(period);
  const encode = JSON.stringify;
  const initial = () => new URLSearchParams({year: '2026', start: '1', end: '12', indicator: 'qty'});
  const views = {main: 'budget-participation', detail: 'budget-participation',
    monthly: 'budget-participation-monthly', sales: 'budget-participation-documents'};
  const descriptions = {detail: 'Detalle Participación x Familia x producto',
    monthly: 'Ventas x Familia Mes a Mes', sales: 'Detalle de ventas'};

  function create(source, {external = false} = {}) {
    const components = window.pacificSalesClientStatus.components;
    const {node, button, panel, tableSetup, heading} = components;
    const root = node('section', null, 'sales-finance-matrix management-summary sales-participation-view budget-participation');
    root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters');
    form.setAttribute('aria-label', 'Filtros de Participación de Presupuesto Comercial');
    form.hidden = true;
    const controls = node('div', null, 'finance-filter-grid');
    const picker = window.pacificManagementFamily.budgetPicker(controls, form, components, {indicator: true});
    const actions = node('div', null, 'sales-inline-filter-actions');
    const apply = button('Aplicar filtros', 'btn primary');
    apply.type = 'submit';
    const clear = button('Limpiar filtros', 'btn ghost');
    actions.append(apply, clear);
    form.append(controls, actions);
    const status = node('p', null, 'finance-matrix-status');
    status.setAttribute('role', 'status');
    const results = node('div', null, 'budget-participation-results');
    root.append(form, status, results);

    const previous = [];
    const expandedTypes = new Set();
    let current;
    let catalog;
    let request;
    let sizing;
    let sourceFilters = initial();
    let selected = null;
    let leaveExternal;

    function control(title, activate, disabled = false) {
      const action = button(title, 'btn ghost');
      action.disabled = disabled;
      action.addEventListener('click', activate);
      return action;
    }

    function header(row, title, scope = 'col') {
      const cell = heading(row, title);
      cell.scope = scope;
      return cell;
    }

    function pathQuery(changes) {
      const query = new URLSearchParams(current.query);
      for (const [key, value] of Object.entries(changes)) {
        query.delete(key);
        if (Array.isArray(value)) value.forEach(entry => query.append(key, entry));
        else if (value != null) query.set(key, value);
      }
      return query;
    }

    function focusPicker() {
      const choices = Array.from(results.querySelectorAll('[data-participation-path]'));
      const target = choices.find(item => item.closest('[data-budget-chart]')?.dataset.budgetChart === selected?.chart
        && item.dataset.participationPath === encode(selected?.path));
      if (selected?.menu) results.querySelector('[data-drill-action]')?.focus({preventScroll: true});
      else target?.focus({preventScroll: true});
    }

    async function load(mode, query, {remember = false, filters, selection = selected, focus = false} = {}) {
      request?.abort();
      request = new AbortController();
      const {signal} = request;
      root.setAttribute('aria-busy', 'true');
      apply.disabled = clear.disabled = true;
      status.textContent = 'Cargando participación…';
      try {
        const params = new URLSearchParams(query);
        if (!catalog && mode === 'main') params.set('catalog', '1');
        const suffix = ['monthly', 'sales'].includes(mode) ? '/' + mode : '';
        const address = external && ['detail', 'sales'].includes(mode)
          ? '/api/v1/sales/budget-annual/' + mode : endpoint + suffix;
        const response = await fetch(address + '?' + params, {signal, cache: 'no-store'});
        if (!response.ok) throw new Error('Consulta de participación');
        const data = await response.json();
        if (data.view !== views[mode] || data.company !== 1 || data.instance_id !== source.comparatives_instance_id) {
          throw new Error('Origen distinto');
        }
        if (signal.aborted) return;
        if (remember && current) previous.push({current, selected, scroll: scrollOffsets()});
        catalog ??= data.options;
        current = {mode, query, data};
        selected = selection;
        if (filters) {
          sourceFilters = filters;
          picker.draw({options: catalog}, sourceFilters);
        }
        const scroll = scrollOffsets();
        draw();
        if (!remember && !filters) restoreScroll(scroll);
        if (focus) focusPicker();
        if (remember) results.querySelector('h3')?.focus({preventScroll: true});
        status.textContent = '';
      } catch {
        if (!signal.aborted) status.textContent = 'No se pudo cargar la selección. Revisa los filtros y vuelve a intentar.';
      } finally {
        if (!signal.aborted) {
          root.removeAttribute('aria-busy');
          apply.disabled = clear.disabled = false;
        }
      }
    }

    function scrollOffsets() {
      return Array.from(results.querySelectorAll('.participation-scroll'), ele => ele.scrollTop);
    }

    function restoreScroll(offsets) {
      results.querySelectorAll('.participation-scroll').forEach((element, index) => {
        element.scrollTop = offsets[index] ?? 0;
      });
    }

    function returnToChart() {
      if (external) {
        request?.abort();
        root.hidden = true;
        leaveExternal?.();
        return;
      }
      const entry = previous.pop();
      if (!entry) return;
      request?.abort();
      root.removeAttribute('aria-busy');
      apply.disabled = clear.disabled = false;
      status.textContent = '';
      ({current, selected} = entry);
      draw();
      restoreScroll(entry.scroll);
      focusPicker();
    }

    function choose(chart, row, event) {
      const menu = event.type === 'contextmenu';
      const currentPaths = selected?.chart === chart ? selected.paths : [];
      const present = currentPaths.some(path => encode(path) === encode(row.path));
      const multiple = !menu && (event.ctrlKey || event.metaKey);
      const paths = multiple ? present ? currentPaths.filter(path => encode(path) !== encode(row.path))
        : [...currentPaths, row.path] : !menu && present && currentPaths.length === 1 ? [] : [row.path];
      const active = paths.length ? {chart, path: paths.at(-1), paths, name: paths.length === 1 ?
        paths.at(-1).map(label).join(' · ') : paths.length + ' seleccionados', menu} : null;
      const query = pathQuery({focus_family: active?.chart === 'family' ? paths.map(path => path[0]) : null,
        focus_item: active?.chart === 'item' ? paths.map(encode) : null,
        offset: chart === 'family' ? null : current.query.get('offset')});
      load(current.mode, query, {selection: active, focus: true});
    }

    function changeLevel(level, parent = null) {
      load(current.mode, pathQuery({level, parent, focus_family: null, focus_item: null, offset: null}), {selection: null});
    }

    function openDrill(mode) {
      if (mode === 'monthly') {
        const query = new URLSearchParams();
        const level = current.data.level;
        if (selected.chart === 'family') query.set('family', selected.path[0]);
        else if (level === 'pairs') {
          query.set('product', selected.path[0]);
          query.set('customer', selected.path[1]);
        } else if (level === 'customers') {
          query.set('customer', selected.path[0]);
          if (current.data.parent != null) query.set('product', current.data.parent);
        } else query.set('product', selected.path[0]);
        const business = sourceFilters.getAll('business');
        if (business.length === 1) query.set('business', business[0]);
        load(mode, query, {remember: true, selection: null});
        return;
      }
      const query = new URLSearchParams(sourceFilters);
      query.set(mode === 'detail' ? 'detail' : 'selected_family', selected.path[0]);
      if (mode === 'sales') expandedTypes.clear();
      load(mode, query, {remember: true, selection: null});
    }

    function selectionControls() {
      if (!selected) return null;
      const row = node('div', null, 'budget-participation-actions');
      row.append(node('strong', selected.name),
        control('Quitar selección', () => load(current.mode, pathQuery({
          focus_family: null, focus_item: null, offset: null}), {selection: null})));
      if (current.mode === 'detail' || selected.paths.length > 1) return row;
      const monthly = control('Ventas x Familia Mes a Mes', () => openDrill('monthly'));
      monthly.dataset.drillAction = '';
      row.append(monthly);
      if (selected.chart === 'family') {
        row.append(control('Detalle Participación x Familia x producto', () => openDrill('detail')),
          control('Detalle de ventas', () => openDrill('sales')));
      } else if (current.data.level === 'item') {
        row.append(control('Ver clientes del artículo', () => changeLevel('customers', selected.path[0])));
      }
      return row;
    }

    function pager(page, update) {
      const controls = node('div', null, 'budget-participation-pager');
      if (page.total > page.size) {
        const first = page.offset + 1;
        const last = Math.min(page.total, page.offset + page.size);
        controls.append(control('Anterior', () => update(Math.max(0, page.offset - page.size)), !page.offset),
          node('span', first + '–' + last + ' de ' + page.total),
          control('Siguiente', () => update(page.offset + page.size), last >= page.total));
      }
      return controls;
    }

    function contextCards(data, labels) {
      const section = node('dl', null, 'budget-participation-context');
      const fields = [['Desde', dateName(data.period.first)], ['Hasta', dateName(data.period.last)], ...labels];
      for (const [text, reading] of fields) {
        const pair = node('div');
        pair.append(node('dt', text), node('dd', reading));
        section.append(pair);
      }
      return section;
    }

    function participationCharts(data) {
      const grid = node('div', null, 'budget-participation-grid');
      const chart = window.pacificSalesParticipation.chart;
      const selectedFor = name => ({onActivate: (row, event) => choose(name, row, event),
        isActive: path => selected?.chart === name && selected.paths.some(item => encode(item) === encode(path))});
      const family = chart('budgetPartFamilies', 'Participación y rentabilidad por familia', data.families,
        {...selectedFor('family'), highlight: selected?.chart === 'item'});
      family.dataset.budgetChart = 'family';
      const items = chart('budgetPartItems', 'Participación y rentabilidad por ' + levelLabels[data.level].toLocaleLowerCase('es-CO'),
        data.items.rows, selectedFor('item'));
      items.dataset.budgetChart = 'item';
      if (current.mode === 'main') {
        const levels = node('div', null, 'budget-participation-actions');
        levels.append(control('Volver a artículos', () => changeLevel('item'), data.level === 'item'),
          control('Mostrar clientes', () => changeLevel('customers'), data.level === 'customers' && data.parent == null),
          control('Expandir artículos y clientes', () => changeLevel('pairs'), data.level === 'pairs'));
        if (data.parent != null) levels.append(node('strong', label(data.parent)));
        items.querySelector('h3').after(levels);
      }
      items.append(pager(data.items, offset => load(current.mode, pathQuery({offset}))));
      grid.append(family, items);
      const details = selectionControls();
      if (details) results.append(details);
      results.append(grid);
    }

    function selectBox(title, options, active, change) {
      const field = node('label', title, 'budget-participation-select');
      const input = node('select');
      for (const [key, text] of Object.entries(options)) {
        const option = node('option', text);
        option.value = key;
        option.selected = key === active;
        input.append(option);
      }
      input.addEventListener('change', () => change(input.value));
      field.append(input);
      return field;
    }

    function monthMatrix(data) {
      const card = panel('Ventas y margen por cliente, sucursal, familia y artículo', 'budgetPartMonthMatrix');
      const matrix = tableSetup('Matriz mensual de ventas y margen');
      matrix.scroll.classList.add('budget-participation-matrix');
      const crumbs = node('div', null, 'budget-participation-actions');
      const fields = Object.keys(matrixLabels);
      const base = fields.indexOf(data.row_axis);
      const rowAxes = node('div', null, 'budget-participation-actions');
      const {family, ...columnLabels} = calendarLabels;
      rowAxes.append(selectBox('Filas', matrixLabels, data.row_axis, row_axis => load('monthly', pathQuery({
        row_axis, path: null, focus: null, focus_period: null, offset: null}))),
      selectBox('Columnas', columnLabels, data.column_axis, column_axis => load('monthly', pathQuery({
        column_axis, column_offset: null}))));
      if (data.path.length) {
        crumbs.append(control(matrixLabels[data.row_axis], () => setPath([])));
        data.path.forEach((name, index) => crumbs.append(control(label(name), () => setPath(data.path.slice(0, index + 1)),
          index === data.path.length - 1)));
      }
      function setPath(path) {
        load('monthly', pathQuery({path: encode(path), offset: null}));
      }
      function pick(path, period = null) {
        const same = encode(path) === current.query.get('focus') && period === current.query.get('focus_period');
        load('monthly', pathQuery({focus: same ? null : encode(path), focus_period: same ? null : period,
          plot_period: null, plot_family: null}));
      }
      const dimension = header(matrix.head, matrixLabels[fields[base + data.path.length]]);
      dimension.rowSpan = 2;
      const metrics = matrix.head.parentElement.insertRow();
      for (const period of [...data.columns.rows, null]) {
        const headingText = period == null ? 'Total general' : periodName(period);
        const column = header(matrix.head, headingText, 'colgroup');
        column.colSpan = 2;
        header(metrics, 'Ventas');
        header(metrics, 'Margen');
      }
      function values(row, reading, path, period) {
        for (const [text, detail] of [['Ventas', amount(reading?.sales)], ['Margen', ratio(reading?.margin)]]) {
          const cell = row.insertCell();
          if (path && reading) {
            const entry = control(detail, () => pick(path, period));
            entry.classList.add('budget-participation-cell');
            entry.setAttribute('aria-label', label(path.at(-1)) + ' · ' +
              (period ? periodName(period) : 'total') + ' · ' + text + ' ' + detail);
            entry.setAttribute('aria-pressed', String(current.query.get('focus') === encode(path) &&
              current.query.get('focus_period') === period));
            cell.append(entry);
          } else cell.textContent = detail;
        }
      }
      for (const group of data.matrix.rows) {
        const row = matrix.body.insertRow();
        const name = label(group.path.at(-1));
        const cell = header(row, '', 'row');
        if (base + group.path.length < fields.length) {
          cell.append(control('＋ ' + name, () => setPath(group.path)));
        } else cell.append(control(name, () => pick(group.path)));
        for (const period of data.columns.rows) values(row, group.cells[period], group.path, period);
        values(row, group.total, group.path, null);
      }
      const foot = matrix.foot.insertRow();
      header(foot, 'Total', 'row');
      for (const period of data.columns.rows) values(foot, data.column_totals[period], null, period);
      values(foot, data.matrix_total, null, null);
      card.append(rowAxes, crumbs, matrix.scroll);
      if (data.columns.total > data.columns.size) {
        const pagination = pager(data.columns, column_offset => load('monthly', pathQuery({column_offset})));
        pagination.setAttribute('aria-label', 'Páginas de columnas');
        card.append(pagination);
      }
      card.append(pager(data.matrix, offset => load('monthly', pathQuery({offset}))));
      return card;
    }

    function monthlyDetail(data) {
      const context = [['Familia', label(data.context.family) ?? 'Todas'], ['Artículo', label(data.context.product) ?? 'Todos'],
        ['Cliente', label(data.context.customer ?? data.context.document) ?? 'Todos'],
        ['Unidad de negocio', label(data.context.business) ?? 'Todas'], ['Ventas · COP', amount(data.total.sales)],
        ['Rentabilidad', ratio(data.total.margin)]];
      const chartCard = panel('Ventas, costo y margen por mes', 'budgetPartMonthlyChart');
      const windowLabel = 'Ventana del informe ' + data.window.map(dateName).join(' – ');
      chartCard.append(node('p', windowLabel, 'muted'));
      const fromMatrix = current.query.has('focus');
      const axes = node('div', null, 'budget-participation-actions');
      const {day, ...chartLabels} = calendarLabels;
      axes.append(selectBox('Nivel del gráfico', chartLabels, data.chart_axis, chart_axis => load('monthly', pathQuery({
        chart_axis, chart_period: null, plot_period: null, plot_family: null, offset: null, column_offset: null}))));
      const activePeriod = current.query.get('plot_period');
      if (activePeriod) axes.append(control('Ver familias del período', () => load('monthly', pathQuery({
        chart_axis: 'family', chart_period: activePeriod, plot_period: null, plot_family: null}))));
      chartCard.append(axes);
      const rows = data.chart.map(entry => ({...entry,
        name: entry.period ? periodName(entry.period) : label(entry.family),
        key: encode([entry.period, entry.family]), margin: fromMatrix ? entry.highlight?.margin ?? null : entry.margin,
        highlight_sales: entry.highlight?.sales, highlight_cost: entry.highlight?.cost}));
      if (rows.length) chartCard.append(window.pacificSalesSummaryVisuals.salesCostAndMargin(rows, {
        amount, ratio, resizeSignal: sizing.signal, highlight: fromMatrix,
        isActive: key => Boolean(activePeriod || current.query.has('plot_family')) &&
          key === encode([activePeriod, current.query.get('plot_family')]),
        onActivate: index => {
          const {period, family} = rows[index];
          const same = (period ?? current.query.get('chart_period')) === activePeriod &&
            family === current.query.get('plot_family');
          load('monthly', pathQuery({plot_period: same ? null : period ?? current.query.get('chart_period'),
            plot_family: same ? null : family, path: null, offset: null, column_offset: null,
            focus: null, focus_period: null}));
        },
      }));
      if (activePeriod || current.query.has('plot_family') || fromMatrix) chartCard.append(control('Quitar selección',
        () => load('monthly', pathQuery({plot_period: null, plot_family: null, focus: null, focus_period: null,
          offset: null, column_offset: null}))));
      if (!rows.length) chartCard.append(node('p', 'Sin resultados para esta selección.', 'muted'));
      results.append(contextCards(data, context), chartCard, monthMatrix(data));
    }

    function salesGroups(title, id, rows, total, children, familySelection = false) {
      const card = panel(title, id);
      const table = tableSetup(title);
      header(table.head, title);
      for (const [, text] of moneyLabels) header(table.head, text);
      function append(group, parent = null) {
        const row = table.body.insertRow();
        const name = header(row, '', 'row');
        if (children) {
          const kind = parent ?? group.name;
          const kindBusiness = parent === null ? null : group.name;
          const active = current.query.get('kind') === kind && current.query.get('kind_business') === kindBusiness;
          if (parent === null && children[kind]?.length) {
            const expanded = expandedTypes.has(kind);
            const toggle = control(expanded ? '−' : '+', () => {
              if (expanded) expandedTypes.delete(kind);
              else expandedTypes.add(kind);
              draw();
              results.querySelectorAll('[data-type-expander]').forEach(entry => {
                if (entry.dataset.typeExpander === kind) entry.focus({preventScroll: true});
              });
            });
            toggle.classList.add('budget-type-expander');
            toggle.dataset.typeExpander = kind;
            toggle.setAttribute('aria-expanded', String(expanded));
            toggle.setAttribute('aria-label', (expanded ? 'Contraer ' : 'Expandir ') + label(kind));
            name.append(toggle);
          }
          const toggle = control(label(group.name), () => load('sales', pathQuery({
            kind: active ? null : kind, kind_business: active ? null : kindBusiness,
            document_pick: null, offset: null})));
          toggle.setAttribute('aria-pressed', String(active));
          if (parent != null) toggle.classList.add('budget-type-child');
          name.append(toggle);
        } else if (familySelection) {
          const active = current.query.get('family_pick') === group.name;
          const toggle = control(label(group.name), () => load('sales', pathQuery({
            family_pick: active ? null : group.name, kind: null, kind_business: null, document_pick: null, offset: null})));
          toggle.setAttribute('aria-pressed', String(active));
          name.append(toggle);
        } else name.textContent = label(group.name);
        for (const [key] of moneyLabels) row.insertCell().textContent = amount(group[key]);
      }
      for (const group of rows) {
        append(group);
        if (expandedTypes.has(group.name)) {
          for (const item of children?.[group.name] ?? []) append(item, group.name);
        }
      }
      const foot = table.foot.insertRow();
      header(foot, 'Total', 'row');
      for (const [name] of moneyLabels) foot.insertCell().textContent = amount(total[name]);
      card.append(table.scroll);
      return card;
    }

    function documents(data) {
      const summary = node('div', null, 'budget-participation-grid');
      summary.append(salesGroups('Tipo de documento', 'budgetPartTypes', data.types, data.scope_total,
        data.type_children), salesGroups('Familia', 'budgetPartFamilyDetail', data.families, data.family_total, null, external));
      const card = panel('Detalle documental', 'budgetPartDocuments');
      const table = tableSetup('Movimientos de venta');
      table.scroll.classList.add('budget-participation-documents');
      const amounts = [...moneyLabels.map(([key]) => key), 'qty', 'unit_price', 'cost', 'tax'];
      for (const [column, title] of columns) {
        const selected = data.sort[0] === column;
        const cell = header(table.head, '');
        const direction = selected && data.sort[1] === 'asc' ? 'desc' : 'asc';
        if (selected) cell.setAttribute('aria-sort', data.sort[1] === 'asc' ? 'ascending' : 'descending');
        cell.append(control(title, () => load('sales', pathQuery({sort: encode([column, direction]), offset: null}))));
      }
      for (const document of data.documents.rows) {
        const row = table.body.insertRow();
        const key = encode(documentKeys.map(column => document[column]));
        const active = key === current.query.get('document_pick');
        row.toggleAttribute('data-selected', active);
        for (const [column] of columns) {
          const cell = row.insertCell();
          if (column === 'consecutive') {
            const select = control(label(document.consecutive), () => load('sales', pathQuery({
              document_pick: active ? null : key, kind: null, kind_business: null, offset: null})));
            select.classList.add('budget-participation-cell');
            select.setAttribute('aria-label', 'Seleccionar ' + document.kind + ' ' + label(document.consecutive));
            select.setAttribute('aria-pressed', String(active));
            cell.append(select);
          } else cell.textContent = column === 'day' ? dateName(document.day) :
            column === 'margin' ? ratio(document.margin) :
              amounts.includes(column) ? amount(document[column]) : label(document[column]);
        }
      }
      const foot = table.foot.insertRow();
      for (const [column] of columns) {
        if (column === 'kind') header(foot, 'Total', 'row');
        else foot.insertCell().textContent = column === 'margin' ? ratio(data.total.margin) :
          amounts.includes(column) ? amount(data.total[column]) : '';
      }
      if (current.query.has('document_pick') || current.query.has('kind')) card.append(control('Quitar selección',
        () => load('sales', pathQuery({document_pick: null, kind: null, kind_business: null, offset: null}))));
      card.append(table.scroll, pager(data.documents, offset => load('sales', pathQuery({offset}))));
      const labels = external ? [['Unidad de negocio', label(data.business)], ['Vendedor', label(data.seller ?? 'Todos')]] :
        [['Familia', data.family]];
      results.append(contextCards(data, labels), summary, card);
    }

    function draw() {
      sizing?.abort();
      sizing = new AbortController();
      results.replaceChildren();
      const {mode, data} = current;
      form.hidden = mode !== 'main';
      if (mode !== 'main') {
        const header = node('div', null, 'budget-participation-detail-heading');
        const title = node('h3', descriptions[mode]);
        title.tabIndex = -1;
        header.append(title, control(external ? 'Volver a la Comparativa' : 'Volver a Participación', returnToChart));
        results.append(header);
      }
      if (mode === 'sales') documents(data);
      else if (mode === 'monthly') monthlyDetail(data);
      else {
        const labels = [['Familia', data.active_family ?? 'Todas'], ['Artículo', data.active_item ?? 'Todos']];
        if (external) labels.push(['Unidad de negocio', label(data.business)], ['Vendedor', label(data.seller ?? 'Todos')]);
        results.append(contextCards(data, labels));
        participationCharts(data);
      }
    }

    function applyFilters(filters) {
      load('main', filters, {filters, selection: null});
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      applyFilters(picker.selection());
    });
    form.addEventListener('change', event => {
      if (event.target.name !== 'indicator') return;
      const filters = new URLSearchParams(sourceFilters);
      filters.set('indicator', event.target.value);
      applyFilters(filters);
    });
    clear.addEventListener('click', () => applyFilters(initial()));
    root.addEventListener('keydown', event => {
      if (event.key === 'Escape' && selected) {
        event.preventDefault();
        load(current.mode, pathQuery({focus_family: null, focus_item: null}), {selection: null});
      }
    });
    return {root, open(mode, query, back) {
      leaveExternal = back;
      root.hidden = false;
      previous.length = 0;
      current = null;
      results.replaceChildren();
      expandedTypes.clear();
      load(mode, query, {selection: null, remember: true});
    }, show(visible) {
      root.hidden = !visible;
      if (!visible) {
        request?.abort();
        root.removeAttribute('aria-busy');
        apply.disabled = clear.disabled = false;
        status.textContent = '';
      } else if (!current && !external) applyFilters(initial());
    }};
  }

  return {create};
})();
