'use strict';

window.pacificSalesPrevention = (() => {
  const whole = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 0});
  const decimal = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const moneyExact = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const dayFormat = new Intl.DateTimeFormat('es-CO', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC'});
  const monthFormat = new Intl.DateTimeFormat('es-CO', {month: 'long', timeZone: 'UTC'});
  const collator = new Intl.Collator('es-CO');
  const fields = [['unit', 'Unidad de negocio'], ['kind', 'Tipo de documento'], ['seller', 'Vendedor'],
    ['state', 'Estado'], ['city', 'Ciudad'], ['family', 'Familia']];
  const columns = [['name', 'Cliente'], ['last', 'Últ. pedido'], ['orders', 'Pedidos'], ['days', 'Días últ. pedido'],
    ['average', 'Media (días)'], ['lag', 'Desfase (días)'], ['sales', 'Ventas · COP']];
  const show = value => value === '' ? '(En blanco)' : value;
  const labelDate = value => value == null ? '—' : dayFormat.format(new Date(value));
  const number = (value, formatter = whole) => value == null ? '—' : formatter.format(value);
  const pageSize = 24;

  function element(tag, text, classes) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (classes) node.className = classes;
    return node;
  }

  function button(text, css) {
    const node = element('button', text, css);
    node.type = 'button';
    return node;
  }

  function box(label, key, value) {
    const wrapper = element('label');
    const input = element('input');
    input.type = 'checkbox';
    input.name = key;
    input.value = value;
    wrapper.append(input, document.createTextNode(label));
    return {wrapper, input};
  }

  function group(label) {
    const field = element('fieldset', null, 'prevention-filter');
    field.append(element('legend', label));
    return field;
  }

  function filterOptions(label, key, values) {
    const field = group(label);
    const options = element('div', null, 'prevention-choices');
    const checkboxes = values.map(value => box(show(value), key, value));
    if (['city', 'seller', 'family'].includes(key)) {
      const search = element('input');
      search.type = 'search';
      search.placeholder = 'Buscar ' + label.toLocaleLowerCase('es-CO');
      search.setAttribute('aria-label', search.placeholder);
      search.oninput = () => {
        const text = search.value.trim().toLocaleLowerCase('es-CO');
        for (const {wrapper} of checkboxes) {
          wrapper.hidden = !wrapper.textContent.toLocaleLowerCase('es-CO').includes(text);
        }
      };
      field.append(search);
    }
    options.append(...checkboxes.map(item => item.wrapper));
    field.append(options);
    return field;
  }

  function calendar(years) {
    const field = group('Fecha documental');
    const tree = element('div', null, 'prevention-calendar prevention-choices');
    const index = new Map();
    const chosen = new Set();
    const controls = [];

    function makeNode(token, label, children = []) {
      const leaves = children.length ? children.flatMap(child => child.leaves) : [token];
      const node = {token, label, children, leaves};
      index.set(token, node);
      return node;
    }

    const roots = years.map(year => {
      const quarters = Array.from({length: 4}, (_, q) => {
        const months = Array.from({length: 3}, (_, step) => {
          const m = q * 3 + step;
          const token = year + '-' + String(m + 1).padStart(2, '0');
          const length = new Date(Date.UTC(Number(year), m + 1, 0)).getUTCDate();
          const days = Array.from({length}, (_, i) => {
            const value = token + '-' + String(i + 1).padStart(2, '0');
            return makeNode(value, labelDate(value));
          });
          return makeNode(token, monthFormat.format(new Date(Date.UTC(Number(year), m, 1))), days);
        });
        return makeNode(year + '-Q' + (q + 1), 'Trimestre ' + (q + 1), months);
      });
      return makeNode(year, year, quarters);
    });

    function update() {
      for (const {input, node} of controls) {
        const count = node.leaves.filter(day => chosen.has(day)).length;
        input.checked = count === node.leaves.length;
        input.indeterminate = count > 0 && !input.checked;
      }
    }

    function render(node) {
      const {wrapper, input} = box(node.label, 'fecha', node.token);
      controls.push({input, node});
      input.onchange = () => {
        for (const day of node.leaves) {
          if (input.checked) chosen.add(day);
          else chosen.delete(day);
        }
        update();
      };
      if (!node.children.length) return wrapper;
      const branch = element('details');
      const disclosure = element('summary');
      disclosure.setAttribute('aria-label', 'Desplegar ' + node.label);
      disclosure.append(wrapper);
      branch.append(disclosure);
      branch.addEventListener('toggle', () => {
        if (branch.open && branch.children.length === 1) {
          const list = element('div', null, 'prevention-branch');
          list.append(...node.children.map(render));
          branch.append(list);
          update();
        }
      });
      return branch;
    }

    function selected(node) {
      if (node.leaves.every(day => chosen.has(day))) return [node.token];
      return node.children.flatMap(selected);
    }

    tree.append(...roots.map(render));
    field.append(tree);
    return {field, tokens: () => roots.flatMap(selected), reset(tokens) {
      chosen.clear();
      for (const token of tokens) for (const day of index.get(token).leaves) chosen.add(day);
      update();
    }};
  }

  function panel(title, id) {
    const card = element('section', null, 'panel quantity-card');
    const heading = element('h3', title);
    heading.id = id;
    card.setAttribute('aria-labelledby', id);
    card.append(heading);
    return card;
  }

  function create(source, {route = 'prevention', defaultDates = ['2026']} = {}) {
    const defaults = () => ({date: [...defaultDates], state: ['Activo']});
    const root = element('section', null, 'sales-prevention-view');
    root.hidden = true;
    const form = element('form', null, 'panel sales-inline-filters prevention-form');
    form.setAttribute('aria-label', 'Filtros de prevención');
    form.hidden = true;
    const context = element('p', null, 'general-context');
    const status = element('p', null, 'prevention-status');
    status.setAttribute('role', 'status');
    const panels = element('div', null, 'prevention-panels');
    panels.hidden = true;
    const main = panel('Actividad por cliente', route + '-summary');
    const detail = panel('Ventas por fecha y factura', route + '-detail');
    const frame = element('div', null, 'general-scroll annual-table-scroll prevention-table');
    frame.tabIndex = 0;
    frame.setAttribute('role', 'region');
    frame.setAttribute('aria-label', 'Actividad y desfase de clientes');
    const table = element('table', null, 'sales-table general-matrix-table');
    const sortRow = table.createTHead().insertRow();
    const body = table.createTBody();
    const foot = table.createTFoot();
    const paginator = element('div', null, 'prevention-pagination');
    const previous = button('Anterior', 'btn ghost');
    const next = button('Siguiente', 'btn ghost');
    const position = element('span');
    position.setAttribute('aria-live', 'polite');
    paginator.append(previous, position, next);
    frame.append(table);
    main.append(frame, paginator);
    const focus = element('div', null, 'prevention-focus');
    const list = element('div', null, 'prevention-documents');
    list.tabIndex = 0;
    list.setAttribute('role', 'region');
    list.setAttribute('aria-label', 'Detalle de fechas, facturas y artículos');
    detail.append(focus, list);
    panels.append(main, detail);
    root.append(form, context, status, panels);

    let filters = defaults();
    let results;
    let calendarFilter;
    let sortKey = 'orders';
    let direction = -1;
    let page = 0;
    let mainRequest;
    let detailRequest;
    let scale = 1;
    const focused = new Set();

    const headers = columns.map(([key, title]) => {
      const cell = element('th');
      cell.scope = 'col';
      const control = button(title, 'text-btn');
      control.onclick = () => {
        direction = sortKey === key ? -direction : (key === 'name' ? 1 : -1);
        sortKey = key;
        page = 0;
        drawRows();
      };
      cell.append(control);
      sortRow.append(cell);
      return [key, cell];
    });

    function markFocus() {
      for (const control of body.querySelectorAll('button[data-client]')) {
        const active = focused.has(control.dataset.client);
        control.setAttribute('aria-pressed', String(active));
        control.closest('tr').classList.toggle('is-current', active);
      }
    }

    function putRow(target, item, total = false) {
      const row = target.insertRow();
      row.className = total ? 'general-total' : 'prevention-client-row';
      const name = element('th');
      name.scope = 'row';
      if (total) name.textContent = 'Total';
      else {
        const control = button(show(item.name), 'text-btn');
        control.dataset.client = item.name;
        control.onclick = () => {
          if (focused.has(item.name)) focused.delete(item.name);
          else focused.add(item.name);
          markFocus();
          drawDetail();
        };
        name.append(control);
      }
      row.append(name);
      [labelDate(item.last), number(item.orders), number(item.days), number(item.average, decimal),
       number(item.lag, decimal), number(item.sales)].forEach((text, column) => {
        const cell = row.insertCell();
        cell.className = 'numeric';
        if (column === 4 && item.lag != null && !total) {
          const bar = element('span', null, 'prevention-lag-bar');
          const positive = item.lag > 0;
          const width = Math.abs(item.lag) / scale * 49;
          cell.classList.add('prevention-lag', positive ? 'is-late' : 'is-within');
          bar.style.setProperty('--lag-start', (positive ? 50 : 50 - width) + '%');
          bar.style.setProperty('--lag-width', width + '%');
          bar.setAttribute('aria-hidden', 'true');
          cell.append(bar);
        }
        cell.append(element('span', text));
        if (column === 5 && item.sales != null) cell.title = number(item.sales, moneyExact) + ' COP';
      });
    }

    function drawRows() {
      const ordered = [...results.customers];
      if (sortKey !== 'orders' || direction !== -1) {
        ordered.sort((a, b) => {
          const x = a[sortKey], y = b[sortKey];
          if (sortKey === 'name' || sortKey === 'last') return direction * collator.compare(x, y);
          return direction * (Number(x) - Number(y));
        });
      }
      for (const [key, cell] of headers) {
        if (key === sortKey) cell.setAttribute('aria-sort', direction === -1 ? 'descending' : 'ascending');
        else cell.removeAttribute('aria-sort');
      }
      const start = page * pageSize;
      const visible = ordered.slice(start, start + pageSize);
      body.replaceChildren();
      foot.replaceChildren();
      visible.forEach(item => putRow(body, item));
      putRow(foot, results.total, true);
      if (!visible.length) {
        const empty = body.insertRow().insertCell();
        empty.colSpan = columns.length;
        empty.textContent = 'Sin pedidos para estos filtros.';
      }
      markFocus();
      frame.scrollTop = 0;
      position.textContent = visible.length ? `${start + 1}–${start + visible.length} de ${whole.format(ordered.length)} clientes` : '0 clientes';
      previous.disabled = page === 0;
      next.disabled = start + visible.length >= ordered.length;
    }

    previous.onclick = () => { page -= 1; drawRows(); };
    next.onclick = () => { page += 1; drawRows(); };

    async function read(kind, selection, signal) {
      const params = new URLSearchParams();
      for (const [key, chosen] of Object.entries(selection)) for (const value of chosen) params.append(key, value);
      const response = await fetch('/api/v1/sales/' + kind + '?' + params, {signal});
      const data = await response.json();
      if (!response.ok || data.instance_id !== source.comparatives_instance_id) {
        throw new Error(data.error?.message ?? 'La referencia del informe cambió. Recarga la página.');
      }
      return data;
    }

    function detailRow(label, amount, className) {
      const row = element('div', null, 'prevention-detail-line ' + (className ?? ''));
      const value = element('span', number(amount));
      if (amount != null) value.title = number(amount, moneyExact) + ' COP';
      row.append(element('span', label), value);
      return row;
    }

    function expandable(label, row, fetchChildren) {
      const branch = element('details');
      const summary = element('summary');
      summary.append(detailRow(label, row.sales));
      branch.append(summary);
      branch.addEventListener('toggle', async () => {
        if (!branch.open || branch.children.length > 1) return;
        const slot = element('div', 'Consultando…', 'prevention-doc-children');
        branch.append(slot);
        try { slot.replaceChildren(...await fetchChildren()); }
        catch (error) { if (error.name !== 'AbortError') slot.textContent = error.message; }
      });
      return branch;
    }

    async function drawDetail() {
      detailRequest?.abort();
      detailRequest = new AbortController();
      const signal = detailRequest.signal;
      const selection = {...filters, customer: [...focused]};
      focus.replaceChildren();
      if (focused.size) {
        const clear = button('Quitar selección', 'text-btn');
        clear.onclick = () => { focused.clear(); markFocus(); drawDetail(); };
        focus.append(element('strong', focused.size === 1 ? show(selection.customer[0]) : focused.size + ' clientes'), clear);
      }
      list.replaceChildren(element('p', 'Consultando detalle…', 'muted'));
      const get = additional => read(route + '-detail', {...selection, ...additional}, signal);
      try {
        const data = await get({});
        if (signal.aborted) return;
        const days = data.rows.map(day => expandable(labelDate(day.name), day, async () => {
          const invoices = await get({day: [day.name]});
          return invoices.rows.map(invoice => expandable(show(invoice.name), invoice, async () => {
            const items = await get({day: [day.name], document: [invoice.name]});
            return items.rows.map(item => detailRow(show(item.name), item.sales, 'prevention-item'));
          }));
        }));
        list.replaceChildren(...days);
        if (days.length) {
          days[0].open = true;
          list.append(detailRow('Total', data.total, 'prevention-detail-total'));
        } else list.append(element('p', 'Sin facturas para estos filtros.', 'muted'));
        list.scrollTop = 0;
      } catch (error) { if (!signal.aborted) list.textContent = error.message; }
    }

    function initializeForm(data) {
      calendarFilter = calendar(data.years);
      const controls = element('div', null, 'prevention-filters');
      controls.append(calendarFilter.field, ...fields.map(([key, title]) => filterOptions(title, key, data.options[key])));
      const actions = element('div', null, 'sales-inline-filter-actions');
      const submit = button('Aplicar filtros', 'btn primary');
      submit.type = 'submit';
      const reset = button('Limpiar filtros', 'btn ghost');
      reset.onclick = () => {
        const initial = defaults();
        form.reset();
        for (const search of form.querySelectorAll('input[type="search"]')) search.dispatchEvent(new Event('input'));
        setChecks(initial);
        load(initial);
      };
      actions.append(submit, reset);
      form.append(controls, actions);
      form.hidden = false;
      setChecks(filters);
    }

    function setChecks(selection) {
      calendarFilter.reset(selection.date);
      for (const input of form.querySelectorAll('input[type=checkbox]')) {
        if (input.name !== 'fecha') input.checked = (selection[input.name] ?? []).includes(input.value);
      }
    }

    form.onsubmit = event => {
      event.preventDefault();
      const formData = new FormData(form);
      const selection = Object.fromEntries(fields.map(([key]) => [key, formData.getAll(key)]));
      selection.date = calendarFilter.tokens();
      load(selection);
    };

    async function load(selection) {
      mainRequest?.abort();
      mainRequest = new AbortController();
      const signal = mainRequest.signal;
      status.textContent = 'Consultando actividad…';
      form.setAttribute('aria-busy', 'true');
      try {
        const data = await read(route, selection, signal);
        if (signal.aborted) return;
        filters = selection;
        results = data;
        scale = Math.max(1, ...data.customers.map(item => Math.abs(item.lag)));
        if (!calendarFilter) initializeForm(data);
        const coverage = [...new Set([data.from, data.until])].filter(Boolean).map(labelDate).join(' al ') || 'Sin pedidos en el período';
        const cutoff = data.supplement_in_selection ? ` · Noviembre desde Power BI hasta ${labelDate(data.retained_cutoff)}` : '';
        context.textContent = `${coverage} · Referencia ${labelDate(data.reference)}${cutoff}`;
        page = 0;
        focused.clear();
        panels.hidden = false;
        drawRows();
        drawDetail();
        status.textContent = '';
      } catch (error) { if (!signal.aborted) status.textContent = error.message; }
      finally { if (!signal.aborted) form.removeAttribute('aria-busy'); }
    }

    return {root, show(active) {
      root.hidden = !active;
      if (active && !results) load(filters);
    }};
  }

  return {create};
})();
