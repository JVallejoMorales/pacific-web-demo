'use strict';

window.pacificSalesReceivables = (() => {
  const currency = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 2, minimumFractionDigits: 2});
  const compact = new Intl.NumberFormat('es-CO', {notation: 'compact', maximumFractionDigits: 1});
  const integer = new Intl.NumberFormat('es-CO');
  const percent = new Intl.NumberFormat('es-CO', {style: 'percent', maximumFractionDigits: 1});
  const precisePercent = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const day = new Intl.DateTimeFormat('es-CO', {dateStyle: 'short', timeZone: 'UTC'});
  const longDay = new Intl.DateTimeFormat('es-CO', {dateStyle: 'long', timeZone: 'UTC'});
  const ages = ['0. Corriente', '1-30', '31-60', '61-90', '91 o más'];
  const colors = ['var(--navy)', 'var(--teal)', '#6385a7', '#cf8b62', 'var(--orange)'];
  const money = number => number == null ? '—' : currency.format(number);
  const shown = value => value === '' ? '(En blanco)' : value;
  const date = value => value ? day.format(new Date(value + 'T00:00:00Z')) : '—';

  function element(tag, text, css) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (css) node.className = css;
    return node;
  }

  function button(text, css) {
    const node = element('button', text, css);
    node.type = 'button';
    return node;
  }

  function panel(title, id) {
    const card = element('section', null, 'panel quantity-card general-chart-card');
    const label = element('h3', title);
    label.id = id;
    card.append(label);
    card.setAttribute('aria-labelledby', id);
    return card;
  }

  function table(card, names, label) {
    const scroll = element('div', null, 'general-scroll annual-table-scroll cartera-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', label);
    const grid = element('table', null, 'sales-table general-matrix-table');
    const cells = grid.createTHead().insertRow();
    for (const name of names) {
      const th = element('th', name);
      th.scope = 'col';
      cells.append(th);
    }
    scroll.append(grid);
    card.append(scroll);
    return grid;
  }

  function cellRow(body, label, values, css) {
    const row = body.insertRow();
    row.className = css;
    const th = element('th');
    th.scope = 'row';
    th.append(label);
    row.append(th);
    for (const value of values) {
      const cell = row.insertCell();
      cell.className = 'numeric';
      cell.append(value);
    }
    return row;
  }

  function balances(data, columns = ages) {
    return [...columns.map(age => money(data.ages[age])), money(data.balance)];
  }

  function selectable(label, checked, choose, name = label) {
    const control = button(label, 'cartera-select-value');
    control.setAttribute('aria-label', name);
    control.setAttribute('aria-pressed', String(checked));
    control.onclick = choose;
    return control;
  }

  function matrix(info, request, current, layout) {
    const card = panel('Cartera por vendedor, cliente y sucursal', layout.id('matriz'));
    const columns = layout.ages;
    if (layout.finance) {
      const label = element('label', 'Nivel inicial de filas', 'cartera-chart-selector');
      const level = element('select');
      level.add(new Option('Cliente', 'customer'));
      level.add(new Option('Vendedor de cuenta', 'seller'));
      level.value = layout.root;
      level.onchange = () => layout.setRoot(level.value);
      label.append(level);
      card.append(label);
    }
    const firstColumn = layout.finance ? (layout.root === 'customer' ? 'Cliente' : 'Vendedor de cuenta') : 'Vendedor / cliente / sucursal';
    const grid = table(card, [firstColumn, ...columns, 'Total'], 'Matriz de cartera por edad');
    const body = grid.createTBody();
    cellRow(grid.createTFoot(), 'Total', balances(info.matrix_total ?? info.summary, columns), 'general-total');
    const status = element('p', '', 'cartera-detail-status');
    status.setAttribute('role', 'status');
    card.append(status);

    function insert(rows, parent = [], after = null, ancestor = []) {
      let last = after;
      for (const row of rows) {
        const path = [...parent, row.label];
        const pathKey = JSON.stringify(path);
        const depth = parent.length + (layout.root === 'customer' ? 1 : 0);
        const label = depth === 4 || depth === 5 ? date(row.label) :
          depth === 6 ? integer.format(row.label) + ' días' : shown(row.label);
        let trigger;
        if (row.expandable) {
          trigger = button(layout.finance ? '+' : '+ ' + label, 'general-unit-toggle');
          trigger.setAttribute('aria-expanded', 'false');
          trigger.setAttribute('aria-label', layout.finance ? 'Desplegar ' + label : label);
        }
        const target = age => ({visual: 'matrix', path, age});
        const values = balances(row, columns);
        let rowHeading = trigger ?? label;
        if (layout.finance) {
          rowHeading = element('span', null, 'cartera-row-actions');
          if (trigger) rowHeading.append(trigger);
          rowHeading.append(selectable(label, layout.isPicked(target(null)), () => layout.pick(target(null))));
          columns.forEach((age, index) => {
            if (row.ages[age] != null) values[index] = selectable(values[index], layout.isPicked(target(age)),
              () => layout.pick(target(age)), shown(row.label) + ' · ' + age);
          });
        }
        const tr = cellRow(body, rowHeading, values, parent.length ? 'general-seller-row' : 'general-unit-row');
        if (last) last.after(tr);
        last = tr;
        tr.style.setProperty('--cartera-level', parent.length);
        tr.carteraAncestors = ancestor;
        if (!trigger) continue;
        let details;
        async function toggle() {
          if (trigger.getAttribute('aria-expanded') === 'true') {
            for (const child of [...body.rows]) {
              if (child.carteraAncestors.includes(pathKey)) child.remove();
            }
            trigger.textContent = layout.finance ? '+' : '+ ' + label;
            trigger.setAttribute('aria-expanded', 'false');
            layout.expanded.delete(pathKey);
            return;
          }
          if (trigger.getAttribute('aria-busy') === 'true') return;
          trigger.setAttribute('aria-busy', 'true');
          try {
            details ??= (await request('path', path)).rows;
            if (!current() || !tr.isConnected) return;
            insert(details, path, tr, [...ancestor, pathKey]);
            trigger.textContent = layout.finance ? '−' : '− ' + label;
            trigger.setAttribute('aria-expanded', 'true');
            if (layout.finance) layout.expanded.add(pathKey);
            status.textContent = '';
          } catch (error) {
            if (current()) status.textContent = error.message;
          } finally {
            trigger.removeAttribute('aria-busy');
          }
        }
        trigger.onclick = toggle;
        if (layout.finance && layout.expanded.has(pathKey)) void toggle();
      }
    }
    insert(info.matrix);
    return card;
  }

  function documents(info, request, current, layout) {
    const card = panel('Documentos por vencimiento', layout.id('documentos'));
    const grid = table(card, ['Documento', 'Días', 'Saldo (COP)', 'Fecha', 'Vencimiento'], 'Tabla de documentos de cartera');
    const body = grid.createTBody();
    if (info.document_total) {
      cellRow(grid.createTFoot(), 'Total', [info.document_total.days == null ? '—' : integer.format(info.document_total.days),
        money(info.document_total.balance), '', ''], 'general-total');
    }
    const status = element('span', null, 'cartera-document-position');
    status.setAttribute('role', 'status');
    const previous = button('Anterior', 'btn ghost');
    const next = button('Siguiente', 'btn ghost');
    const pager = element('div', null, 'cartera-pager');
    pager.append(status, previous, next);
    card.append(pager);
    let currentPage;
    function render(data) {
      currentPage = data.page;
      body.replaceChildren();
      for (const row of data.documents) {
        const target = {visual: 'documents', path: [row.document, row.opened, row.due]};
        const label = layout.finance ? selectable(row.document, layout.isPicked(target), () => layout.pick(target)) : row.document;
        cellRow(body, label, [integer.format(row.days), money(row.balance), date(row.opened), date(row.due)], '');
      }
      const first = data.document_count ? (data.page - 1) * data.page_size + 1 : 0;
      status.textContent = data.document_count
        ? integer.format(first) + '–' + integer.format(first + data.documents.length - 1) + ' de ' + integer.format(data.document_count)
        : 'Sin documentos';
      previous.disabled = data.page <= 1;
      next.disabled = data.page * data.page_size >= data.document_count;
    }
    async function advance(delta) {
      previous.disabled = next.disabled = true;
      try {
        const data = await request('page', [currentPage + delta]);
        if (current()) render(data);
      } catch (error) {
        if (current()) {
          status.textContent = error.message;
          previous.disabled = currentPage <= 1;
          next.disabled = false;
        }
      }
    }
    previous.onclick = () => advance(-1);
    next.onclick = () => advance(1);
    render(info);
    return card;
  }

  function distribution(info, apply, selected, layout) {
    const id = layout.id('edad');
    const card = panel('Saldo por edad', id);
    const label = element('label', 'Vendedor de cuenta', 'cartera-chart-selector');
    const sellers = element('select');
    const keys = Object.keys(info.by_seller);
    sellers.add(new Option('Todos', ''));
    keys.forEach((name, i) => sellers.add(new Option(shown(name), String(i))));
    if (keys.includes(layout.chartSeller)) sellers.value = String(keys.indexOf(layout.chartSeller));
    label.append(sellers);
    const output = element('div');
    card.append(label, output);
    function draw() {
      const seller = sellers.value === '' ? null : keys[Number(sellers.value)];
      const totals = seller === null ? info.summary : info.by_seller[seller];
      const highlight = seller === null ? info.highlight : info.highlight_by_seller?.[seller];
      const data = ages.map((name, i) => ({name, value: totals.ages[name], color: colors[i]}));
      const positive = data.reduce((sum, item) => sum + Math.max(0, Number(item.value)), 0);
      const legend = element('ul', null, 'general-seller-legend');
      const readout = element('p', '', 'general-chart-readout cartera-readout');
      readout.setAttribute('aria-live', 'polite');
      const segments = [];
      let where = 0;
      for (const item of data) {
        const amount = Number(item.value);
        const portion = amount > 0 ? amount / positive : 0;
        const displayName = item.name === ages[0] ? 'Corriente' : item.name;
        const show = () => {
          readout.textContent = displayName + ' · ' + money(item.value) + ' COP' +
            (portion > 0 ? ' · ' + percent.format(portion) : '');
          if (info.highlight) readout.textContent += ' · Selección ' + money(highlight?.ages[item.name]) + ' COP';
        };
        if (amount > 0) {
          const end = where + 100 * portion;
          if (info.highlight) {
            const width = Math.min(1, Math.max(0, Number(highlight?.ages[item.name] ?? 0) / amount));
            const marked = where + (end - where) * width;
            if (marked > where) segments.push(item.color + ' ' + where + '% ' + marked + '%');
            if (marked < end) segments.push('color-mix(in srgb, ' + item.color + ' 24%, white) ' + marked + '% ' + end + '%');
          } else segments.push(item.color + ' ' + where + '% ' + end + '%');
          where = end;
        }
        if (item.value == null) continue;
        const row = element('li');
        const choice = button(null, 'general-seller-key');
        const swatch = element('span', null, 'general-chart-swatch');
        swatch.style.setProperty('--series', item.color);
        swatch.setAttribute('aria-hidden', 'true');
        choice.append(swatch, element('span', displayName), element('span', money(item.value), 'cartera-numeric'));
        const scope = {visual: 'dona', path: seller === null ? [] : [seller], age: item.name};
        choice.setAttribute('aria-pressed', String(layout.finance ? layout.isPicked(scope) : selected.includes(item.name)));
        choice.onfocus = choice.onpointerenter = show;
        choice.onclick = () => layout.finance ? layout.pick(scope, id) : apply('age', item.name, id);
        row.append(choice);
        legend.append(row);
        if (!readout.textContent) show();
      }
      const chart = element('div', null, 'cartera-age-chart');
      const read = element('div');
      read.append(readout, legend);
      const circle = element('div', null, 'cartera-ring');
      circle.style.background = segments.length ? 'conic-gradient(' + segments.join(',') + ')' : 'var(--bg)';
      const center = element('div', null, 'cartera-ring-center');
      center.append(element('span', 'Saldo neto · COP'), element('strong', totals.balance == null ? '—' : compact.format(totals.balance)));
      circle.title = money(totals.balance) + ' COP';
      circle.append(center);
      chart.append(read, circle);
      output.replaceChildren(chart);
      if (!legend.children.length) readout.textContent = 'Sin saldo para esta selección.';
      if (data.some(item => Number(item.value) < 0)) {
        output.append(element('p', 'La dona representa los saldos positivos. El saldo neto incluye los negativos.', 'general-chart-note'));
      }
    }
    sellers.onchange = () => {
      if (layout.finance) layout.setChartSeller(sellers.value === '' ? null : keys[Number(sellers.value)]);
      draw();
    };
    draw();
    return card;
  }

  function top(info, apply, selected, layout) {
    const id = layout.id('top');
    const card = panel('Top 10 de cartera', id);
    const list = element('ul', null, 'cartera-top');
    const detail = element('p', '', 'general-chart-readout cartera-readout');
    detail.setAttribute('aria-live', 'polite');
    const values = info.top.map(row => Number(row.balance));
    const max = Math.max(0, ...values);
    const min = Math.min(0, ...values);
    const axis = -100 * min / (max - min || 1);
    for (const row of info.top) {
      const amount = Number(row.balance);
      const item = element('li');
      const choice = button(null, 'cartera-top-row');
      const track = element('span', null, 'cartera-top-track');
      track.setAttribute('aria-hidden', 'true');
      const bar = element('span', null, 'cartera-top-fill');
      const width = 100 * Math.abs(amount) / (max - min || 1);
      bar.style.setProperty('--cartera-bar-size', width + '%');
      bar.style.setProperty('--cartera-bar-start', (axis - (amount < 0 ? width : 0)) + '%');
      bar.toggleAttribute('data-negative', amount < 0);
      if (Object.hasOwn(row, 'highlight')) {
        bar.classList.add('is-dimmed');
        if (row.highlight != null && amount) {
          const highlight = element('span', null, 'cartera-bar-selection');
          highlight.style.width = Math.min(100, 100 * Math.abs(Number(row.highlight) / amount)) + '%';
          bar.append(highlight);
        }
      }
      track.style.setProperty('--cartera-axis', axis + '%');
      track.append(bar);
      choice.append(element('span', shown(row.name)), track, element('strong', money(row.balance), 'cartera-numeric'));
      const scope = {visual: 'top', path: [row.name]};
      choice.setAttribute('aria-pressed', String(layout.finance ? layout.isPicked(scope) : selected.includes(row.name)));
      const read = () => detail.textContent = shown(row.name) + ' · ' + money(row.balance) + ' COP' +
        (Object.hasOwn(row, 'highlight') ? ' · Selección ' + money(row.highlight) + ' COP' : '');
      choice.onfocus = choice.onpointerenter = read;
      choice.onclick = () => layout.finance ? layout.pick(scope, id) : apply('customer', row.name, id);
      if (!detail.textContent) read();
      item.append(choice);
      list.append(item);
    }
    if (!info.top.length) detail.textContent = 'Sin saldo para esta selección.';
    card.append(detail, list);
    return card;
  }

  function choices(name, label, values, multiple, handler) {
    if (!multiple) {
      const field = element('label', label, 'cartera-filter');
      const select = element('select');
      select.name = name;
      select.add(new Option('Todos', '*'));
      for (const value of values) select.add(new Option(shown(value), value));
      field.append(select);
      return field;
    }
    const menu = element('details', null, 'cartera-filter cartera-multi');
    const caption = element('summary', label);
    const count = element('span', 'Todos');
    caption.append(count);
    const list = element('div', null, 'cartera-checkboxes');
    for (const value of values) {
      const field = element('label');
      const input = element('input');
      input.type = 'checkbox';
      input.name = name;
      input.value = value;
      input.onchange = handler;
      field.append(input, element('span', value === ages[0] ? 'Corriente' : shown(value)));
      list.append(field);
    }
    menu.append(caption, list);
    menu.sync = () => {
      const checked = list.querySelectorAll('input:checked').length;
      count.textContent = checked ? integer.format(checked) + ' seleccionados' : 'Todos';
    };
    return menu;
  }

  function customerSegments(groups, handler) {
    const menu = element('details', null, 'cartera-filter cartera-multi cartera-segment');
    const caption = element('summary', 'Tipo de cliente');
    const count = element('span', 'Todos');
    caption.append(count);
    const list = element('div', null, 'cartera-checkboxes');
    const search = element('input');
    search.type = 'search';
    search.placeholder = 'Buscar tipo o cliente';
    search.setAttribute('aria-label', search.placeholder);
    list.append(search);
    function option(path) {
      const field = element('label');
      const input = element('input');
      input.type = 'checkbox';
      input.name = 'segment';
      input.value = JSON.stringify(path);
      field.append(input, element('span', shown(path.at(-1))));
      return {field, input};
    }
    const entries = groups.map(({group, customers}) => {
      const section = element('details', null, 'cartera-segment-group');
      const summary = element('summary', 'Ver ' + shown(group));
      const parent = option([group]);
      const members = customers.map(name => option([group, name]));
      section.append(summary, ...members.map(member => member.field));
      const block = element('div');
      block.append(parent.field, section);
      list.append(block);
      parent.input.onchange = () => {
        if (parent.input.checked) for (const {input} of members) input.checked = false;
        handler();
      };
      for (const {input} of members) input.onchange = handler;
      return {group, section, block, parent, members};
    });
    search.oninput = () => {
      const query = search.value.trim().toLocaleLowerCase('es-CO');
      for (const entry of entries) {
        const groupMatches = shown(entry.group).toLocaleLowerCase('es-CO').includes(query);
        for (const member of entry.members) {
          member.field.hidden = !groupMatches && !member.field.textContent.toLocaleLowerCase('es-CO').includes(query);
        }
        entry.block.hidden = !groupMatches && entry.members.every(member => member.field.hidden);
        if (query && !entry.block.hidden && !groupMatches) entry.section.open = true;
      }
    };
    menu.append(caption, list);
    menu.sync = () => {
      for (const {parent, members} of entries) {
        parent.input.indeterminate = !parent.input.checked && members.some(member => member.input.checked);
        for (const {input} of members) input.disabled = parent.input.checked;
      }
      const selected = list.querySelectorAll('input:checked').length;
      count.textContent = selected ? integer.format(selected) + ' seleccionados' : 'Todos';
    };
    return menu;
  }

  function create(source, kind = 'ventas') {
    const finance = kind !== 'ventas';
    const budget = kind === 'budget-age';
    const isSummary = kind === 'summary';
    const view = budget ? 'age' : kind;
    const prefix = budget ? 'budget-' : finance ? 'finance-' : '';
    const id = name => finance ? 'cartera-' + kind + '-' + name : 'cartera-' + name;
    const root = element('section', null, 'sales-receivables general-summary sales-inline-summary');
    root.dataset.cartera = kind;
    root.hidden = true;
    const form = element('form', null, 'panel sales-inline-filters cartera-filters');
    const filters = element('div', null, 'sales-inline-filter-grid');
    const actions = element('div', null, 'sales-inline-filter-actions');
    const submit = element('button', 'Aplicar filtros', 'btn primary');
    submit.type = 'submit';
    const reset = button('Limpiar filtros', 'btn ghost');
    const clearPick = button('Quitar selección del visual', 'btn ghost');
    clearPick.hidden = true;
    actions.append(submit, reset, clearPick);
    form.append(filters, actions);
    const context = element('p', '', 'general-context');
    const status = element('p', '', 'cartera-detail-status');
    status.setAttribute('role', 'status');
    const content = element('div', null, 'cartera-content');
    root.append(form, context, status, content);
    let selected = new URLSearchParams();
    let rowRoot = finance ? 'customer' : 'seller';
    let chartSeller = null;
    let crossSelection = null;
    let ageColumns = ages;
    const expanded = new Set();
    let rendering;
    let initialized = false;

    async function read(endpoint, params, signal) {
      const values = new URLSearchParams(params ?? '');
      if (finance) values.set('view', view);
      const query = values.size ? '?' + values : '';
      const response = await fetch('/api/v1/sales/' + prefix + endpoint + query, {cache: 'no-store', signal});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message ?? 'No se pudo consultar cartera.');
      if (data.instance_id !== source.comparatives_instance_id || data.source !== 'demo_sample' ||
          (finance && data.view !== view)) {
        throw new Error('Recarga la página para verificar el origen de cartera.');
      }
      return data;
    }

    function sync() {
      for (const item of filters.querySelectorAll('.cartera-multi')) item.sync();
    }

    function restoreInputs() {
      for (const input of filters.querySelectorAll('[name]')) {
        if (input.type === 'checkbox') input.checked = selected.getAll(input.name).includes(input.value);
        else input.value = selected.get(input.name) ?? input.defaultValue ?? '*';
      }
      sync();
    }

    function setup(data) {
      const rangeFields = [
        ['from', 'Vencimiento desde', 'date'], ['until', 'Vencimiento hasta', 'date'],
        ['balance_min', 'Saldo mínimo (COP)', 'number'], ['balance_max', 'Saldo máximo (COP)', 'number'],
        ['credit_min', 'Cupo mínimo (COP)', 'number'], ['credit_max', 'Cupo máximo (COP)', 'number'],
      ];
      for (const [name, label, type] of isSummary ? [] : rangeFields) {
        const field = element('label', label, 'cartera-filter');
        const input = element('input');
        input.type = type;
        input.name = name;
        if (type === 'number') input.step = '0.0001';
        input.defaultValue = data.bounds[name];
        field.append(input);
        filters.append(field);
      }
      const ageFields = [
        ['age', 'Edad de cartera', true], ['terms', 'Condición de pago', false], ['customer', 'Cliente', false],
        ['seller', 'Vendedor de cuenta', true], ['city', 'Ciudad', true], ['type', 'Tipo de documento', true],
        ['unit', 'Unidad de negocio', true],
      ];
      const summaryFields = [['unit', 'Unidad de negocio', true], ['seller', 'Vendedor de cuenta', false],
        ['segment'], ['age', 'Edad de cartera', true], ['type', 'Tipo de documento', true],
        ['terms', 'Condición de pago', false], ['city', 'Ciudad', false]];
      for (const [key, label, multi] of isSummary ? summaryFields : ageFields) {
        filters.append(key === 'segment' ? customerSegments(data.segments, sync) : choices(key, label, data.options[key], multi, sync));
      }
      ageColumns = data.options.age;
    }

    function draw(data, controller) {
      const cards = element('dl', null, 'sales-kpis general-kpis cartera-indicators');
      if (isSummary) cards.classList.add('cartera-summary-indicators');
      const totals = isSummary
        ? [['balance', 'Saldo total (COP)'], ['current', 'Saldo corriente (COP)', 'current_ratio'],
          ['late', 'Saldo vencido (COP)', 'late_ratio'], ['credit', 'Cupo de crédito (COP)'], ['available', 'Cupo disponible (COP)']]
        : [['balance', 'Saldo (COP)'], ['credit', 'Cupo de crédito (COP)'], ['available', 'Cupo disponible (COP)']];
      for (const [key, label, ratio] of totals) {
        const card = element('div', null, 'sales-kpi');
        card.append(element('dt', label), element('dd', money(data.cards[key]), 'sales-value'));
        if (ratio) {
          const value = data.cards[ratio];
          const badge = element('dd', value == null ? '—' : precisePercent.format(value), 'cartera-percent');
          badge.setAttribute('aria-label', (key === 'current' ? 'Porcentaje corriente' : 'Porcentaje vencido') +
            ' ' + (value == null ? 'sin base' : precisePercent.format(value)));
          badge.title = 'Porcentaje en los datos de demostración';
          card.append(badge);
        }
        cards.append(card);
      }
      const panels = [];
      if (finance) {
        const selection = element('dl', null, 'cartera-context-grid');
        for (const [label, value] of [['Cliente', data.client ?? 'Todos los clientes'], ['Ciudad', data.city ?? 'Todas las ciudades']]) {
          const cell = element('div');
          cell.append(element('dt', label), element('dd', value === '' ? '(En blanco)' : value));
          selection.append(cell);
        }
        panels.push(selection);
      }
      panels.push(cards);
      const layout = {id, finance, root: rowRoot, ages: ageColumns, chartSeller, expanded,
        isPicked: target => crossSelection != null && JSON.stringify(crossSelection) === JSON.stringify(target),
        pick, setRoot(value) {
          rowRoot = value;
          if (crossSelection?.visual === 'matrix') crossSelection = null;
          expanded.clear();
          refresh(id('matriz'));
        }, setChartSeller(value) { chartSeller = value; }};
      if (!isSummary) {
        const charts = element('div', null, 'cartera-charts');
        charts.append(distribution(data, cross, selected.getAll('age'), layout), top(data, cross, selected.getAll('customer'), layout));
        panels.push(charts);
      }
      const request = (key, values) => {
        const params = activeParams();
        for (const value of values) params.append(key, value);
        return read('receivables', params, controller.signal);
      };
      const current = () => !controller.signal.aborted;
      content.replaceChildren(...panels, matrix(data, request, current, layout), documents(data, request, current, layout));
    }

    function activeParams() {
      const params = new URLSearchParams(selected);
      if (finance) params.set('root', rowRoot);
      if (crossSelection) params.set('cross', JSON.stringify(crossSelection));
      return params;
    }

    function pick(target, focus = id(target.visual === 'matrix' ? 'matriz' : 'documentos')) {
      const key = JSON.stringify(target);
      crossSelection = crossSelection != null && JSON.stringify(crossSelection) === key ? null : target;
      refresh(focus);
    }

    async function refresh(focus) {
      rendering?.abort();
      const ctl = new AbortController();
      rendering = ctl;
      content.inert = true;
      content.setAttribute('aria-busy', 'true');
      status.textContent = 'Cargando cartera…';
      try {
        if (!initialized) {
          const options = await read('receivables-options', null, ctl.signal);
          if (ctl.signal.aborted) return;
          setup(options);
          initialized = true;
        }
        const data = await read('receivables', activeParams(), ctl.signal);
        if (ctl.signal.aborted) return;
        const cutoff = longDay.format(new Date(data.cutoff + 'T00:00:00Z'));
        const dateContext = budget
          ? 'Datos de demostración del ' + longDay.format(new Date(data.refreshed + 'T00:00:00Z')) + ' · Mora al ' + cutoff
          : 'Corte de demostración · ' + cutoff;
        context.textContent = dateContext +
          ' · ' + integer.format(data.count) + (data.count === 1 ? ' cuota abierta' : ' cuotas abiertas');
        if (isSummary) context.textContent += ' · Fecha del ejemplo ' + data.refreshed.slice(11);
        status.textContent = '';
        clearPick.hidden = crossSelection === null;
        draw(data, ctl);
      } catch (error) {
        if (ctl.signal.aborted) return;
        status.textContent = error.message;
        const retry = button('Volver a intentar', 'btn ghost');
        retry.onclick = () => refresh();
        content.replaceChildren(retry);
      } finally {
        if (!ctl.signal.aborted) {
          content.inert = false;
          content.removeAttribute('aria-busy');
          const target = focus && root.querySelector('#' + focus);
          if (target) {
            target.tabIndex = -1;
            target.focus({preventScroll: true});
          }
        }
      }
    }

    function cross(key, value, focus) {
      const current = selected.getAll(key);
      selected.delete(key);
      if (!current.includes(value)) selected.append(key, value);
      restoreInputs();
      refresh(focus);
    }

    form.onsubmit = event => {
      event.preventDefault();
      if (!initialized) return;
      selected = new URLSearchParams();
      for (const [key, value] of new FormData(form)) {
        const single = form.elements.namedItem(key);
        if (value === '*' || (value === '' && single instanceof HTMLInputElement && single.type !== 'checkbox')) continue;
        selected.append(key, value);
      }
      for (const item of filters.querySelectorAll('details')) item.open = false;
      crossSelection = null;
      expanded.clear();
      sync();
      refresh();
    };
    reset.onclick = () => {
      selected = new URLSearchParams();
      crossSelection = null;
      expanded.clear();
      restoreInputs();
      refresh();
    };
    clearPick.onclick = () => {
      crossSelection = null;
      refresh();
    };
    return {root, show(visible) {
      if (root.hidden === !visible) return;
      root.hidden = !visible;
      if (visible && !content.children.length) refresh();
    }};
  }

  return {create};
})();
