'use strict';

window.pacificFinanceQuantity = (() => {
  const fields = [['seller', 'Vendedor'], ['unit', 'Unidad de medida'], ['city', 'Ciudad'], ['customer', 'Cliente'],
    ['center', 'Centro de operación'], ['business', 'Unidad de negocio']];
  const axes = [['year', 'Año'], ['quarter', 'Trimestre'], ['month', 'Mes'], ['day', 'Día del mes']];
  const weekNames = {Monday: 'Lunes', Tuesday: 'Martes', Wednesday: 'Miércoles', Thursday: 'Jueves',
    Friday: 'Viernes', Saturday: 'Sábado', Sunday: 'Domingo'};
  const short = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const exact = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 7});
  const percent = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const date = new Intl.DateTimeFormat('es-CO', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});
  const month = new Intl.DateTimeFormat('es-CO', {month: 'long', timeZone: 'UTC'});
  const display = value => value === '' ? '(En blanco)' : value;
  const metric = (value, format = short) => value == null ? '—' : format.format(Number(value));
  const iso = stamp => date.format(new Date(stamp + 'T00:00:00Z'));
  const monthName = index => month.format(new Date(Date.UTC(2000, index - 1, 1)));
  const fresh = () => new URLSearchParams({date: '2026'});
  const code = value => JSON.stringify(value);

  function calendarPicker(node, group, calendar, {title = 'Fechas de Financiero', lastLevel = 'day'} = {}) {
    const field = group(title);
    const tree = node('div', null, 'client-state-options finance-date-tree');
    field.append(tree);
    const years = new Map();
    const selected = new Set();
    const rendered = [];
    const start = Date.parse(calendar[0] + 'T00:00:00Z');
    const end = Date.parse(calendar[1] + 'T00:00:00Z');
    for (let day = start; day <= end; day += 86400000) {
      const key = new Date(day).toISOString().slice(0, 10);
      const yy = key.slice(0, 4), mm = key.slice(0, 7);
      if (!years.has(yy)) years.set(yy, new Map());
      if (!years.get(yy).has(mm)) years.get(yy).set(mm, []);
      years.get(yy).get(mm).push(key);
    }

    const reset = () => {
      selected.clear();
      for (const days of years.get('2026').values()) for (const day of days) selected.add(day);
      sync();
    };

    function sync() {
      for (const {input, dates} of rendered) {
        const count = dates.filter(day => selected.has(day)).length;
        input.checked = count === dates.length;
        input.indeterminate = Boolean(count && !input.checked);
      }
    }

    function check(label, dates, visible) {
      const title = node('label', visible || label);
      const input = node('input');
      input.type = 'checkbox';
      input.setAttribute('aria-label', label);
      input.onchange = () => {
        for (const day of dates) {
          if (input.checked) selected.add(day);
          else selected.delete(day);
        }
        sync();
      };
      rendered.push({input, dates});
      title.prepend(input);
      return title;
    }

    function branch(label, dates, populate) {
      const section = node('details');
      const header = node('summary');
      header.setAttribute('aria-label', 'Desplegar ' + label);
      header.append(check(label, dates));
      const children = node('div', null, 'finance-date-level');
      section.append(header, children);
      section.addEventListener('toggle', () => {
        if (section.open && !children.childElementCount) {
          populate(children);
          sync();
        }
      });
      return section;
    }

    for (const [yy, months] of [...years].reverse()) {
      tree.append(branch(yy, [...months.values()].flat(), target => {
        for (const [mm, days] of months) {
          const label = monthName(Number(mm.slice(-2))) + ' de ' + yy;
          if (lastLevel === 'month') target.append(check(label, days));
          else target.append(branch(label, days, children => {
            for (const day of days) children.append(check(iso(day), [day], String(Number(day.slice(-2)))));
          }));
        }
      }));
    }
    reset();

    function tokens() {
      const include = [];
      for (const [year, months] of years) {
        if ([...months.values()].flat().every(day => selected.has(day))) include.push(year);
        else for (const [mm, days] of months) {
          if (days.every(day => selected.has(day))) include.push(mm);
          else include.push(...days.filter(day => selected.has(day)));
        }
      }
      return include;
    }

    return {field, reset, tokens, summary() {
      const picked = tokens();
      if (!picked.length) return 'Todas las fechas';
      if (picked.length > 1) return picked.length + ' selecciones';
      const [token] = picked;
      if (token.length === 4) return token;
      return token.length === 7 ? monthName(Number(token.slice(-2))) + ' de ' + token.slice(0, 4) : iso(token);
    }};
  }

  function columnName(column) {
    const [type, key] = column;
    if (type === 'quarter') return 'T' + key;
    if (type === 'month') return monthName(key);
    return type === 'day' ? 'Día ' + key : String(key);
  }

  function create(source, {budget = false} = {}) {
    const parts = window.pacificSalesClientStatus.components;
    const {node, button, group, choices, panel, tableSetup, heading, item} = parts;
    const charts = window.pacificSalesSummaryVisuals;
    const reportTitle = budget ? 'Presupuesto Comercial' : 'Financiero';
    const amountLabel = budget ? 'Cantidad neta' : 'Cantidad en kg';
    const defaults = () => budget ? new URLSearchParams({year: '2026', start: '1', end: '12'}) : fresh();
    const root = node('section', null, 'sales-finance-quantity');
    if (budget) root.classList.add('sales-budget-quantity');
    root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters');
    form.setAttribute('aria-label', 'Filtros de Análisis Cantidad de ' + reportTitle);
    form.hidden = true;
    const meta = node('p', null, 'general-context');
    const notice = node('p', null, 'finance-quantity-status');
    notice.setAttribute('role', 'status');
    const active = node('div', null, 'client-state-focus');
    const top = node('div', null, 'finance-quantity-panels');
    const matrixCard = panel('Cantidad por familia y artículo', 'finance-quantity-matrix-title');
    const matrix = tableSetup('Matriz de cantidades de ' + reportTitle);
    const thead = matrix.head.parentElement;
    const layout = node('div', null, 'finance-quantity-matrix-controls');
    const axis = node('select');
    for (const [value, label] of axes) {
      const option = node('option', label);
      option.value = value;
      axis.append(option);
    }
    axis.value = 'month';
    const axisLabel = node('label', 'Período en columnas');
    const weeksLabel = node('label', 'Día de la semana');
    const weeks = node('input');
    weeks.type = 'checkbox';
    axisLabel.append(axis); weeksLabel.prepend(weeks);
    const page = node('span', null, 'finance-quantity-pages');
    const back = button('‹', 'btn ghost'), next = button('›', 'btn ghost');
    back.setAttribute('aria-label', 'Columnas anteriores');
    next.setAttribute('aria-label', 'Columnas siguientes');
    const pageText = node('span');
    page.append(back, pageText, next);
    if (!budget) layout.append(axisLabel);
    layout.append(weeksLabel, page);
    matrixCard.append(layout, matrix.scroll);
    const volumeCard = panel('Volumen por día de la semana', 'finance-quantity-volume-title');
    const volume = node('div', null, 'finance-quantity-volume');
    const drill = button('Ver unidades del día', 'text-btn');
    drill.hidden = true;
    volumeCard.append(volume, drill);
    top.append(matrixCard, volumeCard);
    const timeCard = panel('Cantidad diaria y acumulada', 'finance-quantity-daily-title');
    const average = node('p', null, 'finance-quantity-average-label');
    const daily = node('div', null, 'finance-quantity-chart');
    const detail = node('details', null, 'finance-quantity-detail');
    const detailTitle = node('summary', 'Ver datos del gráfico');
    const dayTable = tableSetup(budget ? 'Datos de cantidades diarias y acumuladas' : 'Datos de kilos diarios y acumulados');
    detail.append(detailTitle, dayTable.scroll);
    timeCard.append(average, daily, detail);
    root.append(form, meta, notice, active, top, timeCard);
    top.hidden = timeCard.hidden = active.hidden = true;
    let state, picker, pending, plotLife, query = defaults(), cross = null, colPage = 0, byUnit = false;
    const expanded = new Map();
    const pendingBranches = new Map();
    const menuRefresh = [];

    function closeMenus() {
      for (const menu of form.querySelectorAll('.finance-filter-menu[open]')) menu.open = false;
    }

    function menu(title, body, summaryText) {
      const field = node('div', null, 'finance-filter');
      const select = node('details', null, 'finance-filter-menu');
      const summary = node('summary');
      const popup = node('div', null, 'finance-filter-popup');
      const accept = button('Listo', 'btn ghost');
      accept.onclick = () => { select.open = false; summary.focus(); };
      body.querySelector('legend').classList.add('finance-visually-hidden');
      popup.append(body, accept);
      select.append(summary, popup);
      field.append(node('span', title), select);
      const update = () => {
        summary.textContent = summaryText();
        summary.setAttribute('aria-label', title + ': ' + summary.textContent);
      };
      select.addEventListener('toggle', () => {
        if (select.open) for (const other of form.querySelectorAll('.finance-filter-menu[open]')) {
          if (other !== select) other.open = false;
        }
        update();
      });
      body.addEventListener('change', update);
      menuRefresh.push(update);
      update();
      return field;
    }

    function createFilters() {
      const cells = node('div', null, 'finance-filter-grid');
      if (budget) {
        const years = choices('year', 'Año', state.years);
        for (const input of years.querySelectorAll('input')) input.checked = input.defaultChecked = input.value === '2026';
        cells.append(menu('Año', years, () => {
          const selected = [...years.querySelectorAll('input:checked')].map(input => input.value);
          return selected.length ? selected.join(', ') : 'Todos';
        }));
        const period = group('Períodos');
        period.classList.add('budget-quantity-period');
        period.querySelector('legend').classList.add('finance-visually-hidden');
        for (const [key, label, value] of [['start', 'Mes desde', 1], ['end', 'Mes hasta', 12]]) {
          const field = node('label', label, 'rotation-month');
          const input = node('input');
          Object.assign(input, {name: key, type: 'number', min: 1, max: 12, defaultValue: value, required: true});
          field.append(input);
          period.append(field);
        }
        const start = period.querySelector('[name=start]');
        const end = period.querySelector('[name=end]');
        start.oninput = end.oninput = () => {
          end.setCustomValidity(end.valueAsNumber < start.valueAsNumber ? 'El mes final debe ser igual o posterior al inicial.' : '');
        };
        cells.append(period);
      } else {
        picker = calendarPicker(node, group, state.calendar);
        cells.append(menu('Año, mes y día', picker.field, picker.summary));
      }
      for (const [name, label] of fields) {
        const choice = choices(name, label, state.options[name]);
        if (name === 'unit') for (const input of choice.querySelectorAll('input')) input.defaultChecked = true;
        if (name === 'customer') {
          const search = node('input');
          search.type = 'search';
          search.placeholder = 'Buscar cliente';
          search.setAttribute('aria-label', search.placeholder);
          const labels = [...choice.querySelectorAll('label')];
          search.oninput = () => {
            const term = search.value.trim().toLocaleLowerCase('es-CO');
            for (const label of labels) label.hidden = !label.textContent.toLocaleLowerCase('es-CO').includes(term);
          };
          choice.insertBefore(search, choice.querySelector('.client-state-options'));
        }
        cells.append(menu(label, choice, () => {
          const selected = [...choice.querySelectorAll('input:checked')].map(input => display(input.value));
          if (!selected.length || selected.length === state.options[name].length) return name === 'unit' ? 'KG y UND' : 'Todos';
          return selected.length === 1 ? selected[0] : selected.length + ' seleccionados';
        }));
      }
      const actions = node('div', null, 'sales-inline-filter-actions');
      const apply = button('Aplicar filtros', 'btn primary');
      apply.type = 'submit';
      const clear = button('Limpiar filtros', 'btn ghost');
      clear.onclick = () => {
        form.reset();
        picker?.reset();
        form.querySelector('[name=end]')?.setCustomValidity('');
        for (const search of form.querySelectorAll('input[type=search]')) search.oninput();
        for (const update of menuRefresh) update();
        closeMenus();
        axis.value = 'month'; weeks.checked = false;
        load(defaults(), null, 0);
      };
      actions.append(apply, clear);
      form.append(cells, actions);
      form.hidden = false;
    }

    function endpoint(params, focus, columnPage) {
      const address = new URLSearchParams(params);
      if (!budget) address.set('axis', axis.value);
      address.set('weeks', weeks.checked ? '1' : '0');
      address.set('columns', String(columnPage));
      if (focus) address.set('focus', code(focus));
      return address;
    }

    async function access(params, signal) {
      const view = budget ? 'budget-quantity' : 'finance-quantity';
      const response = await fetch('/api/v1/sales/' + view + '?' + params, {signal});
      if (!response.ok) throw new Error('Consulta de cantidades');
      const result = await response.json();
      if (result.instance_id !== source.comparatives_instance_id) throw new Error('Origen de cantidades');
      return result;
    }

    function pick(focus, action) {
      load(query, code(cross) === code(focus) ? null : focus, colPage, action);
    }

    function pathButton(label, path) {
      const control = button(display(label), 'text-btn finance-quantity-label');
      control.dataset.action = 'label:' + code(path);
      control.onclick = () => pick(['matrix', path, null], control.dataset.action);
      return control;
    }

    function dataCell(amount, format, path, column) {
      if (amount == null) return '—';
      if (!path) {
        const exactNumber = node('span', metric(amount));
        exactNumber.title = metric(amount, exact);
        return exactNumber;
      }
      const control = button(metric(amount), 'text-btn finance-quantity-cell');
      const focus = ['matrix', path, column];
      control.title = metric(amount, exact);
      control.dataset.action = 'cell:' + code([path, column, format]);
      control.setAttribute('aria-label', (format === 'qty' ? 'Qty ' : 'Cant(kg) ') + metric(amount));
      control.setAttribute('aria-pressed', String(code(cross) === code(focus)));
      control.onclick = () => pick(focus, control.dataset.action);
      return control;
    }

    function matrixValues(row, selectable) {
      const cols = state.matrix.columns;
      const path = selectable ? row.path : null;
      const values = row.cells.flatMap((cell, index) => [
        dataCell(cell?.qty, 'qty', path, cols[index]), dataCell(cell?.kg, 'kg', path, cols[index])]);
      values.push(dataCell(row.total?.qty, 'qty', path, null), dataCell(row.total?.kg, 'kg', path, null));
      return values;
    }

    function drawHeaders() {
      thead.replaceChildren();
      const head = thead.insertRow(), measureHead = thead.insertRow();
      const first = heading(head, 'Familia / artículo / cliente / unidad');
      first.rowSpan = 2;
      for (const col of state.matrix.columns) {
        const label = columnName(col) + ' · ' + col[2] + (col[3] ? ' · ' + weekNames[col[3]] : '');
        const cell = heading(head, label);
        cell.colSpan = 2;
        cell.scope = 'colgroup';
        heading(measureHead, 'Qty');
        heading(measureHead, 'Cant(kg)');
      }
      const total = heading(head, 'Total');
      total.colSpan = 2; total.scope = 'colgroup';
      heading(measureHead, 'Qty'); heading(measureHead, 'Cant(kg)');
    }

    function moreRows(path, rows) {
      const more = button(path.length ? 'Más detalle' : 'Ver más familias', 'btn ghost');
      more.onclick = () => children(path, rows.length);
      const row = matrix.body.insertRow();
      const td = row.insertCell();
      td.colSpan = state.matrix.columns.length * 2 + 3;
      td.append(more);
    }

    function drawMatrix() {
      drawHeaders();
      matrix.body.replaceChildren();
      function list(section) {
        for (const row of section.rows) {
          const title = node('div', null, 'finance-quantity-tree-label');
          const identity = code(row.path);
          const branch = expanded.get(identity);
          if (row.can_expand) {
            const label = display(row.path.at(-1));
            const toggle = button(branch ? '−' : '+', 'finance-quantity-expand');
            toggle.dataset.action = 'expand:' + identity;
            toggle.setAttribute('aria-expanded', String(Boolean(branch)));
            toggle.setAttribute('aria-label', (branch ? 'Contraer ' : 'Desplegar ') + label);
            toggle.onclick = () => {
              if (branch) {
                expanded.delete(identity);
                drawMatrix();
                restore(toggle.dataset.action);
              } else children(row.path, 0);
            };
            title.append(toggle);
          }
          title.append(pathButton(row.path.at(-1), row.path));
          const tr = item(matrix.body, title, matrixValues(row, true), 'finance-quantity-row');
          tr.style.setProperty('--finance-depth', row.path.length - 1);
          if (branch) list(branch);
        }
        if (section.has_more) moreRows(section.parent || [], section.rows);
      }
      list(state.matrix);
      matrix.foot.replaceChildren();
      item(matrix.foot, 'Total', matrixValues(state.matrix, false), 'finance-quantity-total');
      page.hidden = state.matrix.pages <= 1;
      back.disabled = colPage <= 0;
      next.disabled = colPage >= state.matrix.pages - 1;
      pageText.textContent = (colPage + 1) + ' de ' + state.matrix.pages;
    }

    async function children(path, offset) {
      const id = code(path);
      if (pendingBranches.has(id)) return;
      const parentState = state;
      const request = new AbortController();
      pendingBranches.set(id, request);
      const params = endpoint(query, cross, colPage);
      params.set('path', id);
      params.set('page', String(offset));
      try {
        const result = await access(params, request.signal);
        if (request.signal.aborted || state !== parentState) return;
        const previous = path.length ? expanded.get(id)?.rows : state.matrix.rows;
        const branch = result.matrix;
        branch.parent = path;
        if (offset) branch.rows = [...previous, ...branch.rows];
        if (path.length) expanded.set(id, branch);
        else state.matrix = branch;
        drawMatrix();
        restore('expand:' + id);
      } catch (failure) {
        if (!request.signal.aborted) notice.textContent = 'No se pudo cargar el detalle de la matriz.';
      } finally {
        if (pendingBranches.get(id) === request) pendingBranches.delete(id);
      }
    }

    function drawVolume() {
      const selectedWeek = cross?.[0] === 'weekday' ? cross[1] : null;
      const units = selectedWeek && byUnit ? state.volume.units_by_weekday[selectedWeek] : null;
      const entries = units ?? state.volume.weekdays;
      const rows = entries.map(row => ({...row, name: units ? row.code : weekNames[row.code]}));
      drill.hidden = !selectedWeek || !entries.length;
      drill.textContent = units ? 'Volver a días de la semana' : 'Ver unidades del día';
      if (!rows.length) { volume.replaceChildren(node('p', 'Sin cantidades para los filtros aplicados.')); return; }
      const chosen = units ? cross[2] : selectedWeek;
      const amount = units ? entries.reduce((sum, row) => sum + Number(row.quantity), 0) : state.volume.value;
      const highlightDay = budget && cross?.[0] === 'day';
      const unitLabel = units ? weekNames[selectedWeek] + (budget ? '' : ' · kg') :
        budget ? 'Suma de cantidades' : 'Total · kg';
      volume.replaceChildren(charts.volume(rows, amount, amount => metric(amount, exact),
        ratio => ratio == null ? '—' : percent.format(Number(ratio)), {
          label: amountLabel, centerLabel: unitLabel,
          interaction: {focus: chosen ? 'chart' : highlightDay ? 'matrix' : null, selected: rows.findIndex(row => row.code === chosen),
            pick(i) { pick(units ? ['weekday', selectedWeek, rows[i].code] : ['weekday', rows[i].code, null],
              'donut:' + rows[i].name); }}
        }));
      volume.querySelectorAll('.general-seller-key').forEach((control, i) => { control.dataset.action = 'donut:' + rows[i].name; });
    }

    function drawDaily() {
      plotLife?.abort();
      plotLife = new AbortController();
      const rows = state.daily.map(row => ({...row, name: String(row.day)}));
      const references = budget ? [
        ['Mínimo', state.references.minimum, 'var(--muted)'],
        ['Promedio', state.references.average, 'var(--teal)'],
        ['Máximo', state.references.maximum, 'var(--navy)']
      ].filter(([, amount]) => amount != null) : [];
      average.textContent = budget
        ? references.map(([name, amount]) => name + ' ' + metric(amount)).join(' · ')
        : state.average == null ? '' : 'Promedio diario · ' + metric(state.average) + ' kg';
      if (rows.length) {
        const plot = charts.quantityByDay(rows, value => metric(value, exact), plotLife.signal, {
          amountLabel: budget ? 'Cantidad' : 'kg', categoryWidth: 47,
          reference: budget ? null : state.average, references,
          activeDay: cross?.[0] === 'day' ? cross[1] : null,
          highlight: cross?.[0] === 'weekday', onActivate(i) { pick(['day', rows[i].day], 'day:' + rows[i].day); }});
        daily.replaceChildren(plot);
        const markControls = () => plot.querySelectorAll('.general-chart-group').forEach((mark, index) => {
          mark.dataset.action = 'day:' + rows[index].day;
        });
        markControls();
        const observer = new MutationObserver(markControls);
        observer.observe(plot.querySelector('.general-chart-viewport'), {childList: true});
        plotLife.signal.addEventListener('abort', () => observer.disconnect(), {once: true});
      } else daily.replaceChildren(node('p', 'Sin cantidades para los filtros aplicados.'));
      detail.hidden = rows.length === 0;
      dayTable.head.replaceChildren();
      for (const label of ['Día', 'Fecha de corte del acumulado', amountLabel, budget ? 'Acumulado' : 'Acumulado en kg']) {
        heading(dayTable.head, label);
      }
      dayTable.body.replaceChildren();
      for (const row of rows) item(dayTable.body, String(row.day), [iso(row.latest), metric(row.quantity, exact), metric(row.month_to_date, exact)]);
    }

    function render() {
      const span = state.first ? iso(state.first) + ' al ' + iso(state.last) : 'Sin movimientos para los filtros aplicados';
      const sourceNote = budget ? ' · Incluye el corte de Power BI de noviembre' : ' · Noviembre al 14/11/2026';
      meta.textContent = span + (state.includes_retained ? sourceNote : '');
      top.hidden = timeCard.hidden = false;
      active.replaceChildren();
      active.hidden = !cross;
      if (cross) {
        const [kind, value, extra] = cross;
        const label = kind === 'weekday' ? weekNames[value] + (extra ? ' · ' + extra : '') :
          kind === 'day' ? 'Día ' + value : value.map(display).join(' · ') + (extra ? ' · ' + columnName(extra) + ' · ' + extra[2] : '');
        const clear = button('Quitar selección', 'text-btn');
        clear.onclick = () => load(query, null, colPage);
        active.append(node('span', label), clear);
      }
      drawMatrix();
      drawVolume();
      drawDaily();
    }

    function restore(action) {
      if (!action) return;
      for (const element of root.querySelectorAll('[data-action]')) {
        if (element.dataset.action === action) { element.focus({preventScroll: true}); return; }
      }
    }

    async function load(params, focus, columnPage, restoreAction) {
      pending?.abort();
      for (const request of pendingBranches.values()) request.abort();
      pendingBranches.clear();
      const request = new AbortController();
      pending = request;
      notice.textContent = 'Cargando cantidades de ' + reportTitle + '…';
      root.setAttribute('aria-busy', 'true');
      try {
        const result = await access(endpoint(params, focus, columnPage), request.signal);
        if (request.signal.aborted) return;
        if (columnPage >= result.matrix.pages) {
          load(params, focus, result.matrix.pages - 1, restoreAction);
          return;
        }
        const preserveBranch = focus?.[0] === 'matrix' && code(cross) !== code(focus) && params === query && colPage === columnPage;
        if (!preserveBranch) expanded.clear();
        if (focus?.[0] !== 'weekday' || focus[1] !== cross?.[1]) byUnit = false;
        state = result;
        query = params;
        cross = focus;
        colPage = columnPage;
        if (form.hidden) createFilters();
        render();
        restore(restoreAction);
        notice.textContent = '';
      } catch (failure) {
        if (request.signal.aborted) return;
        active.hidden = top.hidden = timeCard.hidden = true;
        notice.textContent = 'No se pudieron cargar las cantidades. Vuelve a aplicar los filtros.';
      } finally {
        if (pending === request) { pending = null; root.removeAttribute('aria-busy'); }
      }
    }

    form.onsubmit = event => {
      event.preventDefault();
      const params = new URLSearchParams(new FormData(form));
      if (budget) {
        if (!params.has('year')) params.append('year', 'all');
      } else {
        const dates = picker.tokens();
        for (const stamp of dates.length ? dates : ['all']) params.append('date', stamp);
      }
      closeMenus();
      load(params, null, 0);
    };
    form.addEventListener('keydown', event => {
      const open = event.target.closest('.finance-filter-menu[open]');
      if (event.key === 'Escape' && open) { open.open = false; open.querySelector('summary').focus(); }
    });
    document.addEventListener('pointerdown', event => {
      if (!root.hidden && !event.target.closest('.finance-filter-menu')) closeMenus();
    });
    axis.onchange = weeks.onchange = () => load(query, cross, 0);
    back.onclick = () => load(query, cross, colPage - 1);
    next.onclick = () => load(query, cross, colPage + 1);
    drill.onclick = () => { byUnit = !byUnit; drawVolume(); };

    return {root, show(visible) {
      root.hidden = !visible;
      if (visible && !state && !pending) load(query, cross, 0);
    }};
  }

  return {create, calendarPicker};
})();
