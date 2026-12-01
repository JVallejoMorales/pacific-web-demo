'use strict';

window.pacificSalesInvoices = (() => {
  const int = new Intl.NumberFormat('es-CO');
  const longDate = new Intl.DateTimeFormat('es-CO', {dateStyle: 'long', timeZone: 'UTC'});
  const month = new Intl.DateTimeFormat('es-CO', {month: 'long', timeZone: 'UTC'});
  const caption = text => text || '(En blanco)';
  const number = value => value == null ? '—' : int.format(value);
  const civil = iso => new Date(iso + 'T00:00:00Z');
  const metrics = [['documents', 'Documentos'], ['invoices', 'Facturas'],
    ['returns', 'Devoluciones'], ['customers', 'Clientes']];
  const colors = ['var(--navy)', 'var(--orange)', 'var(--teal)', '#6285a5', '#ab7360', '#817198',
    '#467449', '#915564', '#657785', '#847145', '#567b75'];

  function node(tag, text, css) {
    const result = document.createElement(tag);
    if (text != null) result.textContent = text;
    if (css) result.className = css;
    return result;
  }

  function button(text, css) {
    const element = node('button', text, css);
    element.type = 'button';
    return element;
  }

  function card(title, id) {
    const panel = node('section', null, 'panel quantity-card general-chart-card');
    const heading = node('h3', title);
    heading.id = id;
    panel.setAttribute('aria-labelledby', id);
    panel.append(heading);
    return panel;
  }

  function labelFor(matrix, level, label) {
    if (matrix === 'calendar') {
      if (level === 0) return 'Trimestre ' + label;
      if (level === 1) return month.format(civil('2000-' + label + '-01'));
      if (level === 3) return 'Semana ' + label;
    }
    return caption(label);
  }

  function displayTable(matrix, data, drill, active, getQuery, view) {
    const annual = matrix === 'unit';
    const title = annual ? 'Documentos por unidad de negocio' : 'Documentos por calendario';
    const panel = card(title, (view?.prefix ?? 'invoice') + '-' + matrix + '-title');
    let byType = view?.state.byType ?? false;
    const typeToggle = button(byType ? 'Ocultar tipos' : 'Ver tipos', 'btn ghost');
    typeToggle.setAttribute('aria-pressed', String(byType));
    panel.append(typeToggle);
    const wrap = node('div', null, 'general-scroll annual-table-scroll invoice-table-scroll');
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', title);
    panel.append(wrap);
    const grid = node('table', null, 'sales-table general-matrix-table');
    wrap.append(grid);
    const head = grid.createTHead();
    const body = grid.createTBody();
    const foot = grid.createTFoot();
    const open = view?.state.open ?? new Set(annual ? [] : data.rows.map(row => JSON.stringify([row.name])));
    if (view) view.state.open = open;
    const children = new Map();
    const pending = new Set();
    for (const row of data.rows) if (row.children) children.set(JSON.stringify([row.name]), row.children);

    function select(text, path, year, kind) {
      const mark = {visual: matrix, path};
      if (year != null) mark.year = year;
      if (kind != null) mark.kind = kind;
      const toggle = button(text, 'text-btn invoice-pick');
      toggle.setAttribute('aria-pressed', String(view.picked(mark)));
      toggle.onclick = event => view.pick(mark, event, panel.getAttribute('aria-labelledby'));
      return toggle;
    }

    function col(row, cellText, span) {
      const header = node('th', cellText);
      header.scope = span > 1 ? 'colgroup' : 'col';
      if (span > 1) header.colSpan = span;
      row.append(header);
      return header;
    }

    function bodyRow(section, label, values, depth, style, path) {
      const row = section.insertRow();
      row.className = style;
      const header = node('th');
      header.scope = 'row';
      header.style.setProperty('--invoice-depth', depth);
      header.append(label);
      row.append(header);
      const amounts = data.columns.flatMap(({year, types}) => [
        ...(byType ? types.map(type => [values.types[year]?.[type], year, type]) : []), [values.years[year], year],
      ]);
      for (const [value, year, kind] of [...amounts, [values.total]]) {
        const cell = row.insertCell();
        cell.className = 'numeric';
        if (view && path && value != null) cell.append(select(number(value), path, year, kind));
        else cell.textContent = number(value);
      }
    }

    async function openBranch(path, key, display, refocus) {
      if (pending.has(key)) return;
      pending.add(key);
      display.setAttribute('aria-busy', 'true');
      try {
        if (!children.has(key)) {
          const params = getQuery();
          params.set('matrix', matrix);
          for (const item of path) params.append('path', item);
          const result = await drill(params);
          if (!active()) return;
          children.set(key, result.rows);
        }
        open.add(key);
        status.textContent = '';
        draw(refocus ? key : undefined);
      } catch (error) {
        open.delete(key);
        if (active() && error.name !== 'AbortError') status.textContent = 'No se pudo cargar el detalle. Intenta desplegar la fila de nuevo.';
      } finally {
        pending.delete(key);
        display.removeAttribute('aria-busy');
      }
    }

    function draw(focus) {
      head.replaceChildren();
      body.replaceChildren();
      foot.replaceChildren();
      const years = head.insertRow();
      const main = col(years, annual ? 'Unidad / vendedor / cliente' : 'Trimestre / mes / cliente', 1);
      main.rowSpan = byType ? 2 : 1;
      for (const {year, types} of data.columns) col(years, year, byType ? types.length + 1 : 1);
      const all = col(years, 'Total', 1);
      all.rowSpan = byType ? 2 : 1;
      if (byType) {
        const breaks = head.insertRow();
        for (const {types} of data.columns) {
          for (const type of types) col(breaks, caption(type), 1);
          col(breaks, 'Subtotal', 1);
        }
      }
      let found;
      function expand(rows, prefix = []) {
        for (const entry of rows) {
          const path = [...prefix, entry.name];
          const key = JSON.stringify(path);
          const visible = open.has(key);
          const label = labelFor(matrix, prefix.length, entry.name);
          const display = entry.expandable ? button((visible ? '−' : '+') + (view ? '' : ' ' + label),
            'general-unit-toggle') : label;
          if (entry.expandable) {
            display.setAttribute('aria-expanded', String(visible));
            display.setAttribute('aria-label', view ? (visible ? 'Contraer ' : 'Expandir ') + label : label);
            if (focus === key) found = display;
            display.onclick = () => {
              if (visible) {
                open.delete(key);
                draw(key);
                return;
              }
              openBranch(path, key, display, true);
            };
            if (visible && !children.has(key)) queueMicrotask(() => {
              if (active() && open.has(key)) openBranch(path, key, display, false);
            });
          }
          let name = display;
          if (view) {
            name = node('span', null, 'invoice-row-controls');
            if (entry.expandable) name.append(display);
            name.append(select(label, path));
          }
          bodyRow(body, name, entry.values, prefix.length, prefix.length ? 'general-seller-row' : 'general-unit-row', path);
          if (visible) expand(children.get(key) ?? [], path);
        }
      }
      expand(data.rows);
      bodyRow(foot, 'Total', data.total, 0, 'general-total');
      found?.focus({preventScroll: true});
    }
    const status = node('p', '', 'invoice-table-status');
    status.setAttribute('role', 'status');
    panel.append(status);
    typeToggle.onclick = () => {
      byType = !byType;
      if (view) view.state.byType = byType;
      typeToggle.textContent = byType ? 'Ocultar tipos' : 'Ver tipos';
      typeToggle.setAttribute('aria-pressed', String(byType));
      draw();
    };
    draw();
    return panel;
  }

  function barMark(amount, focus, highest, color, cross) {
    const bar = button(null, 'invoice-bar');
    bar.style.setProperty('--invoice-bar-size', 100 * amount / highest + '%');
    bar.style.setProperty('--invoice-series', color);
    if (cross) bar.classList.add('invoice-cross-bar');
    if (focus != null) {
      const fill = node('span', null, 'invoice-highlight');
      fill.setAttribute('aria-hidden', 'true');
      fill.style.setProperty('--invoice-highlight-size', 100 * focus / highest + '%');
      bar.append(fill);
    }
    return bar;
  }

  function sellerChart(data, picked, apply, view) {
    const id = (view?.prefix ?? 'invoice') + '-sellers-title';
    const panel = card('Documentos por vendedor y tipo', id);
    const legend = node('ul', null, 'general-chart-legend');
    const readout = node('p', '', 'general-chart-readout invoice-seller-detail');
    readout.setAttribute('aria-live', 'polite');
    const selection = node('div', null, 'invoice-chart-selection');
    const list = node('ul', null, 'invoice-sellers');
    const palette = new Map(data.types.map((key, i) => [key, colors[i % colors.length]]));
    const highlights = new Map(data.highlight?.map(row => [row.name, row]) ?? []);
    const highest = Math.max(1, ...data.rows.flatMap(row => Object.values(row.values)));
    for (const type of data.types) {
      const item = node('li', caption(type));
      const swatch = node('span', null, 'general-chart-swatch');
      swatch.style.setProperty('--series', palette.get(type));
      swatch.setAttribute('aria-hidden', 'true');
      item.prepend(swatch);
      legend.append(item);
    }
    const reset = button('Quitar selección', 'text-btn');
    reset.onclick = () => apply(null, null, id);
    reset.hidden = picked.seller === null;
    selection.append(node('span', picked.seller === null ? '' :
      caption(picked.seller) + (picked.type === null ? '' : ' · ' + caption(picked.type))), reset);
    panel.append(legend);
    if (!view) panel.append(selection);
    panel.append(readout, list);
    if (!data.rows.length) readout.textContent = 'Sin documentos para estos filtros.';

    const describe = (seller, type, amount, focus) => {
      readout.textContent = caption(seller) + (type === null ? '' : ' · ' + caption(type)) +
        ' · ' + number(amount) + ' documentos' + (focus == null ? '' : ' · Selección ' + number(focus));
    };
    for (const row of data.rows) {
      const item = node('li', null, 'invoice-seller');
      const seller = button(caption(row.name), 'text-btn invoice-seller-name');
      const sellerMark = {visual: 'seller', path: [row.name]};
      seller.setAttribute('aria-pressed', String(view ? view.picked(sellerMark) : picked.seller === row.name && picked.type === null));
      seller.onclick = event => view ? view.pick(sellerMark, event, id) : apply(row.name, null, id);
      seller.onfocus = () => describe(row.name, null, row.total, highlights.get(row.name)?.total);
      const barList = node('div', null, 'invoice-bar-list');
      for (const type of data.types) {
        const amount = row.values[type];
        if (amount === undefined) continue;
        const mark = {visual: 'seller', path: [row.name, type]};
        const current = view ? view.picked(mark) : picked.seller === row.name && picked.type === type;
        const focus = highlights.get(row.name)?.values[type];
        const muted = Boolean(data.highlight) || (view?.origin === 'seller' && !current &&
          !view.picked(sellerMark));
        const bar = barMark(amount, focus, highest, palette.get(type), muted);
        bar.title = caption(type) + ' · ' + number(amount) + (focus == null ? '' : ' · Selección ' + number(focus));
        bar.setAttribute('aria-label', caption(row.name) + ' · ' + bar.title);
        bar.setAttribute('aria-pressed', String(current));
        bar.onfocus = bar.onpointerenter = () => describe(row.name, type, amount, focus);
        bar.onclick = event => view ? view.pick(mark, event, id) : apply(row.name, type, id);
        barList.append(bar);
      }
      item.append(seller, barList, node('span', number(row.total), 'invoice-number'));
      list.append(item);
    }
    const first = data.rows[0];
    if (first) describe(first.name, null, first.total);
    return panel;
  }

  function monthChart(data, focus, view) {
    const id = view.prefix + '-months-title';
    const panel = card('Documentos por mes', id);
    const description = node('p', '', 'general-chart-readout invoice-seller-detail');
    description.setAttribute('aria-live', 'polite');
    const list = node('ul', null, 'invoice-sellers invoice-months');
    panel.append(description, list);
    const selection = new Map(focus?.map(row => [row.month, row.count]) ?? []);
    const highest = Math.max(1, ...data.map(row => row.count));
    if (!data.length) description.textContent = 'Sin documentos para estos filtros.';
    for (const {month: key, count} of data) {
      const label = labelFor('calendar', 1, key);
      const amount = selection.get(key);
      const mark = {visual: 'month', path: [key]};
      const current = view.picked(mark);
      const bar = barMark(count, amount, highest, 'var(--navy)', Boolean(focus) || (view.origin === 'month' && !current));
      const title = label + ' · ' + number(count) + ' documentos' + (amount == null ? '' : ' · Selección ' + number(amount));
      bar.title = title;
      bar.setAttribute('aria-label', title);
      bar.setAttribute('aria-pressed', String(current));
      bar.onfocus = bar.onpointerenter = () => { description.textContent = title; };
      bar.onclick = event => view.pick(mark, event, id);
      const row = node('li', null, 'invoice-seller');
      row.append(node('span', label), bar, node('span', number(count), 'invoice-number'));
      list.append(row);
    }
    if (data.length) description.textContent = list.querySelector('button').title;
    return panel;
  }

  function create(source, {budget = false} = {}) {
    const instance = source.comparatives_instance_id;
    const root = node('section', null, 'sales-invoices general-summary sales-inline-summary');
    const prefix = budget ? 'budget-invoice' : 'invoice';
    const optionsRoute = prefix + '-options';
    const countRoute = prefix + '-count';
    if (budget) root.classList.add('budget-invoice-view');
    root.hidden = true;
    const form = node('form', null, 'panel invoice-filters');
    const yearsField = node('fieldset', null, 'invoice-years');
    const checks = node('div', null, 'annual-years');
    yearsField.append(node('legend', 'Año', 'annual-filter-title'), checks);
    const label = node('label', 'Cliente', 'invoice-customer-label');
    const customers = node('select');
    label.append(customers);
    const actions = node('div', null, 'invoice-actions');
    const submit = node('button', 'Aplicar filtros', 'btn primary');
    submit.type = 'submit';
    const reset = button('Limpiar filtros', 'btn ghost');
    actions.append(submit, reset);
    form.append(yearsField, label, actions);
    const status = node('p', '', 'general-context');
    status.setAttribute('role', 'status');
    const visuals = node('div', null, 'invoice-visuals');
    root.append(form, status, visuals);
    const filterYears = [...new Set(source.periods.map(period => period.range_start.slice(0, 4)))].sort();
    const defaults = filterYears.slice(-3);
    let draft = defaults;
    let applied = {years: defaults, customer: null, seller: null, type: null};
    let render = null;
    let optionRequest = null;
    let viewRequest = null;
    let optionValues = [];
    let marks = [];
    const tables = new Map([['unit', {byType: true}], ['calendar', {byType: false}]]);

    function query(years, current) {
      const result = new URLSearchParams(years.map(year => ['year', year]));
      for (const field of ['customer', 'seller', 'type']) {
        if (current?.[field] != null) result.set(field, current[field]);
      }
      if (current && budget) for (const mark of marks) result.append('select', JSON.stringify(mark));
      return result;
    }

    async function get(endpoint, params, signal) {
      const response = await fetch('/api/v1/sales/' + endpoint + '?' + params,
        {cache: 'no-store', signal});
      const payload = await response.json();
      if (!response.ok || payload.instance_id !== instance || (budget && payload.view !== endpoint)) {
        throw new Error(payload.error?.message ?? 'La instancia de Ventas cambió. Recarga la página.');
      }
      return payload;
    }

    function chosenCustomer() {
      return customers.value === '' ? null : optionValues[Number(customers.value)];
    }

    function rebuildCustomers(choices, selected) {
      optionValues = choices;
      customers.replaceChildren();
      customers.add(new Option('Todos', ''));
      choices.forEach((name, index) => customers.add(new Option(caption(name), String(index))));
      customers.value = choices.includes(selected) ? String(choices.indexOf(selected)) : '';
    }

    async function loadOptions(selected) {
      optionRequest?.abort();
      const ctl = new AbortController();
      optionRequest = ctl;
      customers.disabled = submit.disabled = true;
      try {
        const options = await get(optionsRoute, query(draft), ctl.signal);
        if (ctl.signal.aborted) return;
        rebuildCustomers(options.customers, selected);
        customers.disabled = submit.disabled = false;
      } catch (error) {
        if (!ctl.signal.aborted) status.textContent = error.message;
      }
    }

    function paintYears() {
      for (const input of checks.querySelectorAll('input')) input.checked = draft.includes(input.value);
    }

    for (const year of filterYears) {
      const chip = node('label', null, 'invoice-year-chip');
      const input = node('input');
      input.type = 'checkbox';
      input.value = year;
      input.onchange = () => {
        const selected = [...checks.querySelectorAll('input:checked')].map(box => box.value);
        if (!selected.length) {
          input.checked = true;
          return;
        }
        draft = selected;
        loadOptions(chosenCustomer());
      };
      chip.append(input, node('span', year, 'annual-chip'));
      checks.append(chip);
    }

    function pick(mark, event, refocus) {
      const previous = marks[0]?.visual === mark.visual ? marks : [];
      const index = previous.findIndex(item => JSON.stringify(item) === JSON.stringify(mark));
      if (event.ctrlKey || event.metaKey) {
        marks = index < 0 ? [...previous, mark].slice(0, 48) : previous.filter((_, i) => i !== index);
      } else {
        marks = previous.length === 1 && index === 0 ? [] : [mark];
      }
      showReport(refocus);
    }

    function paint(data, ctl) {
      const cards = node('dl', null, 'sales-kpis general-kpis invoice-cards');
      for (const [key, title] of metrics) {
        const entry = node('div', null, 'sales-kpi');
        entry.append(node('dt', title), node('dd', number(data.cards[key]), 'sales-value'));
        cards.append(entry);
      }
      const grid = node('div', null, 'invoice-panels');
      const requestDrill = params => get(countRoute, params, ctl.signal);
      const stillActive = () => !ctl.signal.aborted;
      const currentQuery = () => query(applied.years, applied);
      const view = budget ? {prefix, pick, origin: marks[0]?.visual,
        picked: mark => marks.some(item => JSON.stringify(item) === JSON.stringify(mark))} : undefined;
      const table = name => displayTable(name, data[name], requestDrill, stillActive, currentQuery,
        view ? {...view, state: tables.get(name)} : undefined);
      const applySeller = (seller, type, refocus) => {
        const unchanged = applied.seller === seller && applied.type === type;
        applied = {...applied, seller: unchanged ? null : seller, type: unchanged ? null : type};
        showReport(refocus);
      };
      grid.append(table('unit'), sellerChart(data.chart, applied, applySeller, view), table('calendar'));
      if (view) grid.append(monthChart(data.monthly_chart, data.monthly_highlight, view));
      visuals.replaceChildren(cards);
      if (view && marks.length) {
        const actions = node('div', null, 'invoice-active-selection');
        const clear = button('Quitar selección', 'btn ghost');
        clear.onclick = () => { marks = []; showReport(); };
        actions.append(clear);
        visuals.append(actions);
      }
      visuals.append(grid);
    }

    async function showReport(refocus) {
      viewRequest?.abort();
      const ctl = new AbortController();
      viewRequest = ctl;
      status.textContent = 'Cargando el conteo de documentos…';
      visuals.setAttribute('aria-busy', 'true');
      visuals.inert = true;
      try {
        const data = await get(countRoute, query(applied.years, applied), ctl.signal);
        if (ctl.signal.aborted) return;
        render = data;
        status.textContent = data.from
          ? longDate.format(civil(data.from)) + ' a ' + longDate.format(civil(data.until)) +
            (budget ? '' : ' · Meses de demostración')
          : 'Sin documentos para esta selección.';
        paint(data, ctl);
      } catch (error) {
        if (ctl.signal.aborted) return;
        render = null;
        status.textContent = error.message;
        const retry = button('Volver a intentar', 'btn ghost');
        retry.onclick = () => showReport();
        visuals.replaceChildren(retry);
      } finally {
        if (!ctl.signal.aborted) {
          visuals.inert = false;
          visuals.removeAttribute('aria-busy');
          if (refocus) {
            const heading = root.querySelector('#' + refocus);
            if (heading) {
              heading.tabIndex = -1;
              heading.focus({preventScroll: true});
            }
          }
        }
      }
    }

    form.onsubmit = event => {
      event.preventDefault();
      applied = {years: draft, customer: chosenCustomer(), seller: null, type: null};
      marks = [];
      showReport();
    };
    reset.onclick = () => {
      draft = defaults;
      applied = {years: draft, customer: null, seller: null, type: null};
      marks = [];
      for (const [name, table] of tables) {
        table.byType = name === 'unit';
        table.open = undefined;
      }
      paintYears();
      loadOptions(null);
      showReport();
    };
    return {root, show(visible) {
      if (root.hidden === !visible) return;
      root.hidden = !visible;
      if (visible && !render) {
        paintYears();
        loadOptions(applied.customer);
        showReport();
      } else if (!visible && !render) {
        optionRequest?.abort();
        viewRequest?.abort();
      }
    }};
  }

  return {create};
})();
