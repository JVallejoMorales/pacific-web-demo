'use strict';

window.pacificSalesRanking = (() => {
  const integer = new Intl.NumberFormat('es-CO');
  const cop = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 2});
  const short = new Intl.NumberFormat('es-CO', {notation: 'compact', maximumFractionDigits: 1});
  const months = new Intl.DateTimeFormat('es-CO', {month: 'short', timeZone: 'UTC'});
  const fields = [['city', 'Ciudad'], ['customer_type', 'Tipo de cliente'], ['customer', 'Cliente'],
    ['operating_center', 'Centro de operación'], ['business_unit', 'Unidad de negocio'],
    ['warehouse', 'Almacén'], ['family', 'Familia']];
  const palette = ['var(--navy)', 'var(--orange)', 'var(--teal)', '#6688a8', '#966a57', '#817098'];
  const shown = text => text || '(En blanco)';
  const number = value => value == null ? '—' : cop.format(value);

  function node(tag, text, css) {
    const result = document.createElement(tag);
    if (text != null) result.textContent = text;
    if (css) result.className = css;
    return result;
  }

  function button(text, css) {
    const result = node('button', text, css);
    result.type = 'button';
    return result;
  }

  function panel(title, id) {
    const card = node('section', null, 'panel quantity-card general-chart-card');
    const header = node('h3', title);
    header.id = id;
    card.setAttribute('aria-labelledby', id);
    card.append(header);
    return card;
  }

  function grid(card, label, years) {
    const scroll = node('div', null, 'general-scroll annual-table-scroll ranking-scroll');
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', label);
    scroll.tabIndex = 0;
    const table = node('table', null, 'sales-table general-matrix-table');
    const headers = table.createTHead().insertRow();
    for (const text of [label, ...years, 'Total']) {
      const cell = node('th', text);
      cell.scope = 'col';
      headers.append(cell);
    }
    scroll.append(table);
    card.append(scroll);
    return table;
  }

  function addRow(body, label, amounts, classes, titles = []) {
    const row = body.insertRow();
    if (classes) row.className = classes;
    const header = node('th');
    header.scope = 'row';
    header.append(label);
    row.append(header);
    amounts.forEach((value, i) => {
      const cell = row.insertCell();
      cell.className = 'numeric';
      cell.textContent = value;
      if (titles[i]) cell.title = titles[i];
    });
    return row;
  }

  function positions(title, field, rows, years, apply, selected, name = 'ranking') {
    const card = panel(title, name + '-' + field + '-title');
    const table = grid(card, field === 'family' ? 'Familia' : 'Cliente', years);
    const body = table.createTBody();
    const scopes = [...years, 'total'];
    const chunkSize = 120;
    let put = 0;
    const more = button('Ver más', 'btn ghost ranking-more');
    function addChunk() {
      for (const row of rows.slice(put, put + chunkSize)) {
        const select = button(row.name, 'text-btn ranking-category');
        select.setAttribute('aria-pressed', String(selected === row.name));
        select.onclick = () => apply(field, row.name);
        addRow(body, select, scopes.map(key => integer.format(row.values[key].rank)), null,
          scopes.map(key => row.values[key].sales === null ? 'Sin ventas registradas' : number(row.values[key].sales) + ' COP'));
      }
      put += chunkSize;
      more.hidden = put >= rows.length;
    }
    more.onclick = addChunk;
    addChunk();
    if (rows.length) {
      addRow(table.createTFoot(), 'Total', scopes.map(() => '1'), 'general-total');
    }
    if (!rows.length) card.append(node('p', 'Sin categorías para estos filtros.', 'muted'));
    card.append(more);
    return card;
  }

  function familyMatrix(data, drill, signal, name = 'ranking', select, expanded) {
    const card = panel('Ventas por familia y cliente', name + '-family-sales');
    const table = grid(card, 'Familia / cliente', data.years);
    const scopes = [...data.years, 'total'];
    const body = table.createTBody();
    const foot = table.createTFoot();
    const status = node('p', '', 'ranking-matrix-status');
    status.setAttribute('role', 'status');
    card.append(status);
    const read = entry => scopes.map(scope => number(entry.values[scope]));
    const totals = data.family_totals ?? {years: data.total_by_year, total: data.total};
    addRow(foot, 'Total', [...data.years.map(year => number(totals.years[year])), number(totals.total)], 'general-total');
    for (const row of data.family_sales) {
      const toggle = button(select ? '+' : '+ ' + shown(row.name), 'general-unit-toggle');
      toggle.setAttribute('aria-label', select ? 'Expandir ' + shown(row.name) : shown(row.name));
      toggle.setAttribute('aria-expanded', 'false');
      const group = node('span', null, 'budget-annual-unit');
      if (select) {
        const filter = button(shown(row.name), 'text-btn');
        filter.setAttribute('aria-pressed', String(data.visual?.[0] === 'family-sales' && data.visual[1] === row.name &&
          data.visual.length === 2));
        filter.onclick = () => select(['family-sales', row.name], name + '-family-sales');
        group.append(toggle, filter);
      }
      const anchor = addRow(body, select ? group : toggle, read(row), 'general-unit-row');
      let children;
      let detailRows = [];
      toggle.onclick = async () => {
        if (toggle.getAttribute('aria-expanded') === 'true') {
          for (const child of detailRows) child.remove();
          detailRows = [];
          expanded?.delete(row.name);
          toggle.setAttribute('aria-expanded', 'false');
          toggle.textContent = select ? '+' : '+ ' + shown(row.name);
          return;
        }
        if (toggle.getAttribute('aria-busy') === 'true') return;
        toggle.setAttribute('aria-busy', 'true');
        try {
          children ??= (await drill(row.name)).detail.rows;
          if (signal.aborted) return;
          let above = anchor;
          detailRows = children.map(child => {
            let label = shown(child.name);
            if (select) {
              label = button(label, 'text-btn');
              label.setAttribute('aria-pressed', String(data.visual?.[0] === 'family-sales' &&
                data.visual[1] === row.name && data.visual[2] === child.name));
              label.onclick = () => select(['family-sales', row.name, child.name], name + '-family-sales');
            }
            const childRow = addRow(body, label, read(child), 'general-seller-row');
            above.after(childRow);
            above = childRow;
            return childRow;
          });
          toggle.setAttribute('aria-expanded', 'true');
          expanded?.add(row.name);
          toggle.textContent = select ? '−' : '− ' + shown(row.name);
          status.textContent = '';
        } catch (error) {
          if (!signal.aborted) status.textContent = 'No se pudo cargar el detalle de la familia.';
        } finally {
          toggle.removeAttribute('aria-busy');
        }
      };
      if (expanded?.has(row.name)) toggle.onclick();
    }
    if (!data.family_sales.length) card.append(node('p', 'Sin ventas para estos filtros.', 'muted'));
    return card;
  }

  function periodLabel(scale, period) {
    if (scale === 'month') return months.format(new Date('2000-' + period + '-01T00:00:00Z'));
    return (scale === 'quarter' ? 'T' : 'S') + period;
  }

  function periodsChart(title, scale, data, name = 'ranking', selection) {
    const card = panel(title, name + '-series-' + scale);
    const values = data.series[scale];
    const valid = Object.values(values).map(Number);
    if (!valid.length) {
      card.append(node('p', 'Sin ventas para estos filtros.', 'muted'));
      return card;
    }
    const ids = [...new Set(Object.keys(values).map(period => period.split('-')[1]))].sort();
    const recent = [...data.years].reverse();
    const colors = new Map(recent.map((year, i) => [year, palette[i % palette.length]]));
    const legend = node('ul', null, 'general-chart-legend');
    for (const year of data.years) {
      const label = node('li', year);
      const swatch = node('span', null, 'general-chart-swatch');
      swatch.style.setProperty('--series', colors.get(year));
      swatch.setAttribute('aria-hidden', 'true');
      label.prepend(swatch);
      legend.append(label);
    }
    const details = node('p', '', 'general-chart-readout ranking-chart-detail');
    details.setAttribute('aria-live', 'polite');
    const scroll = node('div', null, 'ranking-chart-scroll');
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', title);
    const graph = node('div', null, 'ranking-chart');
    const panels = node('div', null, 'ranking-chart-groups');
    panels.style.setProperty('--ranking-columns', ids.length);
    const aggregate = Math.max(1, ...valid.map(Math.abs));
    const stepBase = 10 ** Math.floor(Math.log10(aggregate));
    const max = Math.ceil(Math.max(0, ...valid) / stepBase) * stepBase;
    const min = Math.floor(Math.min(0, ...valid) / stepBase) * stepBase;
    const position = value => 100 * (Number(value) - min) / (max - min || 1);
    const axis = node('div', null, 'ranking-chart-axis');
    for (const value of new Set([max, (max + min) / 2, min])) {
      const label = node('span', short.format(value));
      label.style.setProperty('--ranking-axis-point', position(value) + '%');
      axis.append(label);
    }
    const stops = [];
    for (const id of ids) {
      const group = node('div', null, 'ranking-chart-group');
      const period = periodLabel(scale, id);
      const bars = node('div', null, 'ranking-chart-bars');
      bars.style.setProperty('--ranking-year-columns', data.years.length);
      bars.style.setProperty('--ranking-zero', position(0) + '%');
      for (const year of data.years) {
        const raw = values[year + '-' + id];
        if (raw == null) {
          bars.append(node('span'));
          continue;
        }
        const bar = button(null, 'ranking-chart-bar');
        const matchingPeriod = scale + ':' + year + '-' + id;
        const focused = data.series_focus?.[scale]?.[year + '-' + id];
        const label = period + ' ' + year + ' · ' + number(raw) + ' COP' +
          (focused != null ? ' · Selección ' + number(focused) + ' COP' : '');
        bar.setAttribute('aria-label', label);
        bar.title = label;
        const start = position(0);
        const end = position(raw);
        bar.style.setProperty('--ranking-start', Math.min(start, end) + '%');
        bar.style.setProperty('--ranking-length', Math.abs(end - start) + '%');
        bar.style.setProperty('--ranking-ink', colors.get(year));
        const readSelection = () => {
          for (const active of panels.querySelectorAll('[data-current]')) active.removeAttribute('data-current');
          bar.setAttribute('data-current', '');
          details.textContent = label;
        };
        bar.onfocus = bar.onpointerenter = readSelection;
        bar.onclick = () => {
          readSelection();
          selection?.(matchingPeriod);
        };
        if (selection) {
          const picked = data.visual_period === matchingPeriod;
          bar.setAttribute('aria-pressed', String(picked));
          if (data.series_focus?.[scale] || (data.visual_period && !picked)) bar.classList.add('budget-rank-cross');
          if (focused != null) {
            const focus = node('span', null, 'budget-rank-bar-focus');
            const point = position(focused);
            focus.style.setProperty('--budget-rank-start', Math.min(start, point) + '%');
            focus.style.setProperty('--budget-rank-length', Math.abs(point - start) + '%');
            bar.append(focus);
          }
        }
        stops.push(bar);
        bars.append(bar);
      }
      group.append(bars, node('span', period, 'ranking-chart-label'));
      panels.append(group);
    }
    panels.onkeydown = event => {
      const direction = {ArrowLeft: -1, ArrowRight: 1};
      const i = stops.indexOf(document.activeElement);
      if (i < 0 || !(event.key in direction || event.key === 'Home' || event.key === 'End')) return;
      event.preventDefault();
      const target = event.key === 'Home' ? 0 : event.key === 'End' ? stops.length - 1 :
        Math.max(0, Math.min(stops.length - 1, i + direction[event.key]));
      stops[target].focus();
    };
    details.textContent = stops[0]?.getAttribute('aria-label') ?? '';
    graph.append(axis, panels);
    scroll.append(graph);
    card.append(legend, details, scroll);
    return card;
  }

  function create(source, {budget = false, external = false} = {}) {
    const activeFields = budget ? fields.filter(([field]) => field !== 'customer_type') : fields;
    const route = budget ? 'budget-ranking' : 'ranking';
    const name = external ? 'budget-annual-ranking' : route;
    const root = node('section', null, 'sales-ranking general-summary sales-inline-summary');
    root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters ranking-filters');
    const yearsField = node('fieldset', null, 'invoice-years');
    const yearNodes = node('div', null, 'annual-years');
    yearsField.append(node('legend', 'Año', 'annual-filter-title'), yearNodes);
    const filters = node('div', null, 'sales-inline-filter-grid');
    const pickers = new Map();
    const catalog = new Map();
    for (const [key, title] of activeFields) {
      const label = node('label', title, 'ranking-filter-label');
      const select = node('select');
      label.append(select);
      filters.append(label);
      pickers.set(key, select);
    }
    const submit = node('button', 'Aplicar filtros', 'btn primary');
    submit.type = 'submit';
    const reset = button('Limpiar filtros', 'btn ghost');
    const actions = node('div', null, 'sales-inline-filter-actions');
    actions.append(submit, reset);
    form.append(yearsField, filters, actions);
    const status = node('p', '', 'general-context');
    status.setAttribute('role', 'status');
    const output = node('div', null, 'ranking-visuals');
    root.append(form, status, output);
    const heading = node('div', null, 'budget-participation-detail-heading');
    let goBack;
    if (external) {
      const back = button('Volver a la Comparativa', 'btn ghost');
      back.onclick = () => goBack?.();
      heading.append(node('h3', 'Ranking'), back);
      root.prepend(heading);
    }

    const years = [...new Set(source.periods.map(period => period.range_start.slice(0, 4)))].sort();
    const defaults = years.slice(-3);
    let draft = defaults;
    let applied = {years: defaults, filters: {}};
    let options;
    let view;
    let optionsRequest;
    let rendering;
    let detailContext;
    let visualPeriod;
    let visual;
    const expanded = new Set();

    const params = (years, filters) => {
      const result = new URLSearchParams(years.map(year => ['year', year]));
      for (const [name, value] of Object.entries(filters ?? {})) result.set(name, value);
      if (detailContext) for (const [key, value] of detailContext.entries()) {
        if (key !== 'year') result.append(key, value);
      }
      return result;
    };

    async function get(endpoint, query, signal) {
      const response = await fetch('/api/v1/sales/' + endpoint + '?' + query,
        {cache: 'no-store', signal});
      const service = await response.json();
      if (!response.ok || service.instance_id !== source.comparatives_instance_id ||
          (budget && service.view !== endpoint)) {
        throw new Error(service.error?.message ?? 'La instancia de Ventas cambió. Recarga la página.');
      }
      return service;
    }

    function getFilters() {
      const selected = {};
      for (const [key, input] of pickers) {
        if (input.value !== '') selected[key] = catalog.get(key)[Number(input.value)];
      }
      return selected;
    }

    function fill(key, values, wanted) {
      const input = pickers.get(key);
      catalog.set(key, values);
      input.replaceChildren(new Option('Todos', ''));
      for (const [i, value] of values.entries()) {
        const label = key === 'operating_center' ? options.centers[value] || shown(value) : shown(value);
        input.add(new Option(label, i));
      }
      input.value = values.includes(wanted) ? String(values.indexOf(wanted)) : '';
    }

    function fillCustomers(wanted) {
      const type = getFilters().customer_type;
      const names = type === undefined ? options.options.customer : options.customers_by_type[type] ?? [];
      fill('customer', names, wanted);
    }

    async function loadOptions(desired) {
      optionsRequest?.abort();
      const ctl = new AbortController();
      optionsRequest = ctl;
      for (const input of pickers.values()) input.disabled = true;
      submit.disabled = true;
      try {
        const fetched = await get(route + '-options', params(draft), ctl.signal);
        if (ctl.signal.aborted) return;
        options = fetched;
        for (const [key] of activeFields) {
          if (key !== 'customer') fill(key, options.options[key], desired[key]);
        }
        fillCustomers(desired.customer);
        for (const input of pickers.values()) input.disabled = false;
        submit.disabled = false;
      } catch (error) {
        if (!ctl.signal.aborted) status.textContent = error.message;
      }
    }

    const kindSelect = pickers.get('customer_type');
    if (kindSelect) kindSelect.onchange = () => fillCustomers(getFilters().customer);
    for (const year of years) {
      const label = node('label', null, 'invoice-year-chip');
      const choice = node('input');
      choice.type = 'checkbox';
      choice.value = year;
      choice.disabled = external;
      choice.onchange = () => {
        const checked = [...yearNodes.querySelectorAll('input:checked')].map(input => input.value);
        if (!checked.length) {
          choice.checked = true;
          return;
        }
        draft = checked;
        loadOptions(getFilters());
      };
      label.append(choice, node('span', year, 'annual-chip'));
      yearNodes.append(label);
    }
    function paintYears() {
      for (const choice of yearNodes.querySelectorAll('input')) choice.checked = draft.includes(choice.value);
    }

    const focusFilter = (field, value) => {
      const desired = {...applied.filters};
      if (desired[field] === value) delete desired[field];
      else desired[field] = value;
      applied = {years: applied.years, filters: desired};
      draft = applied.years;
      paintYears();
      loadOptions(desired);
      refresh(name + '-' + field + '-title');
    };

    function reportQuery() {
      const query = params(applied.years, applied.filters);
      if (visualPeriod) query.set('visual_period', visualPeriod);
      if (visual) query.set('visual', JSON.stringify(visual));
      return query;
    }

    function pickPeriod(value) {
      visualPeriod = visualPeriod === value ? null : value;
      visual = null;
      refresh(name + '-series-' + value.split(':')[0]);
    }

    function pickCategory(path, focus) {
      visual = JSON.stringify(visual) === JSON.stringify(path) ? null : path;
      visualPeriod = null;
      refresh(focus);
    }

    function draw(data, signal) {
      const grids = node('div', null, 'ranking-matrix-grid');
      const charts = node('div', null, 'ranking-chart-grid');
      const drill = family => {
        const query = reportQuery();
        query.set('detail', family);
        return get(route, query, signal);
      };
      for (const [field, title] of [['customer', 'Ranking de clientes'], ['family', 'Ranking de familias']]) {
        const selected = budget ? data.visual?.[0] === field && data.visual[1] : data.filters[field];
        const select = budget ? (key, value) => pickCategory([key, value], name + '-' + key + '-title') : focusFilter;
        grids.append(positions(title, field, data.rankings[field], data.years, select, selected, name));
      }
      const alternatives = budget ? [pickCategory, expanded] : [];
      grids.append(familyMatrix(data, drill, signal, name, ...alternatives));
      charts.append(periodsChart('Ventas por mes', 'month', data, name, budget ? pickPeriod : null),
        periodsChart('Ventas por trimestre', 'quarter', data, name, budget ? pickPeriod : null),
        periodsChart('Ventas por semestre', 'semester', data, name, budget ? pickPeriod : null));
      output.replaceChildren(grids, charts);
      if (visualPeriod || visual) {
        const clear = button('Quitar selección', 'btn ghost');
        clear.onclick = () => { visualPeriod = visual = null; refresh(); };
        output.prepend(clear);
      }
    }

    async function refresh(focus) {
      rendering?.abort();
      const ctl = new AbortController();
      rendering = ctl;
      status.textContent = 'Cargando Ranking…';
      output.inert = true;
      output.setAttribute('aria-busy', 'true');
      try {
        const report = await get(route, reportQuery(), ctl.signal);
        if (ctl.signal.aborted) return;
        view = report;
        const periodText = integer.format(report.periods.length) +
          (report.periods.length === 1 ? (budget ? ' mes del corte' : ' mes de demostración') :
            (budget ? ' meses del corte' : ' meses de demostración'));
        const seller = detailContext ? ' · Vendedor ' + shown(report.seller) : '';
        status.textContent = report.total == null ? 'Sin ventas para esta selección.' + seller :
          'Ventas netas · ' + number(report.total) + ' COP · ' + periodText + seller;
        draw(report, ctl.signal);
      } catch (error) {
        if (ctl.signal.aborted) return;
        view = null;
        status.textContent = error.message;
        const retry = button('Volver a intentar', 'btn ghost');
        retry.onclick = () => refresh();
        output.replaceChildren(retry);
      } finally {
        if (!ctl.signal.aborted) {
          output.inert = false;
          output.removeAttribute('aria-busy');
          if (focus) {
            const header = root.querySelector('#' + focus);
            if (header) {
              header.tabIndex = -1;
              header.focus({preventScroll: true});
            }
          }
        }
      }
    }

    form.onsubmit = event => {
      event.preventDefault();
      applied = {years: draft, filters: getFilters()};
      visualPeriod = visual = null;
      expanded.clear();
      refresh();
    };
    reset.onclick = () => {
      draft = detailContext?.getAll('year') ?? defaults;
      applied = {years: draft, filters: {}};
      visualPeriod = visual = null;
      expanded.clear();
      paintYears();
      loadOptions({});
      refresh();
    };
    return {root, open(query, back) {
      detailContext = query;
      goBack = back;
      root.hidden = false;
      view = null;
      output.replaceChildren();
      draft = query.getAll('year');
      applied = {years: draft, filters: {}};
      visualPeriod = visual = null;
      expanded.clear();
      paintYears();
      loadOptions({});
      refresh();
      heading.querySelector('button')?.focus({preventScroll: true});
    }, show(visible) {
      if (root.hidden === !visible) return;
      root.hidden = !visible;
      if (visible && !view) {
        paintYears();
        loadOptions(applied.filters);
        refresh();
      } else if (!visible && !view) {
        optionsRequest?.abort();
        rendering?.abort();
      }
    }};
  }

  return {create};
})();
