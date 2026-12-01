'use strict';

window.pacificSalesAccountClients = (() => {
  const number = new Intl.NumberFormat('es-CO');
  const date = new Intl.DateTimeFormat('es-CO', {dateStyle: 'long', timeZone: 'UTC'});
  const showed = value => !value || value === '(Blank)' ? '(En blanco)' : value;
  const count = value => value == null ? '—' : number.format(value);
  const levels = [['country', 'País'], ['region', 'Departamento'], ['city', 'Ciudad']];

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
    const heading = node('h3', title);
    heading.id = id;
    card.setAttribute('aria-labelledby', id);
    card.append(heading);
    return card;
  }

  function geography(data, initialLevel, view, onLevel) {
    const card = panel('Clientes por ubicación', view.ids.geography);
    const label = node('label', 'Agrupar por', 'account-client-field');
    const level = node('select');
    for (const [key, name] of levels) level.add(new Option(name, key));
    level.value = initialLevel;
    label.append(level);
    card.append(label);
    const scroll = node('div', null, 'general-scroll annual-table-scroll account-client-table');
    scroll.tabIndex = 0;
    scroll.setAttribute('aria-label', 'Matriz de clientes por ubicación');
    scroll.setAttribute('role', 'region');
    const grid = node('table', null, 'sales-table general-matrix-table');
    scroll.append(grid);
    card.append(scroll);
    function draw() {
      onLevel(level.value);
      const table = data[level.value];
      const head = grid.createTHead();
      const foot = grid.createTFoot();
      const body = grid.tBodies[0] ?? grid.createTBody();
      head.replaceChildren();
      foot.replaceChildren();
      body.replaceChildren();
      const header = head.insertRow();
      for (const value of ['Vendedor de cuenta', ...table.columns.map(path => path.map(showed).join(' · ')), 'Total']) {
        const th = node('th', value);
        th.scope = 'col';
        header.append(th);
      }
      function row(dest, label, values, total, css, seller) {
        const tr = dest.insertRow();
        tr.className = css;
        const th = node('th');
        th.scope = 'row';
        th.append(label);
        tr.append(th);
        for (const [index, value] of [...table.columns.map((path, i) => values[i]), total].entries()) {
          const cell = tr.insertCell();
          cell.className = 'numeric';
          const location = table.columns[index];
          if (view.budget && location && value != null) {
            const pick = seller == null ? {visual: 'geography', location} : {visual: 'geography', seller, location};
            const detail = [seller == null ? 'Total' : showed(seller), ...location.map(showed)].join(' · ');
            cell.append(view.control(count(value), pick, detail + ' · ' + count(value) + ' clientes'));
          } else cell.textContent = count(value);
        }
      }
      for (const value of table.rows) {
        const control = view.control(showed(value.name), {visual: 'geography', seller: value.name});
        row(body, control, value.values, value.total, 'general-unit-row', value.name);
      }
      row(foot, 'Total', table.totals, table.total, 'general-total');
    }
    level.onchange = draw;
    draw();
    return card;
  }

  function directory(data, view) {
    const card = panel('Directorio por vendedor', view.ids.directory);
    const list = node('div', null, 'account-client-directory');
    for (const [i, row] of data.entries()) {
      const group = node('details');
      group.open = view.budget ? view.directoryOpen(row.name, i) : i === 0;
      const summary = node('summary', showed(row.name));
      const clients = node('ul');
      if (view.budget) {
        const select = node('li');
        select.append(view.control('Seleccionar vendedor', {visual: 'directory', seller: row.name},
          'Seleccionar vendedor ' + showed(row.name)));
        clients.append(select);
        group.ontoggle = () => view.toggleDirectory(row.name, group.open);
      }
      for (const client of row.customers) {
        const item = node('li');
        if (view.budget) item.append(view.control(showed(client), {visual: 'directory', seller: row.name, customer: client}));
        else item.textContent = showed(client);
        clients.append(item);
      }
      group.append(summary, clients);
      list.append(group);
    }
    if (!data.length) list.append(node('p', 'Sin clientes para estos filtros.', 'muted'));
    card.append(list);
    return card;
  }

  function chart(data, view) {
    const card = panel('Clientes por vendedor de cuenta', view.ids.chart);
    const detail = node('p', '', 'general-chart-readout');
    detail.setAttribute('aria-live', 'polite');
    const scroll = node('div', null, 'account-seller-plot-scroll');
    const columns = node('div', null, 'account-seller-plot');
    const max = Math.max(1, ...data.map(row => row.count));
    columns.style.setProperty('--account-seller-columns', Math.max(1, data.length));
    for (const row of data) {
      const item = button(null, 'account-seller-column');
      const baseLabel = showed(row.name) + ' · ' + count(row.count) + ' clientes';
      const label = row.highlight == null ? baseLabel : baseLabel + ' · Selección ' + count(row.highlight);
      item.setAttribute('aria-label', label);
      const pick = {visual: 'chart', seller: row.name};
      if (view.budget) item.setAttribute('aria-pressed', String(view.selected(pick)));
      const lane = node('span', null, 'account-seller-lane');
      const fill = node('span', null, 'account-seller-fill');
      fill.style.setProperty('--account-seller-height', 100 * row.count / max + '%');
      if (row.highlight != null) {
        fill.classList.add('account-seller-reference');
        const highlight = node('span', null, 'account-seller-highlight');
        highlight.style.height = 100 * row.highlight / row.count + '%';
        fill.append(highlight);
      }
      lane.append(fill);
      item.append(lane, node('span', showed(row.name), 'account-seller-label'));
      const read = () => detail.textContent = label;
      item.onfocus = item.onpointerenter = read;
      item.onclick = () => view.pick(pick);
      columns.append(item);
      if (!detail.textContent) read();
    }
    if (!data.length) detail.textContent = 'Sin clientes para estos filtros.';
    scroll.append(columns);
    card.append(detail, scroll);
    return card;
  }

  function customerPicker() {
    const field = node('fieldset', null, 'account-client-options');
    field.append(node('legend', 'Cliente', 'annual-filter-title'));
    const search = node('input');
    search.type = 'search';
    search.placeholder = 'Buscar cliente';
    search.setAttribute('aria-label', 'Buscar cliente');
    const list = node('div', null, 'account-client-checklist');
    const status = node('span', 'Todos', 'account-client-count');
    status.setAttribute('aria-live', 'polite');
    const reset = button('Quitar clientes seleccionados', 'text-btn');
    const more = button('Ver más clientes', 'text-btn');
    field.append(search, list, more, status, reset);
    const chosen = new Set();
    let options = [];
    let limit = 80;
    const searchKey = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es-CO');

    function sync() {
      const count = chosen.size;
      status.textContent = count ? number.format(count) + (count === 1 ? ' seleccionado' : ' seleccionados') : 'Todos';
      reset.hidden = count === 0;
    }

    function render() {
      const searchTerm = searchKey(search.value.trim());
      const matches = options.filter(option => option.search.includes(searchTerm));
      list.replaceChildren();
      for (const {value} of matches.slice(0, limit)) {
        const label = node('label');
        const input = node('input');
        input.type = 'checkbox';
        input.checked = chosen.has(value);
        input.onchange = () => {
          if (input.checked) chosen.add(value);
          else chosen.delete(value);
          sync();
        };
        label.append(input, node('span', showed(value)));
        list.append(label);
      }
      if (!matches.length) list.append(node('p', 'Sin coincidencias.', 'muted'));
      more.hidden = matches.length <= limit;
      sync();
    }

    search.oninput = () => { limit = 80; render(); };
    more.onclick = () => { limit += 80; render(); };
    reset.onclick = () => { chosen.clear(); render(); };
    return {field, values: () => [...chosen], setOptions(values) {
      options = values.map(value => ({value, search: searchKey(showed(value))}));
    }, restore(values) {
      chosen.clear();
      for (const value of values) chosen.add(value);
      search.value = '';
      limit = 80;
      render();
    }};
  }

  function create(source, budget = false) {
    const root = node('section', null, 'sales-account-clients general-summary sales-inline-summary');
    root.dataset.accountClients = budget ? 'presupuesto' : 'ventas';
    root.hidden = true;
    const suffix = budget ? '-presupuesto' : '';
    const ids = {geography: 'account-client-geography' + suffix, directory: 'account-client-directory' + suffix,
      chart: 'account-seller-chart' + suffix};
    const form = node('form', null, 'panel sales-inline-filters account-client-filters');
    const layout = node('div', null, 'sales-inline-filter-grid');
    const stateField = node('fieldset', null, 'account-client-states');
    stateField.append(node('legend', 'Estado', 'annual-filter-title'));
    const states = [];
    const picker = budget ? customerPicker() : null;
    const type = budget ? null : node('select');
    const customer = budget ? null : node('select');
    layout.append(stateField);
    if (picker) layout.append(picker.field);
    else {
      const typeLabel = node('label', 'Tipo de cliente', 'account-client-field');
      const custLabel = node('label', 'Cliente', 'account-client-field');
      typeLabel.append(type);
      custLabel.append(customer);
      layout.append(typeLabel, custLabel);
    }
    const actions = node('div', null, 'sales-inline-filter-actions');
    const submit = node('button', 'Aplicar filtros', 'btn primary');
    submit.type = 'submit';
    const reset = button('Limpiar filtros', 'btn ghost');
    actions.append(submit, reset);
    form.append(layout, actions);
    const context = node('p', null, 'general-context');
    const status = node('p', '', 'account-client-status');
    status.setAttribute('role', 'status');
    const canvas = node('div', null, 'account-client-content');
    root.append(form, context, status, canvas);
    const defaults = () => new URLSearchParams([['state', 'Activo']]);
    let selection = defaults();
    let choices;
    let requested;
    let level = 'region';
    let expandedDirectory = null;

    async function read(endpoint, params, signal) {
      const prefix = budget ? 'budget-' : '';
      const response = await fetch('/api/v1/sales/' + prefix + endpoint + (params?.size ? '?' + params : ''),
        {cache: 'no-store', signal});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? 'No se pudo consultar el maestro.');
      if (result.instance_id !== source.comparatives_instance_id || result.source !== 'demo_sample' || result.company !== 1) {
        throw new Error('Recarga la página para comprobar el origen de clientes.');
      }
      return result;
    }

    function setOptions(select, values, saved) {
      select.replaceChildren(new Option('Todos', '*'));
      for (const value of values) select.add(new Option(showed(value), value));
      select.value = values.includes(saved) ? saved : '*';
    }

    function allowedCustomers() {
      return type.value === '*' ? choices.options.customer : choices.customer_by_type[type.value] ?? [];
    }

    function sync() {
      states.forEach(input => { input.checked = selection.getAll('state').includes(input.value); });
      if (picker) picker.restore(selection.getAll('customer'));
      else {
        setOptions(type, choices.options.type, selection.get('type'));
        setOptions(customer, allowedCustomers(), selection.get('customer'));
      }
    }

    function pickSeller(value) {
      if (value === selection.get('seller')) selection.delete('seller');
      else selection.set('seller', value);
      refresh(ids.chart);
    }

    const view = {
      budget, ids,
      selected(target) { return selection.get('cross') === JSON.stringify(target); },
      pick(target) {
        if (!budget) return pickSeller(target.seller);
        if (view.selected(target)) selection.delete('cross');
        else selection.set('cross', JSON.stringify(target));
        refresh(ids[target.visual]);
      },
      control(text, target, label) {
        const control = button(text, 'text-btn');
        if (label) control.setAttribute('aria-label', label);
        if (budget) control.setAttribute('aria-pressed', String(view.selected(target)));
        control.onclick = () => view.pick(target);
        return control;
      },
      directoryOpen(name, index) { return expandedDirectory == null ? index === 0 : expandedDirectory.has(name); },
      toggleDirectory(name, open) {
        expandedDirectory ??= new Set();
        if (open) expandedDirectory.add(name);
        else expandedDirectory.delete(name);
      }
    };

    function selectedLabel(target) {
      const parts = [];
      if (Object.hasOwn(target, 'seller')) parts.push(showed(target.seller));
      if (Object.hasOwn(target, 'customer')) parts.push(showed(target.customer));
      if (target.location) parts.push(...target.location.map(showed));
      return parts.join(' · ');
    }

    function draw(info) {
      const cards = node('dl', null, 'sales-kpis general-kpis');
      for (const [key, label] of [['countries', 'Países'], ['cities', 'Ciudades'],
        ['sellers', 'Vendedores'], ['customers', 'Clientes']]) {
        const item = node('div', null, 'sales-kpi');
        item.append(node('dt', label), node('dd', count(info.cards[key]), 'sales-value'));
        cards.append(item);
      }
      const panelGroup = node('div', null, 'account-client-panels');
      const focus = node('div', null, 'account-client-selection');
      if (selection.has('seller')) {
        const clear = button('Quitar vendedor', 'text-btn');
        clear.onclick = () => pickSeller(selection.get('seller'));
        focus.append(node('strong', showed(selection.get('seller'))), clear);
      }
      if (selection.has('cross')) {
        const target = JSON.parse(selection.get('cross'));
        const clear = button('Quitar selección del visual', 'text-btn');
        clear.onclick = () => view.pick(target);
        focus.append(node('strong', selectedLabel(target)), clear);
      }
      const scrolling = budget ? ['.account-client-table', 'div.account-client-directory', '.account-seller-plot-scroll'] : [];
      const position = scrolling.map(selector => {
        const scroll = canvas.querySelector(selector);
        return scroll ? [scroll.scrollLeft, scroll.scrollTop] : null;
      });
      panelGroup.append(geography(info.geography, level, view, key => { level = key; }), directory(info.directory, view));
      canvas.replaceChildren(focus, cards, panelGroup, chart(info.sellers, view));
      for (const [index, selector] of scrolling.entries()) {
        if (position[index]) canvas.querySelector(selector).scrollTo(...position[index]);
      }
    }

    async function refresh(focus) {
      requested?.abort();
      const ctl = new AbortController();
      requested = ctl;
      status.textContent = 'Cargando clientes…';
      canvas.inert = true;
      canvas.setAttribute('aria-busy', 'true');
      try {
        if (!choices) {
          const data = await read('account-clients-options', null, ctl.signal);
          if (ctl.signal.aborted) return;
          choices = data;
          picker?.setOptions(data.options.customer);
          for (const value of data.options.state) {
            const label = node('label');
            const input = node('input');
            input.value = value;
            input.type = 'checkbox';
            states.push(input);
            label.append(input, node('span', showed(value)));
            stateField.append(label);
          }
          sync();
        }
        const info = await read('account-clients', selection, ctl.signal);
        if (ctl.signal.aborted) return;
        context.textContent = 'Clientes de demostración · ' + date.format(new Date(info.captured_on + 'T00:00:00Z')) +
          ' · ' + count(info.branch_count) + ' sucursales';
        status.textContent = '';
        draw(info);
      } catch (error) {
        if (ctl.signal.aborted) return;
        status.textContent = error.message;
        const retry = button('Volver a intentar', 'btn ghost');
        retry.onclick = () => refresh();
        canvas.replaceChildren(retry);
      } finally {
        if (!ctl.signal.aborted) {
          canvas.inert = false;
          canvas.removeAttribute('aria-busy');
          const target = focus && root.querySelector('#' + focus);
          if (target) {
            target.tabIndex = -1;
            target.focus({preventScroll: true});
          }
        }
      }
    }

    if (type) type.onchange = () => setOptions(customer, allowedCustomers(), customer.value);
    form.onsubmit = event => {
      event.preventDefault();
      if (!choices) return;
      selection = new URLSearchParams();
      for (const input of states) if (input.checked) selection.append('state', input.value);
      if (picker) {
        for (const value of picker.values()) selection.append('customer', value);
      } else {
        if (type.value !== '*') selection.set('type', type.value);
        if (customer.value !== '*') selection.set('customer', customer.value);
      }
      expandedDirectory = null;
      refresh();
    };
    reset.onclick = () => {
      selection = defaults();
      expandedDirectory = null;
      if (choices) sync();
      refresh();
    };
    return {root, show(visible) {
      if (root.hidden === !visible) return;
      root.hidden = !visible;
      if (visible && !canvas.children.length) refresh();
    }};
  }

  return {create};
})();
