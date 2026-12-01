'use strict';

window.pacificSalesFamily = (() => {
  const decimal = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const exact = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const pct = new Intl.NumberFormat('es-CO', {style: 'percent', maximumFractionDigits: 2, minimumFractionDigits: 2});
  const month = new Intl.DateTimeFormat('es-CO', {month: 'long', year: 'numeric', timeZone: 'UTC'});
  const monthLabel = period => month.format(new Date(period + '-01T00:00:00Z'));
  const label = value => value || '(En blanco)';
  const amount = value => value === null ? '—' : decimal.format(Number(value));
  const ratio = value => value === null ? '—' : pct.format(Number(value));

  function node(tag, text, classes) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    if (classes) item.className = classes;
    return item;
  }

  function insertRow(section, name, values, style) {
    const row = section.insertRow();
    row.className = style;
    const key = node('th');
    key.scope = 'row';
    key.append(name);
    row.append(key);
    for (const field of ['prior', 'sales', 'quantity', 'margin']) {
      const value = values[field];
      const format = field === 'margin' ? pct : decimal;
      const cell = row.insertCell();
      cell.textContent = value === null ? '—' : format.format(Number(value));
      if (value !== null && field !== 'margin') cell.title = exact.format(Number(value));
    }
  }

  function matrix(data, expanded) {
    const card = node('section', undefined, 'panel quantity-card');
    const heading = node('h3', 'Ventas por familia y artículo');
    heading.id = 'salesFamilyMatrix';
    card.setAttribute('aria-labelledby', heading.id);
    const current = monthLabel(data.scope.period);
    const comparison = data.comparison_scope ? 'Comparativo ' + monthLabel(data.comparison_scope.period) :
      'Sin comparativo publicado';
    card.append(heading, node('p', [current, comparison, 'Importes en COP'].join(' · '), 'muted quantity-description'));
    if (!data.families.length) {
      card.append(node('p', 'Sin ventas con los filtros aplicados.', 'muted quantity-empty'));
      return card;
    }
    const region = node('div', undefined, 'sales-report-scroll general-scroll quantity-matrix-scroll');
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', 'Matriz de ventas por familia y artículo');
    region.tabIndex = 0;
    const table = node('table', undefined, 'sales-table sales-report-table general-matrix-table quantity-matrix-table');
    const header = table.createTHead().insertRow();
    for (const text of ['Familia / Artículo', 'Ventas LY', 'Ventas', 'Qty', 'Margen']) {
      const cell = node('th', text);
      cell.scope = 'col';
      if (text === 'Qty') cell.setAttribute('aria-label', 'Cantidad neta (Qty)');
      header.append(cell);
    }
    for (const [index, family] of data.families.entries()) {
      const subtotal = table.createTBody();
      const children = table.createTBody();
      children.id = 'salesFamilyArticles-' + index;
      const toggle = node('button', undefined, 'general-unit-toggle');
      toggle.type = 'button';
      toggle.setAttribute('aria-controls', children.id);
      const marker = node('span', '+', 'general-unit-marker');
      marker.setAttribute('aria-hidden', 'true');
      toggle.append(marker, label(family.name));
      insertRow(subtotal, toggle, family, 'general-subtotal');
      for (const item of family.articles) insertRow(children, label(item.name), item, 'general-seller-row');
      function show(open) {
        children.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        marker.textContent = open ? '−' : '+';
      }
      show(expanded.has(family.name) || Object.hasOwn(data.filters, 'product'));
      toggle.addEventListener('click', () => {
        const open = children.hidden;
        if (open) expanded.add(family.name);
        else expanded.delete(family.name);
        show(open);
      });
    }
    insertRow(table.createTFoot(), 'Total', data.total, 'general-total');
    region.append(table);
    card.append(region, node('p', 'Qty suma las cantidades en las unidades de origen, como en Power BI.',
      'muted quantity-matrix-note'));
    return card;
  }

  function bindFamily(selects, links) {
    const family = selects.get('family');
    const product = selects.get('product');
    if (!family || !product) return;
    function narrow() {
      const selected = family.value ? JSON.parse(family.value) : null;
      const allowed = selected === null ? null : new Set(links[selected] ?? []);
      for (const option of product.options) {
        option.hidden = option.disabled = Boolean(option.value && allowed && !allowed.has(JSON.parse(option.value)));
      }
      if (product.selectedOptions[0]?.disabled) product.value = '';
    }
    family.addEventListener('change', narrow);
    narrow();
  }

  function ranking(id, title, rows, description, chart) {
    const card = node('section', undefined, 'panel quantity-card general-chart-card');
    const heading = node('h3', title);
    heading.id = id;
    card.setAttribute('aria-labelledby', heading.id);
    card.append(heading);
    if (description) card.append(node('p', description, 'muted quantity-description'));
    if (rows.length) card.append(chart(rows.map(row => ({...row, name: label(row.name)}))));
    else card.append(node('p', 'Sin resultados para los filtros aplicados.', 'muted quantity-empty'));
    return card;
  }

  function render(data, expanded, signal) {
    const charts = window.pacificSalesSummaryVisuals;
    return [matrix(data, expanded),
      ranking('salesFamilyTopClients', 'Top 10 clientes', data.rankings.clients, '',
        rows => charts.clientSalesAndMargin(rows, amount, ratio, signal)),
      ranking('salesFamilyTopProducts', 'Top 10 productos por margen', data.rankings.products,
        'Seleccionados por margen. Las barras muestran ventas netas de los grupos documentales F y AC.',
        rows => charts.productsByMargin(rows, amount, ratio))];
  }

  function create(source, fields) {
    const inline = window.pacificSalesInlineFilters;
    const periods = new Map(source.periods.map(value => [value.range_start.slice(0, 7), value]));
    const dimensions = fields.filter(key => key !== 'year' && key !== 'month');
    const root = node('section', undefined, 'sales-family-view');
    root.setAttribute('aria-label', 'Visuales de Ventas x Familia');
    root.hidden = true;
    const form = node('form', undefined, 'panel');
    const {grid, actions, status} = inline.layout(form, 'Filtros de Ventas x Familia');
    const apply = node('button', 'Aplicar filtros', 'btn primary');
    apply.type = 'submit';
    const clear = node('button', 'Limpiar filtros', 'btn ghost');
    clear.type = 'button';
    const content = node('div', undefined, 'quantity-results');
    actions.append(apply, clear);
    root.append(form, content);
    const catalogs = new Map();
    const applied = new Map();
    const expandedByMonth = new Map();
    let period = source.range_start.slice(0, 7);
    let opened = false;
    let pending;
    let selects;

    async function get(api, month, filters, signal) {
      const response = await fetch('/api/v1/sales/' + api + '?' + new URLSearchParams({period: month, ...filters}),
        {signal, cache: 'no-store', headers: {Accept: 'application/json'}});
      if (!response.ok) throw new Error('No se pudo cargar la selección. Vuelve a aplicar los filtros.');
      const data = await response.json();
      const expected = periods.get(month);
      const scope = data.scope;
      if (data.instance_id !== source.comparatives_instance_id || scope?.period !== month ||
          scope.version_id !== expected.version_id || scope.profile_id !== expected.profile) {
        throw new Error('La respuesta no corresponde al período elegido. Recarga la página.');
      }
      return data;
    }

    function paint(catalog, focus) {
      grid.replaceChildren(...inline.selectedPeriodChoices(periods.keys(), period, true, load));
      selects = new Map();
      const values = applied.get(period) ?? {};
      for (const key of dimensions) {
        if (!catalog) {
          inline.unavailable(grid, key);
          continue;
        }
        const choices = catalog.options[key].map(value => [JSON.stringify(value), label(value)]);
        const selected = Object.hasOwn(values, key) ? JSON.stringify(values[key]) : '';
        const control = inline.pick(inline.names[key], [['', 'Todos'], ...choices], selected);
        grid.append(control.field);
        selects.set(key, control.input);
      }
      if (catalog) {
        inline.bindCustomerType(selects, catalog.customer_by_type);
        bindFamily(selects, catalog.products_by_family);
      }
      if (focus) grid.querySelector('select[aria-label="' + focus + '"]')?.focus({preventScroll: true});
    }

    async function load(targetMonth, focus) {
      period = targetMonth;
      pending?.abort();
      const operation = new AbortController();
      pending = operation;
      const active = () => opened && pending === operation;
      apply.disabled = clear.disabled = true;
      content.hidden = true;
      status.removeAttribute('data-error');
      status.textContent = 'Cargando ventas por familia…';
      let catalog = catalogs.get(targetMonth);
      try {
        if (!catalog) {
          paint(undefined, focus);
          catalog = await get('family-options', targetMonth, {}, operation.signal);
          if (!active()) return;
          catalogs.set(targetMonth, catalog);
          const focused = focus && grid.querySelector(':focus')?.getAttribute('aria-label') === focus;
          paint(catalog, focused ? focus : undefined);
        } else if (focus || !selects?.size || grid.dataset.period !== targetMonth) {
          paint(catalog, focus);
        }
        grid.dataset.period = targetMonth;
        const values = Object.fromEntries([...selects].filter(([, input]) => input.value)
          .map(([key, input]) => [key, JSON.parse(input.value)]));
        const data = await get('family', targetMonth, values, operation.signal);
        if (!active()) return;
        if (!expandedByMonth.has(targetMonth)) expandedByMonth.set(targetMonth, new Set());
        content.replaceChildren(...render(data, expandedByMonth.get(targetMonth), operation.signal));
        content.hidden = false;
        applied.set(targetMonth, values);
        status.textContent = '';
      } catch (error) {
        if (!active()) return;
        status.setAttribute('data-error', '');
        status.textContent = error.message;
      } finally {
        if (active()) apply.disabled = clear.disabled = false;
      }
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      load(period);
    });
    clear.addEventListener('click', () => {
      applied.delete(period);
      expandedByMonth.delete(period);
      paint(catalogs.get(period));
      load(period);
    });
    return {root, show(visible) {
      root.hidden = !visible;
      if (opened === visible) return;
      opened = visible;
      if (visible) {
        paint(catalogs.get(period));
        load(period);
      } else {
        pending?.abort();
      }
    }};
  }

  return {create};
})();
