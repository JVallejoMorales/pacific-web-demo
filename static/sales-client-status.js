'use strict';

window.pacificSalesClientStatus = (() => {
  const format = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 0});
  const exact = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const calendar = new Intl.DateTimeFormat('es-CO', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC'});
  const date = iso => calendar.format(new Date(iso));
  const money = value => value == null ? '—' : format.format(value);
  const label = value => value === '' ? '(En blanco)' : value;
  const clientFields = [['unit','Unidad de negocio'], ['city','Ciudad'], ['document_type','Tipo de documento'],
    ['seller','Vendedor de cuenta'], ['status','Estado']];
  const productFields = [['family','Familia'], ['unit','Unidad de negocio'], ['item','Artículo'],
    ['document_type','Tipo de documento'], ['seller','Vendedor de cuenta'], ['city','Ciudad'], ['status','Estado']];
  const collator = new Intl.Collator('es-CO', {numeric: true, sensitivity: 'base'});
  const titles = ['Ventas 0–30 días', 'Ventas 30–60 días', 'Ventas 60–90 días'];
  const pageSize = 24;

  function node(tag, text, css) {
    const element = document.createElement(tag);
    if (text != null) element.textContent = text;
    if (css) element.className = css;
    return element;
  }

  function button(text, css) {
    const element = node('button', text, css);
    element.type = 'button';
    return element;
  }

  function group(title) {
    const field = node('fieldset', null, 'client-state-field');
    field.append(node('legend', title));
    return field;
  }

  function option(value, name, text = label(value)) {
    const wrapper = node('label');
    const input = node('input'); input.type = 'checkbox'; input.name = name; input.value = value;
    wrapper.append(input, document.createTextNode(text));
    return {wrapper, input};
  }

  function search(title, update) {
    const field = node('input'); field.type = 'search'; field.placeholder = 'Buscar ' + title.toLocaleLowerCase('es-CO');
    field.setAttribute('aria-label', field.placeholder);
    field.oninput = () => update(field.value.trim().toLocaleLowerCase('es-CO'));
    return field;
  }

  function choices(key, title, values, searchable = false) {
    const field = group(title);
    const list = node('div', null, 'client-state-options');
    const rows = values.map(value => option(value, key).wrapper);
    if (searchable || ['city','seller','family','item','product','warehouse'].includes(key)) field.append(search(title, term => {
      rows.forEach(row => { row.hidden = !row.textContent.toLocaleLowerCase('es-CO').includes(term); });
    }));
    list.append(...rows); field.append(list);
    return field;
  }

  function accounts(groups, title = 'Cliente', {
    picksByType = new Map(), expanded = new Set(), preserveClientPicks = false
  } = {}) {
    const field = group(title);
    const selected = new Map(groups.map(({type, names}) => {
      const picks = picksByType.get(type);
      return [type, new Set(picks?.has(null) ? names : names.filter(name => picks?.has(name)))];
    }));
    const selectedUnits = preserveClientPicks
      ? new Set([...picksByType].filter(([, picks]) => picks.has(null)).map(([type]) => type))
      : null;
    const wholeGroup = (type, names) => selectedUnits
      ? selectedUnits.has(type) : selected.get(type).size === names.length;
    const list = node('div', null, 'client-state-options client-state-directory');
    let term = '';
    const tree = groups.map(({type, names}) => {
      const branch = node('details');
      const summary = node('summary'); summary.setAttribute('aria-label', 'Desplegar ' + label(type));
      const parent = option(type, 'party-group');
      const body = node('div', null, 'client-state-names');
      const picks = selected.get(type);
      const children = [];
      function update() {
        parent.input.checked = wholeGroup(type, names);
        parent.input.indeterminate = Boolean(picks.size && !parent.input.checked);
        const typeMatch = label(type).toLocaleLowerCase('es-CO').includes(term);
        for (const child of children) {
          child.input.checked = picks.has(child.input.value);
          child.wrapper.hidden = !typeMatch && !child.wrapper.textContent.toLocaleLowerCase('es-CO').includes(term);
        }
      }
      parent.input.onchange = () => {
        picks.clear();
        if (parent.input.checked) {
          selectedUnits?.add(type);
          names.forEach(name => picks.add(name));
        } else {
          selectedUnits?.delete(type);
        }
        update();
      };
      branch.addEventListener('toggle', () => {
        if (!branch.open || children.length) return;
        for (const name of names) {
          const child = option(name, 'party-name');
          child.input.onchange = () => {
            selectedUnits?.delete(type);
            if (child.input.checked) picks.add(name);
            else picks.delete(name);
            update();
          };
          children.push(child);
          body.append(child.wrapper);
        }
        update();
      });
      summary.append(parent.wrapper); branch.append(summary, body); list.append(branch);
      update();
      branch.open = expanded.has(type);
      return {type, names, branch, update};
    });
    field.append(search('cliente', value => {
      term = value;
      for (const entry of tree) {
        const match = label(entry.type).toLocaleLowerCase('es-CO').includes(term);
        const clientMatch = entry.names.some(name => label(name).toLocaleLowerCase('es-CO').includes(term));
        entry.branch.hidden = !match && !clientMatch;
        if (term && !match && clientMatch) entry.branch.open = true;
        entry.update();
      }
    }), list);
    return {field, values() {
      return tree.flatMap(({type, names}) => {
        const group = selected.get(type);
        return wholeGroup(type, names) ? [JSON.stringify([type, null])] : [...group].map(name => JSON.stringify([type, name]));
      });
    }, reset() {
      term = '';
      selectedUnits?.clear();
      for (const entry of tree) {
        selected.get(entry.type).clear(); entry.branch.hidden = false; entry.update();
      }
    }};
  }

  function panel(title, id) {
    const card = node('section', null, 'panel quantity-card');
    const heading = node('h3', title); heading.id = id;
    card.setAttribute('aria-labelledby', id); card.append(heading);
    return card;
  }

  function tableSetup(title) {
    const scroll = node('div', null, 'general-scroll annual-table-scroll client-state-table');
    scroll.tabIndex = 0; scroll.setAttribute('role', 'region'); scroll.setAttribute('aria-label', title);
    const table = node('table', null, 'sales-table general-matrix-table'); scroll.append(table);
    return {scroll, head: table.createTHead().insertRow(), body: table.createTBody(), foot: table.createTFoot()};
  }

  function heading(row, label) { const cell = node('th', label); cell.scope = 'col'; row.append(cell); return cell; }
  function item(target, title, values, css) {
    const row = target.insertRow();
    row.className = css;
    const name = node('th'); name.scope = 'row'; name.append(title); row.append(name);
    values.forEach(value => { row.insertCell().append(value); });
    return row;
  }

  function create(source, products = false, route = null, {separateStatusSelections = false} = {}) {
    const entity = products ? 'Producto' : 'Cliente';
    const entities = products ? 'productos' : 'clientes';
    const view = products ? 'Estado de Productos' : 'Estado de clientes';
    const endpoint = route ?? (products ? 'product-status' : 'client-status');
    const prefix = route ?? (products ? 'product-state' : 'client-state');
    const fields = products ? productFields : clientFields;
    const root = node('section', null, 'sales-client-status' + (products ? ' sales-product-status' : '')); root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters client-state-filters'); form.hidden = true;
    form.setAttribute('aria-label', 'Filtros de ' + view);
    const meta = node('p', null, 'general-context');
    const notice = node('p', null, 'client-state-notice'); notice.setAttribute('role', 'status');
    const focused = node('div', null, 'client-state-focus');
    const panels = node('div', null, 'client-state-panels'); panels.hidden = true;
    const details = panel('Ventas por ' + entity.toLowerCase(), prefix + '-sales');
    const status = panel((products ? 'Productos' : 'Clientes') + ' por estado', prefix + '-count');
    const chart = panel('Distribución por estado', prefix + '-chart');
    const apart = node('div', null, 'client-state-aside'); apart.append(status, chart);
    panels.append(details, apart);
    root.append(form, meta, notice, focused, panels);
    const sales = tableSetup('Ventas en tres ventanas');
    const counts = tableSetup('Recuento por estado');
    heading(counts.head, 'Estado'); heading(counts.head, products ? 'Productos' : 'Clientes');
    const caret = node('div', null, 'client-state-pagination');
    const previous = button('Anterior', 'btn ghost'), next = button('Siguiente', 'btn ghost');
    const pages = node('span'); pages.setAttribute('aria-live', 'polite'); caret.append(previous, pages, next);
    details.append(sales.scroll, caret);
    status.append(counts.scroll);
    const plot = node('div', null, 'client-state-bars-scroll'); plot.tabIndex = 0;
    plot.setAttribute('role', 'region'); plot.setAttribute('aria-label', 'Columnas de ' + entities + ' por estado');
    chart.append(plot);

    let filters = {};
    let data;
    let directory;
    const defaultSort = products ? 'status' : 2;
    const defaultDirection = products ? 1 : -1;
    let page = 0, sort = defaultSort, direction = defaultDirection;
    let focusStatus, focusItem, focusCaption, focusOrigin;
    let request;
    const sortable = [];

    function sortHeading(title, key, order) {
      const cell = heading(sales.head, null);
      const choose = button(title, 'text-btn');
      choose.onclick = () => { direction = sort === key ? -direction : order; sort = key; page = 0; drawSales(); };
      cell.append(choose);
      sortable.push({cell, key});
      return cell;
    }

    if (products) {
      sortHeading(entity, 'name', 1);
      sortHeading('Código', 'code', 1);
    } else heading(sales.head, entity);
    const measures = titles.map((title, index) => sortHeading(title, index, -1));
    if (products) sortHeading('Estado', 'status', 1);
    else heading(sales.head, 'Estado');

    function focusOnStatus(value, origin) {
      const selected = focusStatus === value && (!separateStatusSelections || focusOrigin === origin);
      if (selected) load(filters);
      else load(filters, value, undefined, origin);
    }

    function controls() {
      const cells = node('div', null, 'client-state-filter-grid');
      for (const [key, title] of fields) {
        if (!products && key === 'document_type') {
          directory = accounts(data.directory);
          cells.append(directory.field);
        }
        cells.append(choices(key, title, data.options[key]));
      }
      const actions = node('div', null, 'sales-inline-filter-actions');
      const apply = button('Aplicar filtros', 'btn primary'); apply.type = 'submit';
      const reset = button('Limpiar filtros', 'btn ghost');
      reset.onclick = () => {
        form.reset();
        form.querySelectorAll('input[type=search]').forEach(input => input.oninput());
        directory?.reset();
        load({});
      };
      actions.append(apply, reset); form.append(cells, actions); form.hidden = false;
    }

    function drawSales() {
      const rows = [...data.rows];
      if (sort !== defaultSort || direction !== defaultDirection) {
        const compare = typeof sort === 'number'
          ? (a, b) => Number(a.sales[sort]) - Number(b.sales[sort])
          : (a, b) => collator.compare(a[sort], b[sort]);
        rows.sort((a, b) => direction * compare(a, b));
      }
      const offset = page * pageSize, visible = rows.slice(offset, offset + pageSize);
      sales.body.replaceChildren(); sales.foot.replaceChildren();
      measures.forEach((cell, index) => { cell.title = data.windows[index].map(date).join(' al '); });
      for (const {cell, key} of sortable) {
        if (key === sort) cell.setAttribute('aria-sort', direction === -1 ? 'descending' : 'ascending');
        else cell.removeAttribute('aria-sort');
      }
      for (const row of visible) {
        const key = products ? row.code : row.name;
        const selected = focusItem === key;
        const choose = button(label(row.name), 'text-btn');
        choose.setAttribute('aria-pressed', String(selected));
        choose.onclick = () => {
          focusCaption = row.name;
          load(filters, products || separateStatusSelections ? undefined : focusStatus, selected ? undefined : key);
        };
        const values = [...row.sales.map(money), label(row.status)];
        if (products) values.unshift(row.code);
        const record = item(sales.body, choose, values, selected ? 'is-current' : '');
        const start = products ? 2 : 1;
        row.sales.forEach((value, index) => { if (value !== null) record.cells[index + start].title = exact.format(value) + ' COP'; });
      }
      const totals = [...data.totals.map(money), ''];
      if (products) totals.unshift('');
      item(sales.foot, 'Total', totals, 'general-total');
      if (!visible.length) {
        const empty = sales.body.insertRow().insertCell(); empty.colSpan = sales.head.cells.length;
        empty.textContent = 'Sin ventas en estas ventanas.';
      }
      previous.disabled = page === 0; next.disabled = offset + visible.length >= rows.length;
      pages.textContent = visible.length ? `${offset + 1}–${offset + visible.length} de ${format.format(rows.length)} ${entities}` : '0 ' + entities;
      sales.scroll.scrollTop = 0;
    }

    function drawStatus() {
      counts.body.replaceChildren(); counts.foot.replaceChildren(); plot.replaceChildren();
      const fromChart = separateStatusSelections && focusOrigin === 'chart';
      const fromCount = separateStatusSelections && focusOrigin === 'count';
      const shownCounts = fromChart ? data.counts.filter(row => row.name === focusStatus) : data.counts;
      for (const row of shownCounts) {
        const choose = button(label(row.name), 'text-btn');
        const selected = !fromChart && focusStatus === row.name;
        choose.onclick = () => focusOnStatus(row.name, 'count');
        choose.setAttribute('aria-pressed', String(selected));
        item(counts.body, choose, [format.format(row.count)], selected ? 'is-current' : '');
      }
      const total = fromChart ? shownCounts.reduce((sum, row) => sum + row.count, 0)
        : products ? data.total_products : data.total_customers;
      item(counts.foot, 'Total', [products && !total ? '—' : format.format(total)], 'general-total');
      if (!data.chart.length) {
        plot.append(node('p', 'Sin ' + entities + ' para estos filtros.', 'muted'));
        return;
      }
      const bars = node('div', null, 'client-state-bars');
      bars.style.setProperty('--categories', String(data.chart.length));
      const maximum = Math.max(...data.chart.map(row => row.count));
      const highlighting = fromCount || ((products || separateStatusSelections) && focusItem !== undefined);
      for (const row of data.chart) {
        const bar = button(null, 'client-state-bar');
        const highlight = fromCount ? (row.name === focusStatus ? row.count : 0) : row.highlight;
        const extra = highlighting ? `, ${format.format(highlight)} ${highlight === 1 ? 'seleccionado' : 'seleccionados'}` : '';
        bar.setAttribute('aria-label', `${label(row.name)}, ${format.format(row.count)} ${entities}${extra}`);
        bar.setAttribute('aria-pressed', String(!fromCount && focusStatus === row.name));
        bar.classList.toggle('is-dimmed', !fromCount && ((focusStatus !== undefined && focusStatus !== row.name) ||
          (!products && !separateStatusSelections && focusItem !== undefined && !row.highlight)));
        const track = node('span', null, 'client-state-track');
        const column = node('span', null, 'client-state-column');
        column.style.setProperty('--count-height', row.count / maximum * 100 + '%');
        const count = node('span', format.format(products || separateStatusSelections || focusItem === undefined
          ? row.count : row.highlight), 'client-state-bar-label');
        track.append(column);
        if (highlighting) {
          track.style.position = 'relative';
          column.classList.add('product-state-context-column');
          if (!separateStatusSelections || highlight > 0) {
            const selected = node('span', null, 'client-state-column product-state-selected-column');
            selected.style.setProperty('--count-height', highlight / maximum * 100 + '%');
            if (separateStatusSelections) selected.style.minHeight = '1px';
            track.append(selected);
          }
        }
        bar.append(count, track, node('span', label(row.name)));
        bar.onclick = () => focusOnStatus(row.name, 'chart');
        bars.append(bar);
      }
      plot.append(bars);
    }

    previous.onclick = () => { page -= 1; drawSales(); };
    next.onclick = () => { page += 1; drawSales(); };
    form.onsubmit = event => {
      event.preventDefault();
      const values = new FormData(form);
      const selection = Object.fromEntries(fields.map(([key]) => [key, values.getAll(key)]));
      if (directory) selection.party = directory.values();
      load(selection, products ? focusStatus : undefined, products ? focusItem : undefined);
    };

    async function load(selection, state, selectedItem, origin) {
      request?.abort(); request = new AbortController(); const signal = request.signal;
      const params = new URLSearchParams();
      for (const [key, values] of Object.entries(selection)) for (const value of values) params.append(key, value);
      if (state !== undefined) params.set('focus_status', state);
      if (selectedItem !== undefined) params.set(products ? 'focus_code' : 'focus_name', selectedItem);
      notice.textContent = 'Consultando ' + view + '…';
      try {
        const response = await fetch('/api/v1/sales/' + endpoint + '?' + params, {signal});
        const result = await response.json();
        if (signal.aborted) return;
        if (!response.ok || result.instance_id !== source.comparatives_instance_id) throw new Error(result.error?.message ?? 'Recarga para verificar el corte.');
        const resetPage = selection !== filters || state !== focusStatus ||
          (separateStatusSelections && origin !== focusOrigin);
        data = result; filters = selection; focusStatus = state; focusItem = selectedItem; focusOrigin = origin;
        if (form.hidden) controls();
        if (resetPage) page = 0;
        meta.textContent = data.data_through
          ? 'Ventanas al ' + date(data.cutoff) + ' · Ventas hasta ' + date(data.data_through)
          : 'Datos de demostración · ' + date(data.cutoff) +
            (products ? ' · Referencia de ventanas ' + date(data.reference) + ' UTC' : '');
        if (data.count_scope === 'historical') meta.append(' · Recuento histórico por descripción');
        panels.hidden = false; focused.replaceChildren();
        if (state !== undefined || selectedItem !== undefined) {
          const clear = button('Quitar selección', 'text-btn'); clear.onclick = () => load(filters);
          focused.append(node('strong', label(selectedItem === undefined ? state : focusCaption)), clear);
        }
        drawSales(); drawStatus(); notice.textContent = '';
      } catch (error) { if (!signal.aborted) notice.textContent = error.message; }
    }

    return {root, show(active) { root.hidden = !active; if (active && !data) load(filters); }};
  }

  return {create, components: {node, button, group, choices, accounts, panel, tableSetup, heading, item}};
})();
