'use strict';

window.pacificSalesQuantity = (() => {
  const number = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const matrixNumber = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const matrixExact = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 7});
  const percent = new Intl.NumberFormat('es-CO', {style: 'percent', maximumFractionDigits: 2});
  const day = new Intl.DateTimeFormat('es-CO', {day: 'numeric', month: 'short', timeZone: 'UTC'});
  const month = new Intl.DateTimeFormat('es-CO', {month: 'long', year: 'numeric', timeZone: 'UTC'});
  const fmt = value => value === null ? '—' : number.format(Number(value));
  const share = value => value === null ? '—' : percent.format(Number(value));
  const label = value => value || '(En blanco)';
  const date = value => new Date(value + 'T00:00:00Z');

  function node(tag, text, classes) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    if (classes) item.className = classes;
    return item;
  }

  function panel(name, id) {
    const card = node('section', undefined, 'panel quantity-card');
    const heading = node('h3', name);
    heading.id = id;
    card.setAttribute('aria-labelledby', id);
    card.append(heading);
    return card;
  }

  function table(series) {
    const details = node('details', undefined, 'quantity-table-details');
    details.append(node('summary', 'Ver datos del gráfico'));
    const region = node('div', undefined, 'sales-report-scroll');
    region.tabIndex = 0;
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', 'Detalle de cantidades');
    const grid = node('table', undefined, 'sales-table sales-report-table');
    const headings = grid.createTHead().insertRow();
    for (const label of ['Fecha documental', 'Cantidad del día', 'Acumulado del mes']) {
      const th = node('th', label);
      th.scope = 'col';
      headings.append(th);
    }
    const body = grid.createTBody();
    for (const entry of series) {
      const row = body.insertRow();
      const heading = node('th', day.format(date(entry.day)));
      heading.scope = 'row';
      row.append(heading, node('td', fmt(entry.quantity)), node('td', fmt(entry.month_to_date)));
    }
    region.append(grid);
    details.append(region);
    return details;
  }

  function familyMatrix(data, expanded) {
    const card = panel('Cantidades por familia y artículo', 'salesQuantityMatrix');
    card.classList.add('quantity-matrix-card');
    if (!data) {
      card.append(node('p', 'No se pudo cargar la matriz. Vuelve a aplicar los filtros.', 'muted quantity-empty'));
      return card;
    }
    card.append(node('p', 'Cantidad neta (Qty) y su equivalente en kilos (Cant(kg)) para los martes del mes.',
      'muted quantity-description'));
    if (!data.families.length) {
      card.append(node('p', 'Sin cantidades para la matriz con los filtros aplicados.', 'muted quantity-empty'));
      return card;
    }
    const wrap = node('div', undefined, 'sales-report-scroll general-scroll quantity-matrix-scroll');
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Matriz de cantidades');
    wrap.tabIndex = 0;
    const grid = node('table', undefined, 'sales-table sales-report-table general-matrix-table quantity-matrix-table');
    const head = grid.createTHead();
    const groups = head.insertRow();
    const metrics = head.insertRow();
    const hierarchy = node('th', 'Familia / Artículo');
    hierarchy.scope = 'col';
    hierarchy.rowSpan = 2;
    groups.append(hierarchy);
    for (const unit of [...data.units, 'Total']) {
      const th = node('th', label(unit));
      th.scope = 'colgroup';
      th.colSpan = 2;
      groups.append(th);
      for (const field of ['Qty', 'Cant(kg)']) {
        const metric = node('th', field);
        metric.scope = 'col';
        metric.setAttribute('aria-label', label(unit) + ' · ' + field);
        metrics.append(metric);
      }
    }
    function row(parent, name, values, kind) {
      const tr = parent.insertRow();
      tr.className = kind;
      const th = node('th');
      th.scope = 'row';
      if (name instanceof Node) th.append(name);
      else th.textContent = name;
      tr.append(th);
      for (const measure of [...data.units.map(unit => values.units[unit]), values.total]) {
        for (const key of ['quantity', 'kg']) {
          const value = measure?.[key] ?? null;
          const td = tr.insertCell();
          td.textContent = value === null ? '—' : matrixNumber.format(Number(value));
          if (value !== null) td.title = matrixExact.format(Number(value));
        }
      }
      return tr;
    }
    for (const [i, family] of data.families.entries()) {
      const familyBody = grid.createTBody();
      const items = grid.createTBody();
      items.id = 'quantityFamilyArticles-' + i;
      const toggle = node('button', undefined, 'general-unit-toggle');
      toggle.type = 'button';
      toggle.setAttribute('aria-controls', items.id);
      const marker = node('span', '+', 'general-unit-marker');
      marker.setAttribute('aria-hidden', 'true');
      toggle.append(marker, document.createTextNode(label(family.name)));
      row(familyBody, toggle, family, 'general-subtotal');
      for (const item of family.articles) row(items, label(item.name), item, 'general-seller-row');
      function show(open) {
        items.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        marker.textContent = open ? '−' : '+';
      }
      show(expanded.has(family.name));
      toggle.addEventListener('click', () => {
        const open = !expanded.has(family.name);
        if (open) expanded.add(family.name);
        else expanded.delete(family.name);
        show(open);
      });
    }
    row(grid.createTFoot(), 'Total', data.total, 'general-total');
    wrap.append(grid);
    card.append(wrap);
    if (data.units.length > 1) card.append(node('p',
      'El total de Qty suma las unidades de origen; Cant(kg) muestra el equivalente en kilos.',
      'muted quantity-matrix-note'));
    if (data.missing_kg_lines) card.append(node('p',
      'La columna de kilos solo suma las cantidades con conversión disponible.',
      'muted quantity-matrix-note'));
    return card;
  }

  function render(payload, matrix, expanded, resizeSignal) {
    const charts = window.pacificSalesSummaryVisuals;
    const fragment = document.createDocumentFragment();
    const period = month.format(date(payload.scope.period + '-01'));
    const units = payload.units.map(label).join(' y ');
    const first = day.format(date(payload.cut_days[0]));
    const last = day.format(date(payload.cut_days.at(-1)));
    const context = node('p', period + ' · Martes del ' + first + ' al ' + last +
      (units ? ' · ' + units : ''), 'muted quantity-context');
    const volume = panel('Volumen Diario', 'salesQuantityVolume');
    volume.append(node('p', 'Cantidad neta de los martes por unidad de medida.', 'muted quantity-description'));
    if (payload.volume.length) {
      if (payload.volume.length > 1) volume.append(node('p',
        'La participación usa la suma de cantidades del informe; las unidades se muestran por separado.',
        'muted quantity-unit-note'));
      volume.append(charts.volume(payload.volume.map(entry => ({...entry, name: label(entry.unit)})),
        payload.volume_total, fmt, share));
    } else {
      volume.append(node('p', 'Sin cantidades en los martes de la selección.', 'muted quantity-empty'));
    }
    const daily = panel('Cantidad diaria y acumulada', 'salesQuantityDaily');
    daily.append(node('p', 'Cada martes compara la cantidad de ese día con lo acumulado desde el día 1 del mes.',
      'muted quantity-description'));
    if (payload.series.length) {
      if (payload.units.length > 1) daily.append(node('p',
        'La serie con varias unidades reproduce la suma del informe. Elige una unidad de medida para verla por separado.',
        'muted quantity-unit-note'));
      daily.append(charts.quantityByDay(payload.series.map(entry => ({...entry, name: day.format(date(entry.day))})),
        fmt, resizeSignal),
        table(payload.series));
    } else {
      daily.append(node('p', 'Sin movimientos con los filtros aplicados.', 'muted quantity-empty'));
    }
    fragment.append(context, familyMatrix(matrix, expanded), volume, daily);
    return fragment;
  }

  function create(source, fields) {
    const inline = window.pacificSalesInlineFilters;
    const periods = new Map(source.periods.map(period => [period.range_start.slice(0, 7), period]));
    const root = node('section', undefined, 'sales-quantity-view');
    root.setAttribute('aria-label', 'Visuales de Análisis Cantidad');
    root.hidden = true;
    const form = node('form', undefined, 'panel');
    const {grid, actions, status} = inline.layout(form, 'Filtros de Análisis Cantidad');
    const apply = node('button', 'Aplicar filtros', 'btn primary');
    apply.type = 'submit';
    const clear = node('button', 'Limpiar filtros', 'btn ghost');
    clear.type = 'button';
    actions.append(apply, clear);
    const results = node('div', undefined, 'quantity-results');
    root.append(form, results);
    const catalogs = new Map();
    const applied = new Map();
    const expandedByMonth = new Map();
    let period = source.range_start.slice(0, 7);
    let opened = false;
    let operation;
    let selects = new Map();

    async function request(path, params, signal) {
      const response = await fetch('/api/v1/sales/' + path + '?' + new URLSearchParams(params), {
        signal, cache: 'no-store', headers: {Accept: 'application/json'},
      });
      if (!response.ok) throw new Error('No se pudo consultar la selección.');
      const data = await response.json();
      const expected = periods.get(params.period);
      if (data.instance_id !== source.comparatives_instance_id || data.scope?.period !== params.period ||
          data.scope?.version_id !== expected.version_id || data.scope?.profile_id !== expected.profile) {
        throw new Error('La respuesta no corresponde al período elegido.');
      }
      return data;
    }

    function paint(catalog, focus) {
      grid.replaceChildren(...inline.selectedPeriodChoices(periods.keys(), period, true, changePeriod));
      selects = new Map();
      const values = applied.get(period) ?? {};
      for (const key of fields.filter(key => key !== 'year' && key !== 'month')) {
        if (!catalog?.options[key]?.length) {
          inline.unavailable(grid, key, catalog ? undefined : 'Cargando opciones…');
          continue;
        }
        const choices = catalog.options[key];
        const current = Object.hasOwn(values, key) ? JSON.stringify(values[key]) : '';
        const control = inline.pick(inline.names[key], [['', 'Todos'],
          ...choices.map(value => [JSON.stringify(value), label(value)])], current);
        grid.append(control.field);
        selects.set(key, control.input);
      }
      inline.bindCustomerType(selects, catalog?.customer_by_type);
      if (focus) grid.querySelector('select[aria-label="' + focus + '"]')?.focus({preventScroll: true});
    }

    function begin(message) {
      operation?.abort();
      operation = new AbortController();
      status.textContent = message;
      status.removeAttribute('data-error');
      apply.disabled = clear.disabled = true;
      results.hidden = true;
      results.setAttribute('aria-busy', 'true');
      return operation;
    }

    function fail(active, error, canApply) {
      if (!opened || operation !== active || error.name === 'AbortError') return;
      status.textContent = error.message;
      status.setAttribute('data-error', '');
      apply.disabled = clear.disabled = !canApply;
      results.setAttribute('aria-busy', 'false');
    }

    async function showReport() {
      if (!opened || !catalogs.has(period)) return;
      const active = begin('Consultando cantidades…');
      const currentPeriod = period;
      const values = Object.fromEntries([...selects].filter(([, input]) => input.value)
        .map(([key, input]) => [key, JSON.parse(input.value)]));
      try {
        const params = {period: currentPeriod, ...values};
        const [charts, matrix] = await Promise.allSettled([
          request('quantity', params, active.signal),
          request('quantity-matrix', params, active.signal),
        ]);
        if (!opened || operation !== active) return;
        if (charts.status === 'rejected') throw charts.reason;
        if (!expandedByMonth.has(currentPeriod)) expandedByMonth.set(currentPeriod, new Set());
        results.replaceChildren(render(charts.value, matrix.status === 'fulfilled' ? matrix.value : null,
          expandedByMonth.get(currentPeriod), active.signal));
        applied.set(currentPeriod, values);
        results.hidden = false;
        results.setAttribute('aria-busy', 'false');
        apply.disabled = clear.disabled = false;
        status.textContent = '';
      } catch (error) {
        fail(active, error, true);
      }
    }

    async function changePeriod(value, focus) {
      period = value;
      const active = begin('Cargando filtros del mes…');
      const cached = catalogs.get(value);
      paint(cached, focus);
      try {
        if (!cached) {
          const data = await request('quantity-options', {period: value}, active.signal);
          if (!opened || operation !== active) return;
          catalogs.set(value, data);
          // Preserve keyboard focus when the options arrive asynchronously.
          const moved = grid.querySelector(':focus')?.getAttribute('aria-label') === focus;
          paint(data, moved ? focus : null);
        }
        await showReport();
      } catch (error) {
        fail(active, error, true);
      }
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (catalogs.has(period)) showReport();
      else changePeriod(period);
    });
    clear.addEventListener('click', () => {
      applied.delete(period);
      changePeriod(period);
    });
    return {root, show(visible) {
      root.hidden = !visible;
      if (opened === visible) return;
      opened = visible;
      if (!visible) operation?.abort();
      else changePeriod(period);
    }};
  }

  return {create};
})();
