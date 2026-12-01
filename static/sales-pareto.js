'use strict';

window.pacificSalesPareto = (() => {
  const money = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 0});
  const precision = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const percent = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const date = new Intl.DateTimeFormat('es-CO', {year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC'});
  const month = new Intl.DateTimeFormat('es-CO', {month: 'long', timeZone: 'UTC'});
  const pageSize = 20;
  const range = Array.from({length: 12}, (_, i) => i + 1);
  const display = value => value === '' ? '(En blanco)' : value;
  const amount = value => value == null ? '—' : money.format(value);
  const ratio = value => value == null || value === 'NaN' ? '—' : percent.format(Number(value));
  const finite = value => value !== null && Number.isFinite(Number(value));

  function element(tag, text, classes) {
    const node = document.createElement(tag);
    if (classes) node.className = classes;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(text, classes) {
    const control = element('button', text, classes);
    control.type = 'button';
    return control;
  }

  function choice(label, key, values, selected, all = false) {
    const wrapper = element('label', label, 'sales-control sales-inline-filter');
    const select = element('select');
    select.name = key;
    if (all) select.add(new Option('Todos', '*'));
    values.forEach(([value, name]) => select.add(new Option(name, value)));
    select.value = selected ?? '*';
    wrapper.append(select);
    return wrapper;
  }

  function checks(label, key, values, selected, search = false) {
    const field = element('fieldset', null, 'pareto-checkbox-field');
    field.append(element('legend', label));
    const options = element('div', null, search ? 'pareto-options' : 'pareto-options pareto-options-inline');
    for (const value of values) {
      const option = element('label');
      const input = element('input');
      input.type = 'checkbox';
      input.name = key;
      input.value = value;
      input.checked = selected.includes(value);
      option.append(input, document.createTextNode(display(value)));
      options.append(option);
    }
    if (search) {
      const input = element('input');
      input.type = 'search';
      input.placeholder = 'Buscar ' + label.toLocaleLowerCase('es-CO');
      input.setAttribute('aria-label', input.placeholder);
      input.oninput = () => {
        const term = input.value.trim().toLocaleLowerCase('es-CO');
        for (const option of options.children) option.hidden = !option.textContent.toLocaleLowerCase('es-CO').includes(term);
      };
      field.append(input);
    }
    field.append(options);
    return field;
  }

  function panel(title, id) {
    const card = element('section', null, 'panel quantity-card general-chart-card');
    const heading = element('h3', title);
    heading.id = id;
    card.setAttribute('aria-labelledby', id);
    card.append(heading);
    return card;
  }

  function create(source, budget = false) {
    const defaults = () => ({year: budget ? '2026' : '2025', start: '1', end: '12', state: ['Activo']});
    const root = element('section', null, 'sales-pareto-view');
    root.dataset.pareto = budget ? 'presupuesto' : 'ventas';
    root.hidden = true;
    const form = element('form', null, 'panel sales-inline-filters pareto-filters');
    form.setAttribute('aria-label', 'Filtros de Pareto Clientes');
    const context = element('p', null, 'general-context');
    const status = element('p', null, 'pareto-status');
    status.setAttribute('role', 'status');
    const suffix = budget ? '-presupuesto' : '';
    const detail = panel('Detalle por cliente', 'pareto-table-heading' + suffix);
    const plot = panel('Ventas y participación acumulada', 'pareto-plot-heading' + suffix);
    const dates = element('dl', null, 'sales-kpis general-kpis pareto-date-cards');
    dates.hidden = true;
    const cross = element('div', null, 'pareto-cross-selection');
    cross.hidden = true;
    const crossName = element('strong');
    const clear = button('Quitar selección del visual', 'text-btn');
    cross.append(crossName, clear);
    const tableRegion = element('div', null, 'general-scroll annual-table-scroll pareto-table');
    tableRegion.tabIndex = 0;
    tableRegion.setAttribute('aria-label', 'Matriz Pareto Clientes');
    tableRegion.setAttribute('role', 'region');
    const table = element('table', null, 'sales-table general-matrix-table');
    const header = table.createTHead().insertRow();
    const columns = ['Cliente', 'Ventas · COP', 'Participación', 'Acumulado · COP', '% acumulado', 'ABC'];
    if (!budget) columns.push('Unidad de negocio');
    for (const name of columns) {
      const th = element('th', name);
      th.scope = 'col';
      header.append(th);
    }
    tableRegion.append(table);
    const pagination = element('div', null, 'pareto-pagination');
    const previous = button('Anterior', 'btn ghost');
    const next = button('Siguiente', 'btn ghost');
    const progress = element('span');
    progress.setAttribute('aria-live', 'polite');
    pagination.append(previous, progress, next);
    detail.append(tableRegion, pagination);
    const chart = element('div');
    plot.append(chart);
    const panels = element('div', null, 'pareto-panels');
    panels.hidden = true;
    panels.append(detail, plot);
    root.append(form, context, status);
    if (budget) root.append(dates, cross);
    root.append(panels);

    let applied = defaults();
    let results;
    let graphDomain;
    let page = 0;
    let selected;
    let origin;
    let request;
    let resize;

    function putRow(body, info, total = false) {
      const row = body.insertRow();
      row.className = total ? 'general-total' : 'pareto-customer-row';
      const name = element('th');
      name.scope = 'row';
      if (total) {
        name.textContent = 'Total';
      } else {
        const pick = button(display(info.name), 'text-btn');
        pick.dataset.customer = info.name;
        pick.onclick = () => {
          select(info.name, 'matrix');
          if (!budget) drawChart(true);
        };
        name.append(pick);
      }
      row.append(name);
      const measures = [amount(info.sales), ratio(info.share), amount(info.accumulated), ratio(info.cumulative), info.abc];
      if (!budget) measures.push(display(info.unit) ?? '—');
      measures.forEach((value, index) => {
          const cell = row.insertCell();
          if (index < 4) cell.className = 'numeric';
          if (index === 0 && info.sales != null) cell.title = precision.format(info.sales) + ' COP';
          if (index === 2 && info.accumulated != null) cell.title = precision.format(info.accumulated) + ' COP';
          cell.textContent = value;
        });
    }

    function highlightRows() {
      for (const pick of table.querySelectorAll('button[data-customer]')) {
        const active = selected === pick.dataset.customer;
        pick.setAttribute('aria-pressed', String(active));
        pick.closest('tr').classList.toggle('is-current', active);
      }
    }

    function drawDates() {
      if (!budget) return;
      const focused = selected === undefined ? results : results.rows.find(row => row.name === selected);
      const content = [['Desde', focused?.from], ['Hasta', focused?.until]].map(([label, value]) => {
        const card = element('div', null, 'sales-kpi');
        card.append(element('dt', label), element('dd', value ? date.format(new Date(value)) : '—', 'sales-value'));
        return card;
      });
      dates.replaceChildren(...content);
      dates.hidden = false;
      cross.hidden = selected === undefined;
      crossName.textContent = selected === undefined ? '' : display(selected);
    }

    function select(name, from) {
      const wasChart = origin === 'chart';
      selected = selected === name && (!budget || origin === from) ? undefined : name;
      origin = selected === undefined ? undefined : from;
      if (!budget) { highlightRows(); return; }
      if (wasChart || origin === 'chart') drawRows(true);
      else highlightRows();
      drawDates();
      drawChart(true);
    }

    clear.onclick = () => {
      select(selected, origin);
      const heading = detail.querySelector('h3');
      heading.tabIndex = -1;
      heading.focus({preventScroll: true});
    };

    function drawChart(keepScroll = false) {
      const oldScroll = keepScroll ? chart.querySelector('.general-chart-viewport')?.scrollLeft : 0;
      const focusedKey = budget && chart.contains(document.activeElement) ? document.activeElement.dataset.chartKey : undefined;
      resize?.abort();
      resize = new AbortController();
      const highlight = budget && origin === 'matrix';
      const values = graphDomain.slice(page * pageSize, (page + 1) * pageSize)
        .filter(row => row.sales !== null || row.cumulative !== null)
        .map(row => highlight ? {...row, highlight_sales: row.original === selected ? row.sales : null} : row);
      if (!values.length) {
        chart.replaceChildren(element('p', results.customers_with_sales ? 'Sin valores para graficar en esta página.' :
          'Sin ventas para estos filtros.', 'muted'));
        return;
      }
      const initial = Math.max(values.findIndex(row => row.original === selected), 0);
      chart.replaceChildren(window.pacificSalesSummaryVisuals.clientPareto(values, {amount, ratio, scaleRows: graphDomain,
        resizeSignal: resize.signal, initial, onActivate: index => select(values[index].original, 'chart'),
        highlight, isActive: budget ? key => key === selected : undefined}));
      const scroll = chart.querySelector('.general-chart-viewport');
      scroll.scrollLeft = oldScroll || 0;
      if (focusedKey !== undefined) {
        [...scroll.querySelectorAll('.general-chart-group')].find(item => item.dataset.chartKey === focusedKey)
          ?.focus({preventScroll: true});
      }
      if (keepScroll && selected !== undefined) {
        const item = scroll.querySelectorAll('.general-chart-group')[initial];
        const delta = item.getBoundingClientRect().left - scroll.getBoundingClientRect().left;
        if (delta < 0 || delta + item.getBoundingClientRect().width > scroll.clientWidth) scroll.scrollLeft += delta;
      }
    }

    function drawRows(keepScroll = false) {
      const oldScroll = tableRegion.scrollTop;
      const offset = page * pageSize;
      const rows = results.rows.slice(offset, offset + pageSize);
      const focused = budget && origin === 'chart' ? results.rows.find(row => row.name === selected) : null;
      const body = table.tBodies[0] ?? table.createTBody();
      const foot = table.tFoot ?? table.createTFoot();
      body.replaceChildren();
      foot.replaceChildren();
      const entries = focused ? [focused] : rows;
      entries.forEach(row => putRow(body, row));
      putRow(foot, focused ?? results.total, true);
      if (!entries.length) {
        const empty = body.insertRow().insertCell();
        empty.colSpan = columns.length;
        empty.textContent = 'Sin clientes para estos filtros.';
      }
      highlightRows();
      const chartPage = focused ? 'Gráfico · ' : '';
      progress.textContent = rows.length ? `${chartPage}${offset + 1}–${offset + rows.length} de ${money.format(results.rows.length)} clientes` : '0 clientes';
      previous.disabled = page === 0;
      next.disabled = offset + rows.length >= results.rows.length;
      tableRegion.scrollTop = keepScroll && !focused ? oldScroll : 0;
    }

    function drawPage() {
      drawRows();
      drawDates();
      drawChart();
    }

    previous.onclick = () => { page -= 1; selected = origin = undefined; drawPage(); };
    next.onclick = () => { page += 1; selected = origin = undefined; drawPage(); };

    function drawFilters(data, selection) {
      const options = data.options;
      const simple = values => values.map(value => [value, display(value)]);
      const months = range.map(value => [String(value), month.format(new Date(Date.UTC(2020, value - 1, 1)))]);
      const first = element('div', null, 'sales-inline-filter-grid pareto-primary-filters');
      first.append(choice('Año', 'year', simple(data.years), selection.year),
        choice('Desde el mes', 'start', months, selection.start), choice('Hasta el mes', 'end', months, selection.end),
        choice('Unidad de negocio', 'business_unit', simple(options.business_unit), selection.business_unit, true),
        choice('Ciudad', 'city', simple(options.city), selection.city, true));
      const second = element('div', null, 'pareto-multiple-filters');
      second.append(checks('Estado', 'state', options.state, selection.state ?? []),
        checks('Vendedor', 'seller', options.seller, selection.seller ?? [], true),
        checks('Familia', 'family', options.family, selection.family ?? [], true));
      const controls = element('div', null, 'sales-inline-filter-actions');
      const submit = button('Aplicar filtros', 'btn primary');
      submit.type = 'submit';
      const reset = button('Limpiar filtros', 'btn ghost');
      reset.onclick = () => load(defaults());
      controls.append(submit, reset);
      form.replaceChildren(first, second, controls);
    }

    form.onsubmit = event => {
      event.preventDefault();
      const values = new FormData(form);
      const get = key => values.get(key);
      if (Number(get('start')) > Number(get('end'))) {
        status.textContent = 'El mes inicial debe ser anterior o igual al final.';
        return;
      }
      const selection = {year: get('year'), start: get('start'), end: get('end')};
      for (const key of ['business_unit', 'city']) if (get(key) !== '*') selection[key] = get(key);
      for (const key of ['state', 'seller', 'family']) selection[key] = values.getAll(key);
      load(selection);
    };

    async function load(selection) {
      request?.abort();
      request = new AbortController();
      const signal = request.signal;
      const search = new URLSearchParams();
      for (const [name, values] of Object.entries(selection)) {
        for (const value of Array.isArray(values) ? values : [values]) search.append(name, value);
      }
      status.textContent = 'Consultando Pareto Clientes…';
      form.setAttribute('aria-busy', 'true');
      try {
        const route = budget ? '/api/v1/sales/budget-pareto' : '/api/v1/sales/pareto';
        const response = await fetch(route + '?' + search, {signal});
        const data = await response.json();
        if (signal.aborted) return;
        if (!response.ok || data.instance_id !== source.comparatives_instance_id ||
            (budget && (data.company !== 1 || data.model !== 'demo-fixture'))) {
          throw new Error(data.error?.message ?? 'Se perdió la referencia de Ventas. Recarga la página.');
        }
        applied = selection;
        results = data;
        graphDomain = data.rows.map(row => ({name: display(row.name), key: row.name, original: row.name, sales: row.sales,
          cumulative: finite(row.cumulative) ? row.cumulative : null}));
        page = 0;
        selected = origin = undefined;
        drawFilters(data, applied);
        const dates = [...new Set([data.from, data.until])].filter(Boolean);
        const coverage = dates.map(day => date.format(new Date(day))).join(' al ') || 'Sin fechas de venta';
        const masterDate = date.format(new Date(data.dimension_cutoff));
        const customers = `${money.format(data.customers_with_sales)} ${data.customers_with_sales === 1 ? 'cliente' : 'clientes'}`;
        const summary = `${customers} con ventas · Maestro ficticio al ${masterDate}`;
        context.textContent = budget ? summary : `${coverage} · ${summary}`;
        panels.hidden = false;
        drawPage();
        status.textContent = data.periods.length ? '' : budget ? 'Sin datos para este rango.' : 'El rango queda fuera de los meses de demostración.';
      } catch (error) {
        if (!signal.aborted) status.textContent = error.message;
      } finally {
        if (!signal.aborted) form.removeAttribute('aria-busy');
      }
    }

    return {root, show(active) {
      root.hidden = !active;
      if (active && !results) load(applied);
    }};
  }

  return {create};
})();
