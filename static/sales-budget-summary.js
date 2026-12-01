'use strict';

window.pacificBudgetSummary = (() => {
  const endpoint = '/api/v1/sales/budget-summary';
  const filters = [['seller', 'Vendedor'], ['city', 'Ciudad'], ['customer', 'Cliente'],
    ['operating_center', 'Centro de operación'], ['business_unit', 'Unidad de negocio'], ['warehouse', 'Almacén']];
  const two = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const four = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const percent = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const date = new Intl.DateTimeFormat('es-CO', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC'});
  const integer = new Intl.NumberFormat('es-CO');
  const display = value => value === '' ? '(En blanco)' : value;
  const amount = value => value == null ? '—' : two.format(Number(value));
  const ratio = value => value == null ? '—' : percent.format(Number(value));
  const defaultFilters = () => new URLSearchParams({year: '2026', indicator: 'Cantidad', start: '1', end: '12'});
  const ranges = [
    [0, 'negativo', 'Margen de cero o negativo'], [.25, 'bajo', 'Margen hasta 25 %'],
    [.30, 'medio', 'Margen hasta 30 %'], [.40, 'alto', 'Margen hasta 40 %'],
    [Infinity, 'superior', 'Margen superior a 40 %']
  ];

  function create(source) {
    const {node, button, group, choices, panel, tableSetup, heading, item} = window.pacificSalesClientStatus.components;
    const root = node('section', null, 'budget-summary');
    root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters');
    form.setAttribute('aria-label', 'Filtros del Resumen de Presupuesto Comercial');
    form.hidden = true;
    const context = node('p', null, 'general-context');
    const notice = node('p', null, 'budget-summary-notice');
    notice.setAttribute('role', 'status');
    const focusPanel = node('div', null, 'client-state-focus');
    const panels = node('div', null, 'general-content budget-summary-panels');
    panels.hidden = true;
    const matrixCard = panel('Ejecutado por unidad de negocio', 'budget-summary-matrix');
    matrixCard.classList.add('general-visual-card', 'general-matrix-card');
    const grid = tableSetup('Matriz de unidad, vendedor y cliente documental');
    ['Unidad / vendedor / cliente', 'Ejecutado LY', 'Ejecutado', 'Costo', 'Margen', 'Participación'].forEach(label =>
      heading(grid.head, label));
    matrixCard.append(grid.scroll);
    const sellersCard = panel('Ventas por vendedor', 'budget-summary-sellers');
    const clientsCard = panel('Top 10 clientes', 'budget-summary-clients');
    const productsCard = panel('Top 20 productos', 'budget-summary-products');
    const sellersPlot = node('div'), clientsPlot = node('div'), productsPlot = node('div');
    sellersCard.append(sellersPlot);
    clientsCard.append(clientsPlot);
    productsCard.append(productsPlot);
    panels.append(matrixCard, sellersCard, clientsCard, productsCard);
    root.append(form, context, notice, focusPanel, panels);

    let data, request, resize;
    let params = defaultFilters(), origin = null;
    const picks = new Set();
    const expanded = new Set();
    const executed = value => value == null ? '—' : (data.indicator === 'Cantidad' ? four : two).format(Number(value));

    function monthRange() {
      const field = group('Períodos');
      for (const [key, title, value] of [['start', 'Mes desde', 1], ['end', 'Mes hasta', 12]]) {
        const label = node('label', title, 'rotation-month');
        const input = node('input');
        Object.assign(input, {name: key, type: 'number', min: 1, max: 12, defaultValue: value, required: true});
        label.append(input);
        field.append(label);
      }
      return field;
    }

    function initFilters() {
      const fields = node('div', null, 'budget-summary-filters');
      const years = choices('year', 'Año', data.options.year);
      for (const input of years.querySelectorAll('input[type="checkbox"]')) {
        input.checked = input.defaultChecked = input.value === '2026';
      }
      const indicator = group('Indicador');
      const select = node('select');
      select.name = 'indicator';
      select.setAttribute('aria-label', 'Indicador');
      for (const value of ['Cantidad', 'Ventas']) {
        const choice = node('option', value);
        choice.value = value;
        select.append(choice);
      }
      indicator.append(select);
      fields.append(years, monthRange(), indicator);
      for (const [key, label] of filters) fields.append(choices(key, label, data.options[key], key === 'customer'));
      const actions = node('div', null, 'sales-inline-filter-actions');
      const apply = button('Aplicar filtros', 'btn primary');
      apply.type = 'submit';
      const reset = button('Limpiar filtros', 'btn ghost');
      reset.onclick = () => {
        form.reset();
        for (const field of form.querySelectorAll('input[type="search"]')) field.oninput();
        setFilters(defaultFilters());
      };
      actions.append(apply, reset);
      form.append(fields, actions);
      form.hidden = false;
    }

    function setFilters(values) {
      origin = null;
      picks.clear();
      expanded.clear();
      load(values);
    }

    form.onsubmit = event => {
      event.preventDefault();
      const next = new URLSearchParams(new FormData(form));
      if (!next.has('year')) next.set('year', 'all');
      setFilters(next);
    };

    function select(kind, key, event) {
      event?.preventDefault();
      const selected = origin === kind && picks.has(key);
      if (origin !== kind || !(event?.ctrlKey || event?.metaKey)) picks.clear();
      if (selected) picks.delete(key);
      else if (picks.size < 64) picks.add(key);
      origin = picks.size ? kind : null;
      load(params, {kind, key});
    }

    function values(row) {
      return [executed(row.prior), executed(row.executed), amount(row.cost), ratio(row.margin), ratio(row.participation)];
    }

    function drawMatrix() {
      grid.body.replaceChildren();
      grid.foot.replaceChildren();
      function branch(rows, depth) {
        for (const row of rows) {
          const key = JSON.stringify(row.key);
          const label = node('span', null, 'budget-summary-label');
          label.style.setProperty('--matrix-depth', depth);
          if (row.children.length) {
            const open = expanded.has(key);
            const toggle = button(open ? '−' : '+', 'text-btn general-unit-toggle');
            toggle.dataset.budgetExpand = key;
            toggle.setAttribute('aria-label', (open ? 'Contraer ' : 'Desplegar ') + display(row.name));
            toggle.setAttribute('aria-expanded', String(open));
            toggle.onclick = () => {
              if (expanded.has(key)) expanded.delete(key);
              else expanded.add(key);
              drawMatrix();
              restoreFocus(grid.body, 'budgetExpand', key);
            };
            label.append(toggle);
          }
          const name = button(display(row.name), 'text-btn budget-summary-row');
          name.dataset.budgetPick = key;
          const active = origin === 'matrix' && picks.has(key);
          name.setAttribute('aria-pressed', String(active));
          name.onclick = event => select('matrix', key, event);
          label.append(name);
          const record = item(grid.body, label, values(row), active ? 'is-current' : depth ? 'general-seller-row' : 'general-subtotal');
          if (row.margin != null) {
            const [, band, text] = ranges.find(([limit]) => Number(row.margin) <= limit);
            const icon = node('span', null, 'budget-margin-dot');
            icon.dataset.band = band;
            icon.setAttribute('role', 'img');
            icon.setAttribute('aria-label', text);
            record.cells[4].prepend(icon);
          }
          if (expanded.has(key)) branch(row.children, depth + 1);
        }
      }
      branch(data.units, 0);
      if (!data.units.length) {
        const cell = grid.body.insertRow().insertCell();
        cell.colSpan = 6;
        cell.textContent = 'Sin movimientos para la selección.';
      }
      item(grid.foot, 'Total', values(data.total), 'general-total');
    }

    function restoreFocus(scope, field, key) {
      Array.from(scope.querySelectorAll('button,[role="button"]')).find(element => element.dataset[field] === key)
        ?.focus({preventScroll: true});
    }

    function drawCharts(focus) {
      resize?.abort();
      resize = new AbortController();
      const visuals = window.pacificSalesSummaryVisuals;
      const seller = data.sellers.map(row => ({...row, name: display(row.name)}));
      if (seller.length) {
        sellersPlot.replaceChildren(visuals.sellers(seller, data.seller_total, amount, ratio, {
          focus: origin === 'sellers' ? 'chart' : origin ? 'matrix' : null,
          selected: data.sellers.findIndex(row => picks.has(row.name)),
          isActive: index => picks.has(data.sellers[index].name),
          pick: (index, event) => select('sellers', data.sellers[index].name, event)
        }));
        Array.from(sellersPlot.querySelectorAll('.general-seller-key')).forEach((element, index) => {
          element.dataset.budgetPick = data.sellers[index].name;
        });
      } else sellersPlot.replaceChildren(node('p', 'Sin vendedores para la selección.', 'muted'));
      for (const [kind, plot] of [['clients', clientsPlot], ['products', productsPlot]]) {
        const rows = data[kind].map(row => ({...row, key: row.name, name: display(row.name)}));
        if (rows.length) {
          plot.replaceChildren(visuals.ranking(rows, {product: kind === 'products', amount: executed, ratio,
            quantity: data.indicator === 'Cantidad', currentInBlue: true, resizeSignal: resize.signal,
            onActivate: (index, event) => select(kind, rows[index].key, event),
            isActive: key => origin === kind && picks.has(key), highlight: origin === 'sellers'}));
        } else plot.replaceChildren(node('p', 'Sin movimientos para la selección.', 'muted'));
      }
      if (focus?.kind === 'sellers') restoreFocus(sellersPlot, 'budgetPick', focus.key);
      if (focus?.kind === 'clients' || focus?.kind === 'products') {
        restoreFocus(focus.kind === 'clients' ? clientsPlot : productsPlot, 'chartKey', focus.key);
      }
    }

    async function load(selection, focus) {
      request?.abort();
      request = new AbortController();
      const signal = request.signal;
      const query = new URLSearchParams(selection);
      if (origin) {
        query.set('origin', origin);
        for (const value of picks) query.append('pick', value);
      }
      notice.textContent = 'Consultando Resumen de Ventas General…';
      try {
        const response = await fetch(endpoint + '?' + query, {signal});
        const result = await response.json();
        if (signal.aborted) return;
        if (!response.ok || result.instance_id !== source.comparatives_instance_id) {
          throw new Error(result.error?.message ?? 'Recarga la página para verificar el corte.');
        }
        data = result;
        params = selection;
        if (form.hidden) initFilters();
        const interval = data.first ? date.format(new Date(data.first)) + ' al ' + date.format(new Date(data.last)) : 'Sin movimientos';
        context.textContent = interval + ' · ' + integer.format(data.total.count) + ' líneas · Costo y ventas en COP';
        focusPanel.replaceChildren();
        if (picks.size) {
          const selected = Array.from(picks, key => display(origin === 'matrix' ? JSON.parse(key).at(-1) : key));
          const clear = button('Quitar selección', 'text-btn');
          clear.onclick = () => {
            origin = null;
            picks.clear();
            load(params);
          };
          focusPanel.append(node('strong', selected.join(' · ')), clear);
        }
        drawMatrix();
        drawCharts(focus);
        if (focus?.kind === 'matrix') restoreFocus(grid.body, 'budgetPick', focus.key);
        panels.hidden = false;
        notice.textContent = '';
      } catch (issue) {
        if (!signal.aborted) notice.textContent = issue.message;
      }
    }

    return {root, show(active) { root.hidden = !active; if (active && !data) load(params); }};
  }

  return {create};
})();
