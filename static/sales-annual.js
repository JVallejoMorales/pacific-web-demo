'use strict';

window.pacificSalesAnnual = (() => {
  const decimal = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const monthFormat = new Intl.DateTimeFormat('es-CO', {month: 'long', timeZone: 'UTC'});
  const byName = new Intl.Collator('es-CO');
  const monthName = period => monthFormat.format(new Date(period + '-01T00:00:00Z'));
  const amount = value => value === null ? '—' : decimal.format(value);
  const caption = value => value || '(En blanco)';
  const monthShort = period => monthName(period).slice(0, 3);
  const series = [['sales', 'Ventas'], ['prior', 'Ventas LY']];

  function el(tag, text, classes) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (classes) node.className = classes;
    return node;
  }

  function button(text, classes) {
    const node = el('button', text, classes);
    node.type = 'button';
    return node;
  }

  function panel(title, id) {
    const card = el('section', undefined, 'panel quantity-card general-chart-card');
    const heading = el('h3', title);
    heading.id = id;
    card.setAttribute('aria-labelledby', id);
    card.append(heading);
    return card;
  }

  function table(card, cols, label) {
    const wrap = el('div', undefined, 'general-scroll sales-report-scroll annual-table-scroll');
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', label);
    const grid = el('table', undefined, 'sales-table general-matrix-table');
    const head = grid.createTHead().insertRow();
    for (const label of cols) {
      const th = el('th', label);
      th.scope = 'col';
      head.append(th);
    }
    wrap.append(grid);
    card.append(wrap);
    return grid;
  }

  function writeRow(body, label, row, style, chart, columns = series) {
    const tr = body.insertRow();
    if (style) tr.className = style;
    const th = el('th');
    th.scope = 'row';
    th.append(label);
    tr.append(th);
    if (chart) tr.insertCell().append(chart);
    for (const [key] of columns) {
      const cell = tr.insertCell();
      cell.className = 'numeric';
      cell.textContent = amount(row[key]);
    }
  }

  function legend() {
    const list = el('ul', undefined, 'general-chart-legend');
    for (const [key, title] of series) {
      const item = el('li', title);
      const swatch = el('span', undefined, 'general-chart-swatch');
      swatch.dataset.series = key;
      swatch.setAttribute('aria-hidden', 'true');
      item.prepend(swatch);
      list.append(item);
    }
    return list;
  }

  function scale(values) {
    const lowest = Math.min(0, ...values);
    const highest = Math.max(0, ...values);
    const extent = highest - lowest || 1;
    return value => 100 * (Number(value) - lowest) / extent;
  }

  function values(rows) {
    return rows.flatMap(row => series.map(([key]) => Number(row[key])));
  }

  function bars(row, position, highlight, vertical = false) {
    const container = el('span', undefined, vertical ? 'annual-columns' : 'annual-bars');
    const zero = position(0);
    container.style.setProperty('--annual-zero', zero + '%');
    container.setAttribute('aria-hidden', 'true');
    function fill(value, key, className) {
      const bar = el('span', undefined, className);
      const end = position(value);
      bar.dataset.series = key;
      bar.style.setProperty('--annual-start', Math.min(zero, end) + '%');
      bar.style.setProperty('--annual-length', Math.abs(end - zero) + '%');
      return bar;
    }
    for (const [key] of series) {
      const track = el('span', undefined, 'annual-track');
      if (row[key] !== null) track.append(fill(row[key], key, 'annual-fill'));
      if (highlight?.[key] != null) track.append(fill(highlight[key], key, 'annual-fill annual-highlight'));
      container.append(track);
    }
    if (highlight) container.classList.add('has-highlight');
    return container;
  }

  function spoken(row) {
    return series.map(([key, label]) => label + ' ' + (row[key] === null ? 'sin datos' : amount(row[key]) + ' COP')).join(' · ');
  }

  function matrix(card, report, group, chooseGroup, expanded) {
    card.replaceChildren(card.firstElementChild);
    const controls = el('div', undefined, 'annual-matrix-control');
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', 'Agrupar comparativa');
    for (const [key, label] of [['units', 'Unidad de negocio'], ['centers', 'Centro de operación']]) {
      const setting = button(label, 'annual-chip');
      setting.setAttribute('aria-pressed', String(key === group));
      setting.dataset.focus = key;
      setting.onclick = () => chooseGroup(key);
      controls.append(setting);
    }
    const selected = report.month ? 'Detalle de ' + monthName(report.month) : 'Detalle del año';
    card.append(controls, el('p', selected, 'muted annual-detail-context'));
    const label = group === 'units' ? 'Unidad / Vendedor' : 'Centro / Vendedor';
    const grid = table(card, [label, 'Ventas', 'Ventas LY'], label);
    for (const [index, branch] of report.detail[group].entries()) {
      const heading = grid.createTBody();
      const items = grid.createTBody();
      items.id = 'annual-sellers-' + index;
      const name = caption(branch.name);
      const select = button(undefined, 'general-unit-toggle');
      const mark = el('span', '+', 'general-unit-marker');
      mark.setAttribute('aria-hidden', 'true');
      select.append(mark, name);
      select.setAttribute('aria-controls', items.id);
      writeRow(heading, select, branch, 'general-subtotal');
      for (const seller of branch.sellers) writeRow(items, caption(seller.name), seller, 'general-seller-row');
      const key = group + '/' + branch.name;
      function show(open) {
        items.hidden = !open;
        select.setAttribute('aria-expanded', String(open));
        mark.textContent = open ? '−' : '+';
      }
      show(expanded.has(key));
      select.onclick = () => {
        if (items.hidden) expanded.add(key);
        else expanded.delete(key);
        show(expanded.has(key));
      };
    }
    writeRow(grid.createTFoot(), 'Total', report.detail.total, 'general-total');
  }

  function monthly(report, pickMonth) {
    const card = panel('Detalle mensual', 'annualMonthTitle');
    const tools = el('div', undefined, 'annual-month-tools');
    tools.append(legend());
    if (report.month) {
      const clear = button('Ver todo el año', 'text-btn');
      clear.onclick = () => pickMonth(null);
      tools.append(clear);
    }
    card.append(tools);
    const grid = table(card, ['Mes', 'Comparación', 'Ventas', 'Ventas LY'], 'Detalle mensual del año');
    grid.classList.add('annual-month-table');
    const body = grid.createTBody();
    const position = scale(values(report.months));
    for (const row of report.months) {
      const choice = button(monthName(row.period), 'text-btn');
      const selected = row.period === report.month;
      choice.dataset.focus = row.period;
      choice.setAttribute('aria-pressed', String(selected));
      choice.onclick = () => pickMonth(selected ? null : row.period);
      writeRow(body, choice, row, selected ? 'annual-month-selected' : '', bars(row, position));
    }
    writeRow(grid.createTFoot(), 'Total', report.total, 'general-total', el('span'));
    return card;
  }

  function sellers(report) {
    const card = panel('Comparativa anual por vendedor', 'annualSellerTitle');
    const list = el('ul', undefined, 'annual-seller-list');
    list.setAttribute('aria-label', 'Ventas por vendedor en el año');
    const comparable = report.sellers.map(row => row.months.find(item => item.period === report.month)).filter(Boolean);
    const position = scale(values([...report.sellers, ...comparable]));
    card.append(legend());
    if (report.month) card.append(el('p', 'Barras resaltadas · ' + monthName(report.month), 'muted annual-detail-context'));
    for (const row of report.sellers) {
      const item = el('li', undefined, 'annual-seller');
      const selected = row.months.find(point => point.period === report.month);
      const exact = selected ? ' · ' + monthName(report.month) + ' · ' + spoken(selected) : '';
      const name = caption(row.name);
      item.title = name + ' · Año · ' + spoken(row) + exact;
      const amounts = el('span', undefined, 'annual-seller-amounts');
      for (const [key, label] of series) {
        const value = el('span', amount(row[key]));
        value.setAttribute('aria-label', label + ' ' + amount(row[key]));
        amounts.append(value);
      }
      item.append(el('span', name, 'annual-category'), bars(row, position, selected), amounts);
      list.append(item);
    }
    const scroll = el('div', undefined, 'annual-list-scroll');
    scroll.tabIndex = 0;
    scroll.append(list);
    card.append(scroll);
    return card;
  }

  function sellerMonths(report, {id = 'annualSellerMonthTitle', activate, picked} = {}) {
    const card = panel('Comparativa mes a mes por vendedor', id);
    const ordered = [...report.sellers].sort((a, b) => byName.compare(a.name, b.name));
    const position = scale(values(ordered.flatMap(seller => seller.months)));
    const grid = el('div', undefined, 'annual-multiples');
    grid.tabIndex = 0;
    grid.setAttribute('role', 'region');
    grid.setAttribute('aria-label', 'Gráficos mensuales por vendedor');
    const readout = el('div', undefined, 'annual-readout muted');
    card.append(legend(), readout, grid);
    for (const seller of ordered) {
      const pane = el('section', undefined, 'annual-multiple');
      const name = caption(seller.name);
      pane.append(el('h4', name));
      const list = el('div', undefined, 'annual-points');
      list.style.setProperty('--annual-months', seller.months.length);
      list.setAttribute('role', 'group');
      list.setAttribute('aria-label', name);
      const items = seller.months.map(row => {
        const point = button(undefined, 'annual-point');
        const text = name + ' · ' + monthName(row.period) + ' · ' + spoken(row);
        point.setAttribute('aria-label', text);
        point.title = text;
        const active = activate ? picked([seller.name, row.period]) : row.period === report.month;
        point.toggleAttribute('data-month-selected', active);
        if (activate) {
          point.setAttribute('aria-pressed', String(active));
          point.dataset.annualMark = JSON.stringify([seller.name, row.period]);
        }
        point.append(bars(row, position, row.highlight, true), el('span', monthShort(row.period), 'annual-short-month'));
        function inspect() { readout.textContent = text; }
        point.addEventListener('focus', inspect);
        list.append(point);
        point.onpointerenter = inspect;
        point.onclick = event => {
          inspect();
          activate?.([seller.name, row.period], event);
        };
        if (activate) point.oncontextmenu = event => {
          event.preventDefault();
          activate([seller.name, row.period], event);
        };
        if (activate) point.addEventListener('keydown', event => {
          if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault();
            activate([seller.name, row.period], event);
          }
        });
        return point;
      });
      items.forEach((point, index) => {
        point.tabIndex = index ? -1 : 0;
        point.addEventListener('focus', () => {
          list.querySelector('[tabindex="0"]').tabIndex = -1;
          point.tabIndex = 0;
        });
        point.onkeydown = event => {
          const next = {ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: items.length - 1};
          if (!Object.hasOwn(next, event.key)) return;
          event.preventDefault();
          items[next[event.key]]?.focus();
        };
      });
      grid.append(pane);
      pane.append(list);
    }
    readout.textContent = 'Enfoca un mes para ver sus cifras en COP.';
    return card;
  }

  function range(scopes) {
    const first = scopes[0].period;
    const last = scopes.at(-1).period;
    return monthName(first) + (first === last ? '' : ' a ' + monthName(last)) + ' de ' + first.slice(0, 4);
  }

  function create(source) {
    const known = new Map(source.periods.map(item => [item.range_start.slice(0, 7), item]));
    const periods = [...known.keys()].sort();
    const years = [...new Set(periods.map(period => period.slice(0, 4)))];
    const root = el('section', undefined, 'sales-annual');
    root.hidden = true;
    const filter = el('div', undefined, 'panel sales-inline-filters');
    const toolbar = el('div', undefined, 'annual-years');
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', 'Año');
    filter.append(el('span', 'Año', 'annual-filter-title'), toolbar);
    const status = el('p', '', 'sales-inline-filter-status');
    status.setAttribute('role', 'status');
    const content = el('div', undefined, 'annual-content');
    root.append(filter, status, content);
    let year = years.at(-1);
    let month = null;
    let grouping = 'units';
    let request;
    let visible = false;
    const expanded = new Set();
    const buttons = new Map(years.map(value => {
      const control = button(value, 'annual-chip');
      control.onclick = () => {
        if (value === year && month === null && !status.hasAttribute('data-error')) return;
        if (value !== year) expanded.clear();
        year = value;
        month = null;
        load();
      };
      toolbar.append(control);
      return [value, control];
    }));

    function draw(data, focus) {
      const scope = 'Período publicado · ' + range(data.scopes);
      const prior = data.comparison_scopes.length ? ' · LY disponible · ' + range(data.comparison_scopes) :
        ' · Sin comparativo publicado';
      const status = el('p', scope + prior + ' · COP', 'muted general-context');
      const cards = el('div', undefined, 'annual-panels');
      const matrixCard = panel('Comparativa anual', 'annualMatrixTitle');
      function refreshMatrix() {
        matrix(matrixCard, data, grouping, key => {
          grouping = key;
          refreshMatrix();
          matrixCard.querySelector('[data-focus="' + key + '"]').focus({preventScroll: true});
        }, expanded);
      }
      refreshMatrix();
      cards.append(matrixCard, monthly(data, next => {
        const selected = month;
        month = next;
        load(next ?? selected);
      }), sellers(data), sellerMonths(data));
      content.replaceChildren(status, cards);
      if (focus) content.querySelector('[data-focus="' + focus + '"]')?.focus({preventScroll: true});
    }

    async function load(focus) {
      request?.abort();
      const operation = new AbortController();
      request = operation;
      status.removeAttribute('data-error');
      status.textContent = 'Cargando comparativa…';
      if (!focus) content.hidden = true;
      for (const [value, control] of buttons) control.setAttribute('aria-pressed', String(value === year));
      const params = new URLSearchParams({year});
      if (month) params.set('month', month);
      const expected = periods.filter(period => period.startsWith(year));
      const expectedPrior = expected.map(period => (Number(year) - 1) + period.slice(4)).filter(p => known.has(p));
      const verify = (scopes, expected) => scopes.length === expected.length && scopes.every((scope, index) =>
        scope.period === expected[index] && scope.version_id === known.get(scope.period)?.version_id &&
        scope.profile_id === known.get(scope.period)?.profile);
      try {
        const response = await fetch('/api/v1/sales/annual-comparison?' + params, {
          cache: 'no-store', signal: AbortSignal.any([operation.signal, AbortSignal.timeout(12000)]),
        });
        if (!response.ok) throw new Error('No se pudo cargar la comparativa. Vuelve a seleccionar el año.');
        const data = await response.json();
        if (operation.signal.aborted) return;
        if (data.instance_id !== source.comparatives_instance_id || data.year !== year || data.month !== month ||
            !verify(data.scopes, expected) || !verify(data.comparison_scopes, expectedPrior)) {
          throw new Error('La selección no coincide con esta publicación. Recarga la página.');
        }
        draw(data, focus);
        content.hidden = false;
        status.textContent = '';
      } catch (error) {
        if (operation.signal.aborted) return;
        content.hidden = true;
        status.setAttribute('data-error', '');
        status.textContent = error.message;
      }
    }

    return {root, show(next) {
      if (next === visible) return;
      visible = next;
      root.hidden = !visible;
      if (visible) load();
      else request?.abort();
    }};
  }

  return {create, components: {el, button, panel, table, writeRow, legend, scale, values, bars, spoken, caption,
    amount, monthName, sellerMonths}};
})();
