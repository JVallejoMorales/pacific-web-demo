'use strict';

window.pacificFinanceMatrix = (() => {
  const commercialFields = [['seller', 'Vendedor'], ['city', 'Ciudad'], ['customer', 'Cliente'],
    ['center', 'Centro de operación'], ['business', 'Unidad de negocio']];
  const levels = [['year', 'Año'], ['quarter', 'Trimestre'], ['month', 'Mes'], ['day', 'Día']];
  const labels = {
    family: ['Ventas por familia', 'Familia / Artículo / Cliente / UM'],
    client: ['Ventas por cliente', 'Cliente / Familia / Artículo / UM'],
    var: ['Variación de margen y cantidad', 'Familia'],
    business: ['Ventas por unidad y familia', 'Unidad de negocio'],
    inventory: ['Ventas por familia y tipo de inventario', 'Inventario'],
    commission: ['Resumen de ventas para comisiones', 'Vendedor / Cliente / Documento / Artículo'],
    city: ['Ventas por país, departamento y ciudad', 'País'],
    'city-unit': ['Ventas por unidad de negocio', 'Unidad de negocio']
  };
  const baseMeasures = [['sales', 'Ventas'], ['cost', 'Costo'], ['qty', 'Qty (UM)'], ['kg', 'Cant(kg)'], ['margin', 'Margen']];
  const inventoryMeasures = [['sales_ly', 'Ventas LY'], ['qty_ly', 'Qty (UM) LY'], ['kg_ly', 'Cant(kg) LY'],
    ['sales', 'Ventas'], ['qty', 'Qty (UM)'], ['kg', 'Cant(kg)'], ['margin', 'Margen']];
  const commissionMeasures = [['qty', 'Cantidad'], ['average_cost', 'Costo unitario'], ['cost', 'Costo'],
    ['unit_price', 'Precio unitario'], ['sales', 'Subtotal'], ['margin', 'Margen']];
  const money = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 0});
  const unitCost = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 3, maximumFractionDigits: 3});
  const quantity = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const precise = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 7});
  const rate = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const date = new Intl.DateTimeFormat('es-CO', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});
  const month = new Intl.DateTimeFormat('es-CO', {month: 'short', year: 'numeric', timeZone: 'UTC'});
  const monthName = new Intl.DateTimeFormat('es-CO', {month: 'long', timeZone: 'UTC'});
  const display = value => value === '' ? '(En blanco)' : value;
  const iso = day => date.format(new Date(day + 'T00:00:00Z'));
  const stringify = value => JSON.stringify(value);
  const originalSort = () => ['', 'label', 'asc'];

  function titleOf(period) {
    if (period === 'total') return 'Total';
    if (/^m\d{2}$/.test(period)) return monthName.format(new Date('2000-' + period.slice(1) + '-01T00:00:00Z'));
    if (/^T[1-4]$/.test(period)) return 'Trimestre ' + period.slice(1);
    if (period.length === 4) return period;
    if (period.includes('-T')) return period.replace('-T', ' · T');
    if (period.length === 7) return month.format(new Date(period + '-01T00:00:00Z'));
    return iso(period);
  }

  function create(source, kind, linked) {
    const {node, button, group, choices, panel, tableSetup, heading, item} = window.pacificSalesClientStatus.components;
    const isVar = kind === 'var';
    const isInventory = kind === 'inventory';
    const isCommission = kind === 'commission';
    const isCityGeo = kind === 'city';
    const isCityUnit = kind === 'city-unit';
    const hasTotalColumn = !isVar && !isCommission;
    const defaultAxis = isCommission ? 'month' : 'year';
    const pairedRows = kind === 'business' || isInventory || isCityGeo;
    const fields = isVar ? commercialFields.filter(([key]) => key !== 'city')
      : isInventory ? [...commercialFields, ['inventory', 'Inventario']]
      : isCommission ? [...commercialFields, ['warehouse', 'Almacén']]
      : isCityGeo ? commercialFields.filter(([key]) => key !== 'customer') : commercialFields;
    const measurements = isCommission ? commissionMeasures : isInventory ? inventoryMeasures
      : isVar ? [...baseMeasures, ['margin_dir', 'Var. margen'], ['qty_dir', 'Var. cantidad']] : baseMeasures;
    const [title, rowTitle] = labels[kind];
    const root = node('section', null, 'sales-finance-matrix');
    root.toggleAttribute('data-document-item', isVar);
    root.toggleAttribute('data-finance-inventory', isInventory);
    root.toggleAttribute('data-finance-commission', isCommission);
    root.toggleAttribute('data-finance-city', Boolean(linked));
    root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters');
    form.setAttribute('aria-label', 'Filtros de ' + title + ' de Financiero');
    form.hidden = true;
    const meta = node('p', null, 'general-context');
    meta.hidden = isCityUnit;
    const status = node('p', null, 'finance-matrix-status');
    status.setAttribute('role', 'status');
    const card = panel(title, 'finance-matrix-' + kind + '-title');
    card.hidden = true;
    const table = tableSetup('Matriz de ' + title.toLocaleLowerCase('es-CO'));
    const head = table.head.parentElement;
    const tools = node('div', null, 'finance-quantity-matrix-controls');
    const axisLabel = node('label', 'Período en columnas');
    const axis = node('select');
    for (const [value, label] of isInventory || isCommission || linked ? levels.slice(0, 3) : levels) {
      const choice = node('option', label);
      choice.value = value;
      axis.append(choice);
    }
    axis.value = defaultAxis;
    axisLabel.append(axis);
    const rowLevel = node('select');
    const pager = node('span', null, 'finance-quantity-pages');
    const previous = button('‹', 'btn ghost'), next = button('›', 'btn ghost');
    previous.setAttribute('aria-label', 'Períodos anteriores');
    next.setAttribute('aria-label', 'Períodos siguientes');
    const pageText = node('span');
    pager.append(previous, pageText, next);
    tools.append(axisLabel);
    if (pairedRows) {
      const rowsLabel = node('label', 'Nivel inicial de filas');
      for (const [value, name] of [['2', isCityGeo ? 'Departamento' : 'Familia'], ['1', rowTitle]]) {
        const option = node('option', name);
        option.value = value;
        rowLevel.append(option);
      }
      rowsLabel.append(rowLevel);
      tools.append(rowsLabel);
    }
    tools.append(pager);
    card.append(tools, table.scroll);
    root.append(form);
    if (isCityGeo) root.append(linked.bar);
    root.append(meta, status, card);

    let options, calendar, picker, itemPicker, state, pending, defaultCenters;
    let paymentCalendar, paymentPicker, defaultBusiness, clientPicker;
    let query = new URLSearchParams({date: '2026'});
    let sort = originalSort();
    const branches = new Map();
    const requests = new Map();
    const menuRefresh = [];
    const closeMenus = () => form.querySelectorAll('.finance-filter-menu[open]').forEach(menu => { menu.open = false; });

    function option(value) {
      const wrapper = node('label', display(value));
      const input = node('input');
      input.type = 'checkbox';
      input.value = value;
      wrapper.prepend(input);
      return {wrapper, input};
    }

    function search(title, update) {
      const input = node('input');
      input.type = 'search';
      input.placeholder = 'Buscar ' + title.toLocaleLowerCase('es-CO');
      input.setAttribute('aria-label', input.placeholder);
      input.oninput = () => update(input.value.trim().toLocaleLowerCase('es-CO'));
      return input;
    }

    function menu(title, controls, value) {
      const label = node('div', null, 'finance-filter');
      const detail = node('details', null, 'finance-filter-menu');
      const summary = node('summary');
      const body = node('div', null, 'finance-filter-popup');
      const done = button('Listo', 'btn ghost');
      done.onclick = () => { detail.open = false; summary.focus(); };
      controls.querySelector('legend').classList.add('finance-visually-hidden');
      body.append(controls, done);
      detail.append(summary, body);
      label.append(node('span', title), detail);
      const update = () => {
        summary.textContent = value();
        summary.setAttribute('aria-label', title + ': ' + summary.textContent);
      };
      body.addEventListener('change', update);
      detail.addEventListener('toggle', () => {
        if (detail.open) for (const other of form.querySelectorAll('.finance-filter-menu[open]')) {
          if (other !== detail) other.open = false;
        }
      });
      update();
      menuRefresh.push(update);
      return label;
    }

    function productTree() {
      const field = group('Familia y artículo');
      const list = node('div', null, 'client-state-options finance-product-tree');
      const entries = options.items.map(({family, products}) => {
        const detail = node('details');
        const header = node('summary');
        header.setAttribute('aria-label', 'Desplegar ' + display(family));
        const parent = option(family);
        const body = node('div', null, 'finance-date-level');
        const children = products.map(option);
        const update = () => {
          const selected = children.filter(child => child.input.checked).length;
          parent.input.checked = selected === children.length;
          parent.input.indeterminate = selected > 0 && selected < children.length;
        };
        parent.input.onchange = () => { children.forEach(child => { child.input.checked = parent.input.checked; }); update(); };
        body.addEventListener('change', update);
        header.append(parent.wrapper);
        body.append(...children.map(child => child.wrapper));
        detail.append(header, body);
        list.append(detail);
        return {family, detail, parent, children, update};
      });
      const find = search('familia o artículo', term => {
        for (const entry of entries) {
          const familyMatches = display(entry.family).toLocaleLowerCase('es-CO').includes(term);
          for (const child of entry.children) {
            child.wrapper.hidden = !familyMatches && !child.wrapper.textContent.toLocaleLowerCase('es-CO').includes(term);
          }
          entry.detail.hidden = !familyMatches && entry.children.every(child => child.wrapper.hidden);
          if (term && !familyMatches && !entry.detail.hidden) entry.detail.open = true;
        }
      });
      const whole = isVar || isInventory ? option('Seleccionar todo') : null;
      const syncWhole = () => {
        if (!whole) return;
        whole.input.checked = allSelected();
        whole.input.indeterminate = !whole.input.checked && tokens().length > 0;
      };
      field.append(find);
      if (whole) {
        whole.input.onchange = () => {
          for (const entry of entries) {
            entry.children.forEach(child => { child.input.checked = whole.input.checked; });
            entry.update();
          }
          syncWhole();
        };
        list.addEventListener('change', syncWhole);
        field.append(whole.wrapper);
      }
      field.append(list);
      const tokens = () => entries.flatMap(({family, parent, children}) => parent.input.checked ? [[family]]
        : children.filter(child => child.input.checked).map(child => [family, child.input.value]));
      const authorDefaults = () => isVar && entries.every(entry => entry.family ? entry.parent.input.checked
        : entry.children.every(child => !child.input.checked));
      const allSelected = () => entries.every(entry => entry.parent.input.checked);
      function reset() {
        for (const entry of entries) {
          if (isVar) entry.children.forEach(child => { child.input.checked = Boolean(entry.family); });
          entry.update();
        }
        syncWhole();
        find.oninput();
      }
      reset();
      return {field, tokens, reset, authorDefaults, allSelected, summary() {
        if (authorDefaults()) return 'Familias con nombre';
        const picked = tokens();
        if (!picked.length || allSelected()) return 'Todas';
        return picked.length === 1 ? display(picked[0].at(-1)) : picked.length + ' selecciones';
      }};
    }

    function geographyTree(paths) {
      const field = group('Cliente');
      const directory = node('div', null, 'client-state-options finance-product-tree finance-city-directory');
      const selection = new Set();
      const structure = new Map();
      paths.forEach((path, index) => {
        let level = structure;
        path.forEach((name, depth) => {
          if (!level.has(name)) level.set(name, {path: path.slice(0, depth + 1), members: [], children: new Map()});
          const branch = level.get(name);
          branch.members.push(index);
          level = branch.children;
        });
      });
      const rendered = [];

      function sync() {
        for (const {source, control} of rendered) {
          const n = source.members.filter(id => selection.has(id)).length;
          control.input.checked = n === source.members.length;
          control.input.indeterminate = n > 0 && !control.input.checked;
        }
      }

      function tree(source) {
        const name = source.path.at(-1);
        const control = option(name);
        const children = [...source.children.values()].map(tree);
        let element = control.wrapper;
        if (children.length) {
          element = node('details');
          const summary = node('summary');
          summary.setAttribute('aria-label', 'Desplegar ' + display(name));
          summary.append(control.wrapper);
          const body = node('div', null, 'finance-date-level');
          body.append(...children.map(child => child.element));
          element.append(summary, body);
        }
        control.input.onchange = () => {
          for (const member of source.members) {
            if (control.input.checked) selection.add(member);
            else selection.delete(member);
          }
          sync();
        };
        const entry = {source, element, control, children};
        rendered.push(entry);
        return entry;
      }

      const roots = [...structure.values()].map(tree);
      directory.append(...roots.map(root => root.element));
      const normalized = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es-CO');
      function searchBranch(entry, term, parentMatches) {
        const matches = parentMatches || normalized(display(entry.source.path.at(-1))).includes(term);
        const results = entry.children.map(child => searchBranch(child, term, matches));
        const visible = matches || results.some(Boolean);
        entry.element.hidden = !visible;
        if (term && entry.children.length && visible && !matches) entry.element.open = true;
        return visible;
      }
      const finder = search('cliente o ubicación', term => roots.forEach(entry => searchBranch(entry, normalized(term), false)));
      const all = option('Seleccionar todo');
      all.input.onchange = () => {
        selection.clear();
        if (all.input.checked) paths.forEach((_, index) => selection.add(index));
        sync();
      };
      directory.addEventListener('change', () => {
        all.input.checked = selection.size === paths.length;
        all.input.indeterminate = selection.size > 0 && !all.input.checked;
      });
      field.append(finder, all.wrapper, directory);
      function tokens() {
        if (selection.size === paths.length) return [];
        const take = entry => entry.source.members.every(id => selection.has(id))
          ? [entry.source.path] : entry.children.flatMap(take);
        return roots.flatMap(take);
      }
      return {field, tokens, reset() {
        selection.clear();
        all.input.indeterminate = false;
        sync();
      }, summary() {
        const values = tokens();
        if (!values.length) return 'Todos';
        return values.length === 1 ? display(values[0].at(-1)) : values.length + ' selecciones';
      }};
    }

    function createFilters() {
      const filterGrid = node('div', null, 'finance-filter-grid');
      picker = window.pacificFinanceQuantity.calendarPicker(node, group, calendar);
      filterGrid.append(menu(isCommission ? 'Fecha documental' : 'Año, mes y día', picker.field, picker.summary));
      for (const [key, label] of fields) {
        const control = choices(key, label, options[key]);
        if ((key === 'customer' || key === 'inventory' || isCommission) && !control.querySelector('input[type="search"]')) {
          const directory = [...control.querySelectorAll('label')];
          const find = search(label, term => directory.forEach(row => {
            row.hidden = !row.textContent.toLocaleLowerCase('es-CO').includes(term);
          }));
          control.insertBefore(find, control.querySelector('.client-state-options'));
        }
        if (isInventory && key === 'center' || isCommission && key === 'business') {
          for (const input of control.querySelectorAll('input[type="checkbox"]')) {
            input.defaultChecked = isInventory ? defaultCenters.includes(input.value) : input.value === defaultBusiness;
          }
        }
        filterGrid.append(menu(label, control, () => {
          const names = [...control.querySelectorAll('input:checked')].map(input => display(input.value));
          if (!names.length || names.length === options[key].length) return 'Todos';
          return names.length === 1 ? names[0] : names.length + ' seleccionados';
        }));
      }
      if (isCityGeo) {
        clientPicker = geographyTree(options.geo_clients);
        filterGrid.append(menu('Cliente', clientPicker.field, clientPicker.summary));
      }
      if (isCommission) {
        paymentPicker = window.pacificFinanceQuantity.calendarPicker(node, group, paymentCalendar);
        paymentPicker.field.querySelector('legend').textContent = 'Fechas de recaudo';
        filterGrid.append(menu('Fecha de recaudo', paymentPicker.field, paymentPicker.summary));
      } else {
        itemPicker = productTree();
        filterGrid.append(menu('Familia y artículo', itemPicker.field, itemPicker.summary));
      }
      const actions = node('div', null, 'sales-inline-filter-actions');
      const submit = button('Aplicar filtros', 'btn primary');
      submit.type = 'submit';
      const reset = button('Limpiar filtros', 'btn ghost');
      reset.onclick = () => {
        form.reset();
        picker.reset();
        itemPicker?.reset();
        paymentPicker?.reset();
        clientPicker?.reset();
        for (const find of form.querySelectorAll('input[type="search"]')) find.oninput?.();
        menuRefresh.forEach(update => update());
        closeMenus();
        axis.value = defaultAxis;
        if (pairedRows) rowLevel.value = '2';
        sort = originalSort();
        const initial = new URLSearchParams({date: '2026'});
        if (linked) linked.apply(initial, true);
        else load(initial, 0);
      };
      actions.append(submit, reset);
      form.append(filterGrid, actions);
      if (isCommission) form.append(node('p', 'La matriz usa la fecha documental. La fecha de recaudo corresponde a Cartera.', 'general-note'));
      form.hidden = false;
    }

    function address(params, page, extra = {}) {
      const result = new URLSearchParams(params);
      result.set('view', kind);
      result.set('axis', axis.value);
      result.set('columns', String(page));
      result.set('sort', stringify(sort));
      if (pairedRows) result.set('level', rowLevel.value);
      if (linked) for (const choice of linked.filters(kind)) result.append('cross', stringify(choice));
      for (const [key, value] of Object.entries(extra)) result.set(key, value);
      const endpoint = linked ? 'finance-city' : isCommission ? 'finance-commissions'
        : isInventory ? 'finance-inventory' : 'finance-matrix';
      return '/api/v1/sales/' + endpoint + '?' + result;
    }

    async function fetchMatrix(path, signal) {
      const response = await fetch(path, {signal});
      if (!response.ok) throw new Error('Consulta de Financiero');
      const result = await response.json();
      if (result.instance_id !== source.comparatives_instance_id || result.view !== kind) throw new Error('Origen distinto');
      return result;
    }

    function setSort(th, title, period, measure) {
      const control = button(title, 'text-btn finance-matrix-sort');
      const active = sort[0] === period && sort[1] === measure;
      control.dataset.action = 'sort:' + period + ':' + measure;
      control.setAttribute('aria-label', measure === 'label' ? title : title + ' · ' + titleOf(period));
      if (active) th.setAttribute('aria-sort', sort[2] === 'asc' ? 'ascending' : 'descending');
      control.onclick = () => {
        const ascending = active ? sort[2] === 'desc' : measure === 'label';
        sort = [period, measure, ascending ? 'asc' : 'desc'];
        load(query, state.matrix.page, control.dataset.action);
      };
      th.replaceChildren(control);
    }

    function drawHead() {
      const measures = table.head;
      measures.replaceChildren();
      const layer = node('tr');
      head.replaceChildren(layer, measures);
      const corner = heading(layer, '');
      corner.rowSpan = 2;
      setSort(corner, rowTitle, '', 'label');
      if (pairedRows) {
        const second = heading(layer, isCityGeo ? 'Departamento / Ciudad y detalle' : 'Familia / Artículo / Cliente / UM');
        second.rowSpan = 2;
        second.classList.add('finance-matrix-business-label');
      }
      const periods = hasTotalColumn ? [...state.matrix.columns, 'total'] : state.matrix.columns;
      for (const period of periods) {
        const subtotal = state.matrix.subtotal_columns?.includes(period);
        const headingCell = heading(layer, (subtotal ? 'Subtotal ' : '') + titleOf(period));
        const prior = state.prior_periods?.[period];
        if (prior?.first) headingCell.title = 'Comparación con ' + iso(prior.first) + ' a ' + iso(prior.last)
          + ' (' + prior.days + ' fechas)';
        headingCell.scope = 'colgroup';
        headingCell.colSpan = measurements.length;
        headingCell.classList.add('finance-matrix-start');
        if (period === 'total') headingCell.classList.add('finance-matrix-total');
        if (subtotal) headingCell.classList.add('finance-matrix-period-subtotal');
        for (const [index, [measure, title]] of measurements.entries()) {
          const th = heading(measures, title);
          if (!index) th.classList.add('finance-matrix-start');
          if (period === 'total') th.classList.add('finance-matrix-total');
          if (subtotal) th.classList.add('finance-matrix-period-subtotal');
          setSort(th, title, period, measure);
        }
      }
    }

    function valueCell(amount, measure, mark) {
      const value = amount?.[measure];
      if (value == null) return '—';
      if (measure.endsWith('_dir')) {
        const base = amount.prior?.[measure === 'margin_dir' ? 'margin' : 'qty'];
        const explanation = value > 0 ? 'Variación positiva' : value < 0 ? 'Variación negativa'
          : Number(base) ? 'Sin variación' : 'Sin base comparable';
        const direction = value > 0 ? 'up' : value < 0 ? 'down' : 'steady';
        const mark = node('span', value > 0 ? '↑' : value < 0 ? '↓' : '—', 'finance-variation is-' + direction);
        mark.title = explanation + ' frente al año anterior';
        mark.setAttribute('role', 'img');
        mark.setAttribute('aria-label', mark.title);
        return mark;
      }
      const numeric = Number(value);
      const label = measure === 'margin' ? rate.format(numeric)
        : measure === 'average_cost' ? '$ ' + unitCost.format(numeric)
        : ['sales', 'sales_ly', 'cost', 'unit_price'].includes(measure) ? '$ ' + money.format(numeric) : quantity.format(numeric);
      const content = node('span', null, 'finance-matrix-value');
      content.title = measure === 'margin' ? label : precise.format(numeric);
      if (measure === 'margin' && mark) {
        const band = numeric <= 0 ? 'nonpositive' : numeric <= .25 ? 'low' : numeric <= .30 ? 'medium' : numeric <= .40 ? 'good' : 'high';
        const dot = node('span', null, 'finance-margin-dot is-' + band);
        dot.setAttribute('aria-hidden', 'true');
        content.append(dot);
      }
      content.append(node('span', label));
      return content;
    }

    function appendRow(target, label, group) {
      const amounts = hasTotalColumn ? [...group.cells, group.total] : group.cells;
      const values = amounts.flatMap((amount, i) => measurements.map(([measure, title]) => {
        const value = valueCell(amount, measure, target === table.body && i < group.cells.length);
        if (!linked || !group.path || !amount || amount[measure] == null) return value;
        const period = state.matrix.columns[i] ?? 'total';
        return selectCross(value, group.path, period, title);
      }));
      const paired = pairedRows && (group.path?.length > 1 || isCityGeo && group.subtotal);
      const firstLabel = paired ? display(group.path[0]) : label;
      const row = item(target, firstLabel, values, target === table.body ? 'finance-matrix-row' : 'finance-matrix-grandtotal');
      if (group.subtotal) row.classList.add('finance-matrix-group-subtotal');
      if (pairedRows) {
        const businessLabel = node('th', null, 'finance-matrix-business-label');
        businessLabel.scope = 'row';
        if (paired) businessLabel.append(label);
        row.insertBefore(businessLabel, row.cells[1]);
      }
      for (let start = pairedRows ? 2 : 1; start < row.cells.length; start += measurements.length) {
        row.cells[start].classList.add('finance-matrix-start');
      }
      state.matrix.columns.forEach((period, index) => {
        if (!state.matrix.subtotal_columns?.includes(period)) return;
        const first = (pairedRows ? 2 : 1) + index * measurements.length;
        for (const cell of [...row.cells].slice(first, first + measurements.length)) cell.classList.add('finance-matrix-period-subtotal');
      });
      if (hasTotalColumn) for (const cell of [...row.cells].slice(-measurements.length)) cell.classList.add('finance-matrix-total');
      return row;
    }

    function selectCross(content, path, period, measure) {
      const control = button('', 'finance-city-cross');
      const pick = [period, ...path];
      const name = path.map(display).join(' · ');
      control.dataset.action = 'cross:' + stringify(pick) + ':' + measure;
      control.setAttribute('aria-label', 'Seleccionar ' + name + (measure ? ' · ' + titleOf(period) + ' · ' + measure : ''));
      control.setAttribute('aria-pressed', String(linked.selected(kind, pick)));
      control.append(content);
      control.onclick = event => linked.toggle(kind, pick, event.ctrlKey || event.metaKey, control.dataset.action);
      return control;
    }

    function message(content, depth = 0) {
      const cell = table.body.insertRow().insertCell();
      cell.colSpan = (pairedRows ? 2 : 1) + measurements.length * (state.matrix.columns.length + Number(hasTotalColumn));
      cell.style.paddingInlineStart = (14 + depth * 14) + 'px';
      cell.append(content);
    }

    function drawGroup(group, path) {
      for (const row of group.rows) {
        const id = stringify(row.path);
        const branch = branches.get(id);
        const name = row.subtotal ? 'Subtotal' : display(row.path.at(-1));
        const label = node('span', null, 'finance-quantity-tree-label');
        label.style.setProperty('--finance-depth', Math.max(0, row.path.length - (pairedRows ? 2 : 1)));
        if (row.can_expand) {
          const toggle = button(branch ? '−' : '+', 'finance-quantity-expand');
          toggle.dataset.action = 'branch:' + id;
          toggle.setAttribute('aria-label', 'Desglosar ' + (pairedName(row.path) || name));
          toggle.setAttribute('aria-expanded', String(Boolean(branch)));
          toggle.onclick = () => branch ? collapse(row.path) : loadBranch(row.path);
          label.append(toggle);
        }
        const nameNode = node('span', name);
        label.append(linked ? selectCross(nameNode, row.path, 'total', '') : nameNode);
        appendRow(table.body, label, row);
        if (branch?.loading) message('Cargando detalle…', row.path.length);
        else if (branch?.error) {
          const retry = button('Reintentar detalle', 'text-btn');
          retry.onclick = () => loadBranch(row.path);
          message(retry, row.path.length);
        } else if (branch) drawGroup(branch, row.path);
      }
      if (group.has_more) {
        const more = button('Ver más filas', 'text-btn');
        more.dataset.action = 'more:' + stringify(path);
        more.onclick = () => loadBranch(path, group.rows.length);
        message(more, path.length);
      }
    }

    function pairedName(path) {
      return pairedRows && path.length > 1 ? path.map(display).join(' · ') : '';
    }

    function focus(control) {
      if (!control || root.hidden) return;
      for (const node of root.querySelectorAll('[data-action]')) {
        if (node.dataset.action === control) { node.focus({preventScroll: true}); return; }
      }
    }

    function drawRows(control) {
      const top = table.scroll.scrollTop;
      const left = table.scroll.scrollLeft;
      table.body.replaceChildren();
      table.foot.replaceChildren();
      if (state.matrix.rows.length) {
        drawGroup(state.matrix, []);
        appendRow(table.foot, 'Total', state.matrix);
      } else message('Sin movimientos para los filtros aplicados.');
      table.scroll.scrollTop = top;
      table.scroll.scrollLeft = left;
      focus(control);
    }

    function collapse(path) {
      for (const key of branches.keys()) {
        const candidate = JSON.parse(key);
        if (candidate.length >= path.length && path.every((value, index) => value === candidate[index])) {
          requests.get(key)?.abort();
          requests.delete(key);
          branches.delete(key);
        }
      }
      drawRows('branch:' + stringify(path));
    }

    async function loadBranch(path, offset = 0) {
      const id = stringify(path);
      if (requests.has(id)) return;
      const controller = new AbortController();
      requests.set(id, controller);
      const attached = state;
      const old = path.length ? branches.get(id) : state.matrix;
      const action = (offset ? 'more:' : 'branch:') + id;
      if (!offset && path.length) { branches.set(id, {loading: true}); drawRows(action); }
      status.textContent = '';
      try {
        const args = {offset: String(offset)};
        if (path.length) args.path = id;
        const result = await fetchMatrix(address(query, state.matrix.page, args), controller.signal);
        if (controller.signal.aborted || state !== attached) return;
        const group = result.matrix;
        if (offset) group.rows = [...old.rows, ...group.rows];
        if (path.length) branches.set(id, group);
        else state.matrix = group;
        drawRows(!offset || group.has_more ? action : path.length ? 'branch:' + id : undefined);
      } catch (failure) {
        if (!controller.signal.aborted) {
          if (!offset && path.length) { branches.set(id, {error: true}); drawRows(action); }
          else status.textContent = 'No se pudieron cargar más filas. Vuelve a intentarlo.';
        }
      } finally {
        if (requests.get(id) === controller) requests.delete(id);
      }
    }

    async function load(params, page, restore) {
      pending?.abort();
      for (const request of requests.values()) request.abort();
      requests.clear();
      branches.clear();
      const controller = new AbortController();
      pending = controller;
      status.textContent = 'Cargando matriz…';
      meta.textContent = '';
      card.hidden = true;
      try {
        const result = await fetchMatrix(address(params, page, options || isCityUnit ? {} : {catalog: '1'}), controller.signal);
        if (controller.signal.aborted) return;
        if (!options && !isCityUnit) {
          options = result.options;
          calendar = result.calendar;
          defaultCenters = result.default_centers;
          defaultBusiness = result.default_business;
          paymentCalendar = result.payment_calendar;
          createFilters();
        }
        query = params;
        state = result;
        const matrix = state.matrix;
        const dates = state.first ? iso(state.first) + ' al ' + iso(state.last) : 'Sin movimientos';
        const retained = isInventory || isCommission || linked ? ' · Corte Power BI 14/11/2026' : ' · Noviembre al 14/11/2026';
        meta.textContent = dates + ' · Importes en COP' + (state.includes_retained ? retained : '');
        previous.disabled = matrix.page === 0;
        next.disabled = matrix.page + 1 >= matrix.pages;
        pageText.textContent = (matrix.page + 1) + ' de ' + matrix.pages;
        pager.hidden = matrix.pages === 1;
        status.textContent = '';
        card.hidden = false;
        drawHead();
        drawRows(restore);
      } catch (failure) {
        if (!controller.signal.aborted) {
          status.replaceChildren(node('span', 'No se pudo cargar la matriz. '));
          const retry = button('Reintentar', 'text-btn');
          retry.onclick = () => load(params, page, restore);
          status.append(retry);
        }
      } finally {
        if (pending === controller) pending = null;
      }
    }

    form.onsubmit = event => {
      event.preventDefault();
      const selected = new FormData(form);
      const params = new URLSearchParams();
      for (const [key] of fields) {
        const picks = selected.getAll(key);
        const hasDefault = isInventory && key === 'center' || isCommission && key === 'business';
        if (hasDefault && (!picks.length || picks.length === options[key].length)) params.set(key, 'all');
        else if (picks.length < options[key].length) for (const pick of picks) params.append(key, pick);
      }
      const dates = picker.tokens();
      for (const day of dates.length ? dates : ['all']) params.append('date', day);
      if (paymentPicker) {
        const days = paymentPicker.tokens();
        for (const day of days.length ? days : ['all']) params.append('payment_date', day);
      }
      if (itemPicker && !itemPicker.authorDefaults()) {
        const paths = itemPicker.tokens();
        if (isVar && (!paths.length || itemPicker.allSelected())) params.append('item', 'all');
        else if (!itemPicker.allSelected()) for (const path of paths) params.append('item', stringify(path));
      }
      if (clientPicker) for (const pick of clientPicker.tokens()) params.append('client_geo', stringify(pick));
      closeMenus();
      sort = originalSort();
      if (linked) linked.apply(params);
      else load(params, 0);
    };
    form.addEventListener('keydown', event => {
      const menu = event.target.closest('.finance-filter-menu[open]');
      if (event.key === 'Escape' && menu) { menu.open = false; menu.querySelector('summary').focus(); }
    });
    document.addEventListener('pointerdown', event => {
      if (!root.hidden && !event.target.closest('.finance-filter-menu')) closeMenus();
    });
    axis.onchange = () => { sort = originalSort(); load(query, 0); };
    if (pairedRows) rowLevel.onchange = () => { sort = originalSort(); load(query, 0); };
    previous.onclick = () => load(query, state.matrix.page - 1);
    next.onclick = () => load(query, state.matrix.page + 1);

    return {root, show(visible) {
      root.hidden = !visible;
      if (visible && !state && !pending) load(query, 0);
    }, refresh(params, reset) {
      if (reset) {
        axis.value = defaultAxis;
        if (pairedRows) rowLevel.value = '2';
        sort = originalSort();
      }
      load(params, 0);
    }, repaint(action) {
      if (state) drawRows(action);
    }};
  }

  function createCity(source) {
    const {node, button} = window.pacificSalesClientStatus.components;
    const root = node('section', null, 'sales-finance-city');
    const bar = node('div', null, 'general-context finance-city-selection');
    const context = node('span');
    context.setAttribute('aria-live', 'polite');
    const clear = button('Quitar selección', 'btn ghost');
    bar.append(context, clear);
    bar.hidden = true;
    let params = new URLSearchParams({date: '2026'});
    let origin, active = [];
    function redrawBar() {
      bar.hidden = !active.length;
      context.textContent = active.map(([period, ...path]) => display(path.at(-1))
        + (period === 'total' ? '' : ' · ' + titleOf(period))).join(', ');
    }
    const linked = {bar, filters(view) {
      return view === origin ? [] : active;
    }, selected(view, choice) {
      return view === origin && active.some(item => stringify(item) === stringify(choice));
    }, apply(next, reset = false) {
      params = next;
      origin = undefined;
      active = [];
      redrawBar();
      for (const panel of panels.values()) panel.refresh(params, reset);
    }, toggle(view, pick, extend, focus) {
      const previous = origin;
      const on = linked.selected(view, pick);
      if (extend && origin === view) {
        if (on) active = active.filter(item => stringify(item) !== stringify(pick));
        else if (active.length < 64) active = [...active, pick];
      } else active = on && active.length === 1 ? [] : [pick];
      origin = active.length ? view : undefined;
      redrawBar();
      for (const [key, panel] of panels) {
        if (key === view && (!previous || previous === view)) panel.repaint(focus);
        else panel.refresh(params);
      }
    }};
    const panels = new Map(['city', 'city-unit'].map(kind => [kind, create(source, kind, linked)]));
    for (const panel of panels.values()) root.append(panel.root);
    clear.onclick = () => {
      const prior = origin;
      origin = undefined;
      active = [];
      redrawBar();
      for (const [view, panel] of panels) {
        if (view === prior) panel.repaint();
        else panel.refresh(params);
      }
    };
    return {root, show(visible) { for (const panel of panels.values()) panel.show(visible); }};
  }

  return {create, createCity};
})();
