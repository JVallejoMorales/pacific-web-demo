'use strict';

window.pacificSalesMonthToMonth = (() => {
  const fixed = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const precise = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const percentages = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const dates = new Intl.DateTimeFormat('es-CO', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC'});
  const months = new Intl.DateTimeFormat('es-CO', {month: 'long', timeZone: 'UTC'});
  const counts = new Intl.NumberFormat('es-CO');
  const number = value => value == null ? '—' : fixed.format(value);
  const percent = value => value == null ? '—' : percentages.format(value);
  const label = value => value === '' ? '(En blanco)' : value;
  const pathKey = path => JSON.stringify(path);
  const filterFields = [['seller', 'Vendedor'], ['city', 'Ciudad'], ['center', 'Centro de operación'],
    ['unit', 'Unidad de negocio'], ['warehouse', 'Almacén']];
  const financeFields = [['seller', 'Vendedor'], ['city', 'Ciudad'], ['customer', 'Cliente'],
    ['center', 'Centro de operación'], ['business', 'Unidad de negocio'], ['warehouse', 'Almacén']];
  const rootKey = '[]';
  const comparisons = {
    'budget-vendor-month': {title: 'Presupuesto Comercial x Vend', row: 'Unidad / segmento / vendedor / familia'},
    'budget-family-month': {title: 'Presupuesto Comercial x Familia', row: 'Unidad / segmento / familia / vendedor'}
  };

  function columnName(column) {
    if (column.key === 'total') return 'Total general';
    if (column.month) return months.format(new Date(Date.UTC(Number(column.year), column.month - 1, 1)));
    if (column.quarter) return (column.subtotal ? 'Subtotal · ' : '') + 'T' + column.quarter;
    return column.subtotal ? 'Subtotal ' + column.year : column.year;
  }

  function marginIcon(value) {
    const numeric = Number(value);
    if (numeric <= 0) return ['negativo', 'Margen de 0 % o menos'];
    if (numeric <= .25) return ['bajo', 'Margen hasta 25 %'];
    if (numeric <= .30) return ['medio', 'Margen mayor a 25 % y hasta 30 %'];
    if (numeric <= .40) return ['alto', 'Margen mayor a 30 % y hasta 40 %'];
    return ['superior', 'Margen mayor a 40 %'];
  }

  function create(source, variant = false) {
    const {node, button, group, choices, accounts, panel, tableSetup, heading, item} =
      window.pacificSalesClientStatus.components;
    const finance = variant === 'finance';
    const comparison = comparisons[variant];
    const budget = variant === 'budget' || Boolean(comparison);
    const byClient = finance || variant === true;
    const hasChart = !finance && !budget;
    const viewName = comparison?.title ?? (finance || budget ? 'Resumen de Ventas General Mes a Mes'
      : byClient ? 'Ventas Mes a Mes 2' : 'Ventas Mes a Mes');
    const endpoint = comparison ? variant : finance ? 'finance-client-month' : budget ? 'budget-month'
      : byClient ? 'client-month' : 'month-to-month';
    const measureKeys = comparison ? ['previous', 'value', 'margin', 'share'] : budget ? ['value', 'cost', 'margin', 'share']
      : byClient ? ['value', 'share'] : ['value', 'margin', 'ly', 'margin_ly'];
    const span = measureKeys.length;
    const rowHeader = comparison?.row ?? (byClient ? 'Cliente / mes / familia / artículo'
      : 'Unidad / vendedor / cliente / familia / artículo');
    const id = endpoint;
    const root = node('section', null, 'sales-month-to-month' + (byClient ? ' sales-client-month' : ''));
    if (finance) root.dataset.financeClientMonth = '';
    if (budget) root.dataset.budgetMonth = '';
    if (comparison) root.dataset.budgetComparison = variant;
    root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters');
    form.hidden = true;
    form.setAttribute('aria-label', 'Filtros de ' + viewName);
    const context = node('p', null, 'general-context');
    const status = node('p', null, 'month-to-month-status');
    status.setAttribute('role', 'status');
    const cross = hasChart ? node('div', null, 'client-state-focus') : null;
    const panels = node('div', null, 'month-to-month-panels');
    panels.hidden = true;
    const matrixTitle = comparison ? 'Comparativa mensual' : budget ? 'Ejecutado, costo, margen y participación'
      : byClient ? 'Ejecutado y participación por cliente' : 'Comparativo por período';
    const matrixCard = panel(matrixTitle, id + '-matrix');
    const matrix = tableSetup(byClient ? 'Matriz mensual por cliente' : 'Matriz mensual de ventas y margen');
    const thead = matrix.head.parentElement;
    const selectLevel = comparison ? null : node('select');
    if (selectLevel) {
      const levels = node('label', 'Columnas', 'month-column-level');
      for (const [value, text] of [['year', 'Año'], ['quarter', 'Trimestre'], ['month', 'Mes']]) {
        const option = node('option', text);
        option.value = value;
        selectLevel.append(option);
      }
      levels.append(selectLevel);
      matrixCard.append(levels);
    }
    matrixCard.append(matrix.scroll);
    const chartBody = hasChart ? node('div', null, 'month-type-chart') : null;
    panels.append(matrixCard);
    root.append(form, context, status);
    if (hasChart) {
      const chartCard = panel('Ejecutado por tipo de cliente', id + '-chart');
      chartCard.append(chartBody);
      panels.append(chartCard);
      root.append(cross);
    }
    root.append(panels);

    const defaults = {year: '2026', start: '1', end: budget ? '12' : '1', indicator: budget ? 'Cantidad' : 'Ventas'};
    const initial = () => new URLSearchParams(finance ? {date: '2026', indicator: 'Ventas'} : defaults);
    let params = initial(), level = 'year', focus = null;
    let data, directory, calendar, refreshCalendar, request, activeKey;
    const expanded = new Map();
    const pathLabel = (name, index) => byClient && index === 1
      ? months.format(new Date(Date.UTC(2000, Number(name) - 1, 1))) : label(name);

    function periodControls() {
      const range = group('Períodos');
      for (const [key, name] of [['start', 'Mes desde'], ['end', 'Mes hasta']]) {
        const wrapper = node('label', name, 'rotation-month');
        const input = node('input');
        input.type = 'number';
        input.name = key;
        input.min = '1';
        input.max = '12';
        input.defaultValue = defaults[key];
        input.required = true;
        wrapper.append(input);
        range.append(wrapper);
      }
      return range;
    }

    function financeCalendar() {
      calendar = window.pacificFinanceQuantity.calendarPicker(node, group, data.calendar);
      const label = 'Año, mes y día';
      const wrap = node('div', null, 'finance-filter');
      const menu = node('details', null, 'finance-filter-menu');
      const summary = node('summary');
      const popup = node('div', null, 'finance-filter-popup');
      calendar.field.querySelector('legend').classList.add('finance-visually-hidden');
      const done = button('Listo', 'btn ghost');
      done.onclick = () => { menu.open = false; summary.focus(); };
      popup.append(calendar.field, done);
      menu.append(summary, popup);
      wrap.append(node('span', label), menu);
      refreshCalendar = () => {
        summary.textContent = calendar.summary();
        summary.setAttribute('aria-label', label + ': ' + summary.textContent);
      };
      popup.addEventListener('change', refreshCalendar);
      refreshCalendar();
      return wrap;
    }

    function showControls() {
      const fields = node('div', null, 'month-to-month-filters');
      const indicator = group('Indicador');
      const modes = node('div', null, 'client-state-options');
      for (const name of ['Ventas', 'Cantidad']) {
        const option = node('label');
        const radio = node('input');
        radio.type = 'radio';
        radio.name = 'indicator';
        radio.value = name;
        radio.defaultChecked = name === defaults.indicator;
        option.append(radio, document.createTextNode(name));
        modes.append(option);
      }
      indicator.append(modes);
      if (finance) fields.append(financeCalendar(), indicator);
      else {
        const years = choices('year', 'Año', data.options.year);
        years.querySelector('[value="2026"]').defaultChecked = true;
        if (!budget) directory = accounts(data.directory, 'Tipo y cliente');
        fields.append(years, periodControls(), indicator);
      }
      for (const [key, name] of finance ? financeFields : filterFields) {
        fields.append(choices(key, name, data.options[key]));
        if (budget && key === 'city') fields.append(choices('customer', 'Cliente', data.options.customer, true));
        else if (hasChart && key === 'city') fields.append(directory.field);
      }
      const actions = node('div', null, 'sales-inline-filter-actions');
      const apply = button('Aplicar filtros', 'btn primary');
      apply.type = 'submit';
      const clear = button('Limpiar filtros', 'btn ghost');
      clear.onclick = () => {
        form.reset();
        form.querySelectorAll('input[type=search]').forEach(search => search.oninput());
        if (finance) {
          calendar.reset();
          refreshCalendar();
        } else directory?.reset();
        load(initial(), 'year', null);
      };
      actions.append(apply, clear);
      form.append(fields, actions);
      form.hidden = false;
    }

    function focusButton(text, pick, key, css = 'text-btn') {
      const control = button(text, css);
      control.dataset.monthKey = key;
      const selected = pathKey(focus) === pathKey(pick);
      control.setAttribute('aria-pressed', String(selected));
      control.onclick = () => load(params, level, selected ? null : pick);
      return control;
    }

    function drawHead() {
      thead.replaceChildren();
      const headingRows = [];
      const columnHead = thead.insertRow();
      if (level !== 'year') headingRows.push(thead.insertRow());
      if (level === 'month') headingRows.push(thead.insertRow());
      const measures = thead.insertRow();
      const first = heading(columnHead, rowHeader);
      first.rowSpan = headingRows.length + 2;
      first.setAttribute('aria-sort', 'ascending');
      // Merge contiguous year and quarter groups, retaining their subtotals.
      for (const descriptor of [[columnHead, 'year'], ...headingRows.map((row, i) => [row, i === 0 ? 'quarter' : 'month'])]) {
        const [row, axis] = descriptor;
        let lastGroup, cell;
        for (const entry of data.columns) {
          let name = columnName(entry);
          if (axis === 'year' && level !== 'year' && entry.year) name = entry.year;
          if (axis === 'quarter' && entry.quarter && level === 'month') name = 'T' + entry.quarter;
          if (axis === 'month' && !entry.month) name = columnName(entry);
          const key = (axis === 'year' ? '' : entry.year) + '|' + name;
          if (cell && key === lastGroup && (axis !== 'month' || !entry.month)) {
            cell.colSpan += span;
            continue;
          }
          lastGroup = key;
          cell = heading(row, name);
          cell.scope = 'colgroup';
          cell.colSpan = span;
          cell.className = entry.key === 'total' ? 'month-grand' : '';
        }
      }
      const value = finance || budget || data.indicator === 'Ventas' ? 'Ejecutado' : 'Cantidad';
      const ly = data.indicator === 'Ventas' ? 'Ventas LY' : 'Cantidad LY';
      const captions = comparison ? ['Mes anterior', 'Mes actual', 'Margen', 'Participación']
        : budget ? [value, 'Costo', 'Margen', 'Participación'] : byClient ? [value, 'Participación'] : [value, 'Margen', ly, 'Margen LY'];
      for (const entry of data.columns) {
        for (const [index, name] of captions.entries()) {
          const cell = heading(measures, name);
          if (name === 'Costo' && budget) cell.title = 'Costo neto en COP';
          if (name === 'Participación') cell.title = 'Ventas netas de la celda sobre el total filtrado en COP';
          if (index === 0) cell.classList.add('month-group-start');
          if (entry.subtotal) cell.classList.add('month-subtotal');
        }
      }
    }

    function cellContent(cells, path) {
      return cells.flatMap((values, index) => {
        const column = data.columns[index];
        return measureKeys.map((key, position) => {
          const asPercent = key === 'share' || key.startsWith('margin');
          const value = values[key];
          const text = asPercent ? percent(value) : number(value);
          const content = hasChart && path && value !== null && position === 0
            ? focusButton(text, ['matrix', path, column.key], 'cell:' + pathKey(path) + column.key)
            : node('span', text);
          if (value !== null && !asPercent) content.title = precise.format(value);
          if (path && key === 'margin' && value !== null && !column.subtotal) {
            const [group, description] = marginIcon(value);
            const icon = node('span', null, 'month-margin-icon');
            icon.dataset.margin = group;
            icon.setAttribute('role', 'img');
            icon.setAttribute('aria-label', description);
            content.prepend(icon);
          }
          return content;
        });
      });
    }

    function fillRow(destination, title, cells, path, css) {
      const row = item(destination, title, cellContent(cells, path), css);
      data.columns.forEach((column, index) => {
        row.cells[1 + index * span].classList.add('month-group-start');
        if (column.subtotal) for (let i = 1; i <= span; i++) row.cells[index * span + i].classList.add('month-subtotal');
      });
      return row;
    }

    function paintTree(path, group) {
      for (const row of group.rows) {
        const key = pathKey(row.path);
        const branch = expanded.get(key);
        const displayName = pathLabel(row.name, row.path.length - 1);
        const title = node('span', null, 'month-row-label');
        if (row.children) {
          const toggle = button(branch ? '−' : '+', 'text-btn month-expand');
          toggle.dataset.monthKey = 'open:' + key;
          toggle.setAttribute('aria-label', 'Desglosar ' + displayName);
          toggle.setAttribute('aria-expanded', String(Boolean(branch)));
          toggle.onclick = () => {
            if (branch) {
              for (const key of expanded.keys()) {
                const values = JSON.parse(key);
                if (values.length >= row.path.length && row.path.every((value, i) => value === values[i])) expanded.delete(key);
              }
              drawRows();
            } else {
              loadBranch(row.path, 0);
            }
          };
          title.append(toggle);
        }
        title.append(!hasChart ? node('span', displayName) :
          focusButton(displayName, ['matrix', row.path, 'total'], 'row:' + key));
        const rowNode = fillRow(matrix.body, title, row.cells, row.path, 'month-matrix-row');
        rowNode.style.setProperty('--month-depth', row.path.length - 1);
        if (branch) {
          if (branch.loading) treeMessage('Consultando detalle…', row.path.length);
          else if (branch.error) treeMessage(branch.error, row.path.length);
          else paintTree(row.path, branch);
        }
      }
      if (group.next !== null) {
        const more = button('Ver más', 'text-btn');
        more.dataset.monthKey = 'more:' + pathKey(path);
        more.onclick = () => loadBranch(path, group.next);
        treeMessage(more, path.length);
      }
    }

    function treeMessage(content, depth) {
      const cell = matrix.body.insertRow().insertCell();
      cell.colSpan = 1 + data.columns.length * span;
      cell.style.paddingInlineStart = 12 + 13 * depth + 'px';
      cell.append(content);
    }

    function drawRows() {
      const top = matrix.scroll.scrollTop, left = matrix.scroll.scrollLeft;
      const control = document.activeElement?.dataset.monthKey;
      matrix.body.replaceChildren();
      matrix.foot.replaceChildren();
      paintTree([], expanded.get(rootKey) ?? data.matrix);
      if (!data.matrix.rows.length) treeMessage(byClient || budget ? 'Sin movimientos para esta selección.' :
        'Sin movimientos comparables para esta selección.', 0);
      fillRow(matrix.foot, 'Total', data.matrix.total, null, 'general-total');
      matrix.scroll.scrollTo(left, top);
      if (control) [...matrix.body.querySelectorAll('[data-month-key]')]
        .find(item => item.dataset.monthKey === control)?.focus({preventScroll: true});
    }

    function drawChart() {
      chartBody.replaceChildren();
      const rows = data.chart.rows.map(row => ({...row, name: label(row.name), type: row.name}));
      if (!rows.length) {
        chartBody.append(node('p', 'Sin ejecutado por tipo para esta selección.', 'muted'));
        return;
      }
      const currentMetric = data.indicator === 'Ventas' ? 'Ejecutado · COP' : 'Cantidad';
      chartBody.append(window.pacificSalesSummaryVisuals.familyDonut(rows, data.chart.total, currentMetric, number, percent,
        {focus: focus?.[0], selected: rows.findIndex(row => focus?.[0] === 'chart' && focus[1] === row.type),
          pick(index) {
            const type = rows[index].type;
            load(params, level, focus?.[0] === 'chart' && focus[1] === type ? null : ['chart', type, null]);
          }}));
    }

    function query(selection, columns, pick) {
      const values = new URLSearchParams(selection);
      values.set('level', columns);
      if (pick) values.set('focus', pathKey(pick));
      return values;
    }

    async function fetchData(values, signal) {
      const response = await fetch('/api/v1/sales/' + endpoint + '?' + values, {signal});
      const body = await response.json();
      if (!response.ok || body.instance_id !== source.comparatives_instance_id)
        throw new Error(body.error?.message ?? 'Recarga para verificar el histórico.');
      return body;
    }

    async function loadBranch(path, offset) {
      const key = pathKey(path);
      const previous = expanded.get(key) ?? (key === rootKey ? data.matrix : null);
      if (previous?.loading) return;
      const marker = {loading: true};
      if (offset === 0) {
        expanded.set(key, marker);
        drawRows();
      }
      const version = activeKey;
      const values = query(params, level, focus);
      values.set('path', key);
      values.set('offset', String(offset));
      try {
        const {matrix} = await fetchData(values);
        if (version !== activeKey || (offset === 0 ? expanded.get(key) !== marker :
          (expanded.get(key) ?? (key === rootKey ? data.matrix : null)) !== previous)) return;
        const rows = [...(offset ? previous.rows : []), ...matrix.rows];
        expanded.set(key, {...matrix, rows});
        drawRows();
      } catch (issue) {
        if (version !== activeKey || (offset === 0 && expanded.get(key) !== marker)) return;
        if (offset === 0) expanded.set(key, {error: issue.message});
        else status.textContent = issue.message;
        drawRows();
      }
    }

    if (selectLevel) selectLevel.onchange = () => load(params, selectLevel.value, focus?.[0] === 'chart' ? focus : null);
    form.onsubmit = event => {
      event.preventDefault();
      const next = new URLSearchParams(new FormData(form));
      if (finance) {
        const dates = calendar.tokens();
        for (const value of dates.length ? dates : ['all']) next.append('date', value);
        form.querySelectorAll('details[open]').forEach(menu => { menu.open = false; });
      } else if (hasChart) {
        next.delete('party-group');
        next.delete('party-name');
        for (const pick of directory.values()) next.append('party', pick);
      }
      load(next, level, null);
    };

    async function load(selection, columns, pick) {
      request?.abort();
      request = new AbortController();
      const signal = request.signal;
      status.textContent = 'Consultando ' + viewName + '…';
      try {
        const result = await fetchData(query(selection, columns, pick), signal);
        if (signal.aborted) return;
        const branchKey = selection.toString() + '|' + columns + '|' + pathKey(pick?.[0] === 'chart' ? pick[1] : null);
        if (branchKey !== activeKey) expanded.clear();
        activeKey = branchKey;
        data = result;
        params = selection;
        level = columns;
        focus = pick;
        if (form.hidden) showControls();
        if (selectLevel) selectLevel.value = level;
        const from = data.first ? dates.format(new Date(data.first)) : '';
        const until = data.last ? dates.format(new Date(data.last)) : '';
        context.textContent = (from ? 'Movimientos del ' + from + ' al ' + until + ' · ' +
          counts.format(data.count) + ' líneas' : 'Sin movimientos en el período seleccionado') +
          (data.includes_cutoff ? ' · Corte de Power BI al 14/11/2026' : '');
        cross?.replaceChildren();
        if (focus) {
          const clear = button('Quitar selección', 'text-btn');
          clear.onclick = () => load(params, level, null);
          const selection = focus[0] === 'chart' ? label(focus[1]) : focus[1].map(pathLabel).join(' · ');
          cross.append(node('strong', selection), clear);
        }
        drawHead();
        drawRows();
        if (hasChart) drawChart();
        panels.hidden = false;
        status.textContent = '';
      } catch (issue) {
        if (!signal.aborted) {
          status.textContent = issue.message;
          if (selectLevel) selectLevel.value = level;
        }
      }
    }

    return {root, show(active) {
      root.hidden = !active;
      if (active && !data) load(params, level, focus);
    }};
  }

  return {create};
})();
