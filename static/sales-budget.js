'use strict';

window.pacificSalesBudget = (() => {
  const currency = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 0});
  const exactMoney = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 6});
  const percentages = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const dates = new Intl.DateTimeFormat('es-CO', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC'});
  const months = new Intl.DateTimeFormat('es-CO', {month: 'long', timeZone: 'UTC'});
  const grossMoney = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const commonFields = {channel: 'Unidad de negocio', seller: 'Vendedor', center: 'Centro de operación', warehouse: 'Almacén'};
  const label = name => name || '(En blanco)';
  const batchSize = 24;

  function formCalendar(node, group, periods, defaults, showQuarters = true) {
    const selected = new Set(defaults);
    const controls = [];
    const choices = group(showQuarters ? 'Año, trimestre y mes' : 'Año y mes');
    const list = node('div', null, 'client-state-options budget-calendar');

    function check(text, values, visibleText = text) {
      const wrapper = node('label', visibleText);
      const input = node('input');
      input.type = 'checkbox';
      input.setAttribute('aria-label', text);
      wrapper.prepend(input);
      input.onchange = () => {
        for (const value of values) {
          if (input.checked) selected.add(value);
          else selected.delete(value);
        }
        sync();
      };
      controls.push({input, values});
      return wrapper;
    }

    function branch(title, values) {
      const details = node('details');
      const heading = node('summary');
      heading.setAttribute('aria-label', 'Desplegar ' + title);
      heading.append(check(title, values));
      details.append(heading);
      return details;
    }

    function sync() {
      for (const {input, values} of controls) {
        const count = values.filter(value => selected.has(value)).length;
        input.checked = count === values.length;
        input.indeterminate = count > 0 && !input.checked;
      }
    }

    const years = new Map();
    for (const period of periods) {
      if (period === 'blank') continue;
      const year = period.slice(0, 4);
      const quarter = Math.ceil(Number(period.slice(-2)) / 3);
      if (!years.has(year)) years.set(year, new Map());
      const quarters = years.get(year);
      if (!quarters.has(quarter)) quarters.set(quarter, []);
      quarters.get(quarter).push(period);
    }
    for (const [year, quarters] of [...years].reverse()) {
      const yearBranch = branch(year, [...quarters.values()].flat());
      const yearMonths = node('div', null, 'budget-calendar-children');
      for (const [quarter, values] of quarters) {
        let monthList = yearMonths;
        if (showQuarters) {
          const quarterBranch = branch('Trimestre ' + quarter + ' de ' + year, values);
          monthList = node('div', null, 'budget-calendar-children');
          quarterBranch.append(monthList);
          yearMonths.append(quarterBranch);
        }
        for (const period of values) {
          const name = months.format(new Date(period + '-01'));
          monthList.append(check(name + ' de ' + year, [period], name));
        }
      }
      yearBranch.append(yearMonths);
      list.append(yearBranch);
    }
    if (periods.includes('blank')) list.append(check('(En blanco)', ['blank']));
    choices.append(list);
    sync();
    return {field: choices, values: () => [...selected], reset() {
      selected.clear();
      for (const period of defaults) selected.add(period);
      sync();
    }};
  }

  function periodLabel(column) {
    if (column.key === 'total') return 'Total';
    if (column.key.startsWith('blank')) return column.subtotal ? 'Total (En blanco)' : '(En blanco)';
    if (column.month != null) return months.format(new Date(column.key + '-01')) + ' de ' + column.year;
    if (column.quarter != null) return 'T' + column.quarter + ' de ' + column.year;
    return column.year;
  }

  function levelColor(code, value) {
    if (code === 'fulfillment') {
      if (value >= 1) return 'budget-good';
      if (value >= 0.85 && value < 0.99) return 'budget-warn';
      if (value >= 0 && value < 0.84) return 'budget-low';
    }
    if (code === 'margin' && value > 0) {
      if (value <= 0.25) return 'budget-low';
      if (value <= 0.30) return 'budget-warn';
      if (value <= 0.40) return 'budget-good';
      return 'budget-high';
    }
    return '';
  }

  function create(source, variant = 'sales') {
    const {node, button, group, choices, accounts, panel, tableSetup, heading, item} =
      window.pacificSalesClientStatus.components;
    const margin = variant === 'margin';
    const family = variant === 'family';
    const execution = variant === 'execution';
    const fields = execution ? {family: 'Familia'} : family ? {document: 'Cliente del documento', ...commonFields}
      : {customer_group: 'Cliente presupuesto', ...commonFields};
    const codes = execution ? ['budget', 'sales', 'growth', 'budget_margin', 'margin']
      : ['budget', margin ? 'gross_margin' : 'sales', 'fulfillment', 'margin'];
    const labels = execution ? ['Presupuesto', 'Ejecutado', '% Crecimiento', 'Margen presupuestado', 'Margen ejecutado']
      : margin ? ['Presupuesto de margen', 'Margen bruto', '% PPTO', '% Margen']
      : ['Presupuesto', 'Ejecutado', '% PPTO', '% Margen'];
    const endpoint = execution ? 'management-budget-execution' : 'budget-' + variant;
    const root = node('section', null, 'sales-budget');
    root.hidden = true;
    if (execution) root.dataset.managementBudgetExecution = '';
    const form = node('form', null, 'panel sales-inline-filters');
    form.hidden = true;
    const name = {sales: 'Ventas', margin: 'Margen', family: 'Familia'}[variant];
    form.setAttribute('aria-label', execution ? 'Filtros de Ejecución presupuestal x Familia' : 'Filtros de Presupuesto Comercial ' + name);
    const meta = node('p', null, 'general-context');
    const notice = node('p', null, 'budget-notice');
    notice.setAttribute('role', 'status');
    const cardTitle = {sales: 'Presupuesto y ejecución por canal', margin: 'Presupuesto y margen por canal',
      family: 'Presupuesto y ejecución por familia'}[variant];
    const card = panel(execution ? 'Ejecución por familia y artículo' : cardTitle, endpoint + '-matrix-title');
    card.hidden = true;
    const matrixLabel = {sales: '', margin: ' de margen', family: ' por familia'}[variant];
    const grid = tableSetup(execution ? 'Matriz de ejecución presupuestal por familia' : 'Matriz del presupuesto comercial' + matrixLabel);
    const thead = grid.head.parentElement;
    const level = node('select');
    if (execution) level.setAttribute('aria-label', 'Período en columnas');
    for (const [value, text] of [['year','Año'],['quarter','Trimestre'],['month','Mes']]) {
      if (execution && value === 'quarter') continue;
      const option = node('option', execution && value === 'month' ? 'Año y mes' : text);
      option.value = value;
      level.append(option);
    }
    const levelControl = node('label', 'Período en columnas', 'budget-column-selector');
    levelControl.append(level);
    const more = button('Ver más filas', 'btn ghost');
    card.append(levelControl, grid.scroll, more);
    root.append(form, meta, notice);
    const figures = execution ? node('dl', null, 'sales-kpis') : null;
    const focusSummary = execution ? node('div', null, 'client-state-focus') : null;
    if (execution) {
      figures.hidden = focusSummary.hidden = true;
      root.append(figures, focusSummary);
    }
    root.append(card);
    const optionFields = new Map();
    const opened = new Set();
    let report, calendar, party, request;
    let applied = new URLSearchParams();
    let shown = batchSize;

    function updateParty(data, params) {
      const picksByType = new Map();
      for (const raw of params.getAll('party')) {
        const [unit, client] = JSON.parse(raw);
        if (!picksByType.has(unit)) picksByType.set(unit, new Set());
        picksByType.get(unit).add(client);
      }
      const next = accounts(data.directory, 'Unidad de negocio y cliente',
        {picksByType, expanded: new Set(data.expanded_units), preserveClientPicks: true});
      party?.field.replaceWith(next.field);
      party = next;
    }

    function prepareForm(data) {
      const filters = node('div', null, 'budget-filters');
      calendar = formCalendar(node, group, data.periods, data.defaults, !execution);
      filters.append(calendar.field);
      if (execution) updateParty(data, new URLSearchParams());
      else party = accounts(data.directory, 'Tipo y cliente');
      if (execution) filters.append(party.field);
      for (const [field, title] of Object.entries(fields)) {
        const placeholder = group(title);
        optionFields.set(field, placeholder);
        filters.append(placeholder);
      }
      if (execution) {
        const indicator = group('Indicador');
        const options = node('div', null, 'client-state-options');
        for (const text of ['Ventas', 'Cantidad']) {
          const choice = node('label', text);
          const radio = node('input');
          radio.type = 'radio';
          radio.name = 'indicator';
          radio.value = text;
          radio.defaultChecked = text === 'Ventas';
          choice.prepend(radio);
          options.append(choice);
        }
        indicator.append(options);
        filters.append(indicator);
      } else filters.append(party.field);
      const actions = node('div', null, 'sales-inline-filter-actions');
      const apply = button('Aplicar filtros', 'btn primary');
      apply.type = 'submit';
      const reset = button('Limpiar filtros', 'btn ghost');
      reset.onclick = () => {
        form.reset();
        calendar.reset();
        party.reset();
        load(new URLSearchParams(), true, true);
      };
      actions.append(apply, reset);
      form.append(filters, actions);
      form.hidden = false;
    }

    function updateChoices(data, params) {
      for (const [field, title] of Object.entries(fields)) {
        const selected = new Set(params.getAll(field));
        const possible = new Set(data.available[field]);
        const values = data.choices[field].filter(value => selected.has(value) || possible.has(value));
        const fieldset = choices(field, title, values);
        for (const option of fieldset.querySelectorAll('input[type="checkbox"]')) {
          option.checked = selected.has(option.value);
        }
        if (execution && field === 'family') {
          const options = fieldset.querySelector('.client-state-options');
          const families = [...options.querySelectorAll('input[type="checkbox"]')];
          const all = node('input');
          all.type = 'checkbox';
          all.name = 'family_scope';
          all.value = 'all';
          all.checked = params.get('family_scope') === 'all';
          const option = node('label', 'Todas las familias');
          option.prepend(all);
          const state = node('p', 'Familias con nombre', 'budget-filter-context');
          state.setAttribute('aria-live', 'polite');
          const sync = () => { state.hidden = all.checked || families.some(input => input.checked); };
          all.onchange = () => {
            if (all.checked) families.forEach(input => { input.checked = false; });
            sync();
          };
          families.forEach(input => {
            input.onchange = () => {
              if (input.checked) all.checked = false;
              sync();
            };
          });
          sync();
          options.prepend(option);
          options.before(state);
        }
        optionFields.get(field).replaceWith(fieldset);
        optionFields.set(field, fieldset);
      }
    }

    function amountText(amount, code) {
      if (amount == null) return '—';
      const ratio = ['fulfillment', 'margin', 'budget_margin', 'growth'].includes(code);
      if (amount === 'inf') return '∞';
      if (amount === '-inf') return '−∞';
      if (amount === 'nan') return '—';
      const formatter = ratio ? percentages : code === 'gross_margin' || (execution && report.indicator === 'Cantidad')
        ? grossMoney : currency;
      return formatter.format(amount);
    }

    function selectCell(path, period) {
      const next = new URLSearchParams(applied);
      const selected = JSON.stringify([path, period]);
      if (next.get('focus') === selected) next.delete('focus');
      else next.set('focus', selected);
      load(next, false, false);
    }

    function displayCells(values, colored, path) {
      return values.flatMap((cell, index) => codes.map((code, measureIndex) => {
        const amount = cell[code];
        if (amount == null) return '—';
        const percentage = ['fulfillment', 'margin', 'budget_margin', 'growth'].includes(code);
        const text = amountText(amount, code);
        const period = report.columns[index];
        const selectable = execution && path;
        const span = selectable ? button(text, 'text-btn') : node('span', text);
        if (selectable) {
          const rowLabel = path.length ? 'de ' + label(path.at(-1)) : 'total';
          const description = labels[measureIndex] + ' ' + rowLabel + ' · ' + periodLabel(period);
          span.setAttribute('aria-label', description + ' · ' + text);
          span.setAttribute('aria-pressed', String(applied.get('focus') === JSON.stringify([path, period.key])));
          span.dataset.budgetCell = JSON.stringify([path, period.key, code]);
          span.onclick = () => selectCell(path, period.key);
        }
        if (!percentage) {
          span.title = exactMoney.format(amount) + (execution && report.indicator === 'Cantidad' ? '' : ' COP');
        } else if (colored && !period.subtotal) {
          const value = Number(amount);
          const color = levelColor(code === 'budget_margin' ? 'margin' : code, value);
          if (Number.isFinite(value) && color) span.classList.add(color);
          if (execution && code === 'growth' && (value < 0 || amount === '-inf')) {
            span.classList.add('budget-low', 'budget-growth-negative');
          }
        }
        return span;
      }));
    }

    function makeHeader() {
      thead.replaceChildren();
      const bands = thead.insertRow();
      const hierarchy = execution && report.level === 'month';
      const monthBands = hierarchy ? thead.insertRow() : bands;
      const periods = thead.insertRow();
      const title = heading(bands, execution ? 'Unidad / familia / artículo' : family ? 'Canal / familia' : 'Canal / vendedor / cliente');
      title.rowSpan = hierarchy ? 3 : 2;
      if (hierarchy) {
        const years = new Map();
        for (const column of report.columns) {
          const key = column.year ?? column.key;
          if (!years.has(key)) years.set(key, []);
          years.get(key).push(column);
        }
        for (const columns of years.values()) {
          const first = columns[0];
          const group = heading(bands, first.year ?? periodLabel(first));
          group.colSpan = codes.length * columns.length;
          group.scope = 'colgroup';
          if (first.year == null) {
            group.rowSpan = 2;
            if (first.subtotal) group.classList.add('budget-subtotal');
          }
        }
      }
      for (const column of report.columns) {
        if (!hierarchy || column.year) {
          const text = hierarchy && column.subtotal ? 'Total ' + column.year : periodLabel(column);
          const cell = heading(monthBands, text);
          cell.colSpan = codes.length;
          cell.scope = 'colgroup';
          if (column.subtotal) cell.classList.add('budget-subtotal');
        }
        labels.forEach(text => heading(periods, text));
      }
    }

    function rowContent(row, path) {
      const text = label(row.name);
      if (!row.children.length) return text;
      const key = JSON.stringify(path);
      const expanded = opened.has(key);
      const control = button((expanded ? '− ' : '+ ') + text, 'text-btn budget-expand');
      control.setAttribute('aria-label', (expanded ? 'Contraer ' : 'Desplegar ') + text);
      control.setAttribute('aria-expanded', String(expanded));
      control.dataset.budgetBranch = key;
      control.onclick = () => {
        if (expanded) opened.delete(key);
        else opened.add(key);
        draw();
      };
      return control;
    }

    function flatten(rows, path = []) {
      return rows.flatMap(row => {
        const next = [...path, row.name];
        const branch = [[row, next]];
        if (opened.has(JSON.stringify(next))) branch.push(...flatten(row.children, next));
        return branch;
      });
    }

    function draw() {
      const focus = document.activeElement?.dataset.budgetBranch;
      const cellFocus = document.activeElement?.dataset.budgetCell;
      const scrollTop = grid.scroll.scrollTop;
      const scrollLeft = grid.scroll.scrollLeft;
      grid.body.replaceChildren();
      grid.foot.replaceChildren();
      const rows = flatten(report.rows);
      for (const [row, path] of rows.slice(0, shown)) {
        const line = item(grid.body, rowContent(row, path), displayCells(row.cells, true, path), 'budget-row');
        line.style.setProperty('--budget-depth', String(path.length - 1));
      }
      if (!rows.length) {
        const message = grid.body.insertRow().insertCell();
        message.colSpan = 1 + codes.length * report.columns.length;
        message.textContent = 'No hay filas para la selección.';
      }
      item(grid.foot, 'Total', displayCells(report.total, false, []), 'budget-total');
      more.hidden = rows.length <= shown;
      grid.scroll.scrollTop = scrollTop;
      grid.scroll.scrollLeft = scrollLeft;
      if (focus) [...grid.body.querySelectorAll('[data-budget-branch]')]
        .find(control => control.dataset.budgetBranch === focus)?.focus({preventScroll: true});
      if (cellFocus) [...grid.scroll.querySelectorAll('[data-budget-cell]')]
        .find(control => control.dataset.budgetCell === cellFocus)?.focus({preventScroll: true});
    }

    async function load(params, resetRows, refreshOptions) {
      request?.abort();
      request = new AbortController();
      const signal = request.signal;
      notice.textContent = 'Consultando el presupuesto…';
      try {
        const response = await fetch('/api/v1/sales/' + endpoint + '?' + params, {signal});
        const data = await response.json();
        if (signal.aborted) return;
        if (!response.ok || data.instance_id !== source.comparatives_instance_id) {
          throw new Error(data.error?.message ?? 'Recarga para verificar el presupuesto.');
        }
        report = data;
        level.value = data.level;
        applied = params;
        if (resetRows) {
          opened.clear();
          if (execution) for (const unit of data.expanded_units) opened.add(JSON.stringify([unit]));
          shown = batchSize;
          grid.scroll.scrollTop = 0;
        }
        const firstOpen = form.hidden;
        if (firstOpen) prepareForm(data);
        if (refreshOptions) {
          if (execution && !firstOpen) updateParty(data, params);
          updateChoices(data, params);
        }
        const salesPeriod = data.first ? 'Ejecutado del ' + dates.format(new Date(data.first)) +
          ' al ' + dates.format(new Date(data.last)) : 'Sin ejecución en los períodos seleccionados';
        meta.textContent = salesPeriod + (execution
          ? (data.indicator === 'Ventas' ? ' · Importes en COP' : ' · Cantidad')
          : ' · Importes en COP · Presupuesto ficticio');
        if (execution) drawFigures();
        makeHeader();
        draw();
        card.hidden = false;
        notice.textContent = '';
      } catch (issue) {
        if (!signal.aborted) notice.textContent = issue.message;
      }
    }

    function drawFigures() {
      figures.replaceChildren();
      for (const [code, title] of [['sales', 'Ejecutado'], ['growth', 'Crecimiento'], ['margin', 'Rentabilidad']]) {
        const entry = node('div', null, code === 'sales' ? 'sales-kpi lead' : 'sales-kpi');
        entry.append(node('dt', title), node('dd', amountText(report.card[code], code), 'sales-value'));
        figures.append(entry);
      }
      figures.hidden = false;
      focusSummary.replaceChildren();
      focusSummary.hidden = !applied.has('focus');
      if (!focusSummary.hidden) {
        const [path, period] = JSON.parse(applied.get('focus'));
        const column = report.columns.find(entry => entry.key === period);
        const scope = path.length ? path.map(label) : ['Total'];
        const description = [...scope, column ? periodLabel(column) : period].join(' · ');
        const clear = button('Quitar selección', 'text-btn');
        clear.onclick = () => selectCell(path, period);
        focusSummary.append(node('strong', description), clear);
      }
    }

    form.onsubmit = event => {
      event.preventDefault();
      const params = new URLSearchParams(new FormData(form));
      params.delete('party-group');
      params.delete('party-name');
      for (const option of party.values()) params.append('party', option);
      const periods = calendar.values();
      for (const period of periods.length ? periods : ['all']) params.append('period', period);
      params.set('level', level.value);
      load(params, true, true);
    };
    level.onchange = () => {
      const params = new URLSearchParams(applied);
      params.set('level', level.value);
      params.delete('focus');
      load(params, false, false);
    };
    more.onclick = () => {
      shown += batchSize;
      draw();
    };
    return {root, show(active) {
      root.hidden = !active;
      if (active && !report) load(new URLSearchParams(), true, true);
    }};
  }

  return {create};
})();
