'use strict';

window.pacificSalesUnitFamily = (() => {
  const fixed = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const precise = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const percentages = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const dates = new Intl.DateTimeFormat('es-CO', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC'});
  const counts = new Intl.NumberFormat('es-CO');
  const date = iso => dates.format(new Date(iso));
  const amount = value => value == null ? '—' : fixed.format(value);
  const percentage = value => value == null ? '—' : percentages.format(value);
  const label = value => value === '' ? '(En blanco)' : value;
  const fields = [['center', 'Centro de operación'], ['unit', 'Unidad de negocio'], ['warehouse', 'Almacén']];
  const levels = [['family', 'Familias'], ['article', 'Artículos'], ['family-article', 'Familia y artículo']];
  function create(source, variant = 'main') {
    const budget = variant === 'budget';
    const endpoint = budget ? 'budget-unit-family' : 'unit-family';
    const defaults = {year: '2026', start: '1', end: budget ? '12' : '1',
      indicator: budget ? 'Cantidad' : 'Ventas'};
    const initialParams = () => new URLSearchParams(defaults);
    const {node, button, group, choices, accounts, panel, tableSetup, heading, item} =
      window.pacificSalesClientStatus.components;
    const root = node('section', null, 'sales-unit-family');
    root.hidden = true;
    root.dataset.variant = variant;
    const form = node('form', null, 'panel sales-inline-filters');
    form.hidden = true;
    form.setAttribute('aria-label', 'Filtros de U. Negocio/Familia');
    const filters = node('div', null, 'unit-family-filters');
    const context = node('p', null, 'general-context');
    const status = node('p', null, 'unit-family-status');
    status.setAttribute('role', 'status');
    const cross = node('div', null, 'client-state-focus');
    const grid = node('div', null, 'unit-family-panels');
    grid.hidden = true;
    const matrixCard = panel('Ventas por familia y artículo', 'unit-family-matrix');
    const matrixTitle = matrixCard.firstElementChild;
    const matrix = tableSetup('Matriz de familia y artículo');
    heading(matrix.head, 'Familia / artículo');
    const amountHeading = heading(matrix.head, 'Ventas · COP');
    const shareHeading = heading(matrix.head, 'Participación');
    shareHeading.setAttribute('aria-sort', 'descending');
    matrixCard.append(matrix.scroll);
    const chartCard = panel('Participación por familia', 'unit-family-chart');
    const chartTitle = chartCard.firstElementChild;
    const chartControls = node('div', null, 'unit-family-chart-controls');
    const levelLabel = node('label', 'Nivel del gráfico');
    const selectLevel = node('select');
    levels.forEach(([key, name]) => {
      const option = node('option', name);
      option.value = key;
      selectLevel.append(option);
    });
    levelLabel.append(selectLevel);
    const chartAction = node('div', null, 'unit-family-drill');
    const chartBody = node('div');
    chartControls.append(levelLabel, chartAction);
    chartCard.append(chartControls, chartBody);
    grid.append(matrixCard, chartCard);
    root.append(form, context, status, cross, grid);

    let params = initialParams();
    let current = {level: 'family', drill: null, focus: null};
    let data, request, directory;
    const expanded = new Set();

    function rangeInput(key, name) {
      const wrapper = node('label', name, 'rotation-month');
      const input = node('input');
      input.type = 'number';
      input.name = key;
      input.min = '1';
      input.max = '12';
      input.defaultValue = defaults[key];
      input.required = true;
      wrapper.append(input);
      return wrapper;
    }

    function showControls() {
      const years = choices('year', 'Año', data.options.year);
      years.querySelector('[value="2026"]').defaultChecked = true;
      const range = group('Períodos');
      range.append(rangeInput('start', 'Mes desde'), rangeInput('end', 'Mes hasta'));
      const indicator = group('Indicador');
      const modes = node('div', null, 'client-state-options');
      for (const name of ['Ventas', 'Cantidad']) {
        const option = node('label');
        const radio = node('input');
        radio.type = 'radio';
        radio.name = 'indicator';
        radio.value = name;
        radio.defaultChecked = name === defaults.indicator;
        option.append(radio, document.createTextNode(name));
        modes.append(option);
      }
      indicator.append(modes);
      const clients = budget ? choices('customer', 'Cliente', data.options.customer, true) :
        (directory = accounts(data.directory, 'Tipo y cliente')).field;
      filters.append(years, range, indicator, choices('family', 'Familia', data.options.family), clients);
      fields.forEach(([key, name]) => filters.append(choices(key, name, data.options[key])));
      const actions = node('div', null, 'sales-inline-filter-actions');
      const apply = button('Aplicar filtros', 'btn primary');
      apply.type = 'submit';
      const clear = button('Limpiar filtros', 'btn ghost');
      clear.onclick = () => {
        form.reset();
        form.querySelectorAll('input[type=search]').forEach(input => input.oninput());
        directory?.reset();
        load(initialParams(), {level: 'family', drill: null, focus: null});
      };
      actions.append(apply, clear);
      form.append(filters, actions);
      form.hidden = false;
    }

    function pressed(pick) {
      return current.focus && pick.every((value, index) => value === current.focus[index]);
    }

    function choose(pick) {
      load(params, {...current, focus: pressed(pick) ? null : pick});
    }

    function rowButton(name, pick) {
      const control = button(label(name), 'text-btn');
      control.setAttribute('aria-pressed', String(Boolean(pressed(pick))));
      control.dataset.control = JSON.stringify(pick);
      control.onclick = () => choose(pick);
      return control;
    }

    function mark(record, row) {
      record.cells[1].title = row.value === null ? '' : precise.format(row.value);
    }

    function drawMatrix() {
      const scroll = matrix.scroll.scrollTop;
      const {families, value, share} = data.matrix;
      matrixTitle.textContent = data.indicator + ' por familia y artículo';
      amountHeading.textContent = data.indicator === 'Ventas' ? 'Ventas · COP' : 'Cantidad';
      matrix.body.replaceChildren();
      matrix.foot.replaceChildren();
      for (const family of families) {
        const open = expanded.has(family.family);
        const wrap = node('span', null, 'unit-family-parent');
        const expand = button(open ? '−' : '+', 'text-btn unit-family-expand');
        expand.dataset.control = JSON.stringify(['expand', family.family]);
        expand.setAttribute('aria-label', 'Artículos de ' + label(family.family));
        expand.setAttribute('aria-expanded', String(open));
        expand.onclick = () => {
          if (open) expanded.delete(family.family);
          else expanded.add(family.family);
          drawMatrix();
          [...matrix.body.querySelectorAll('.unit-family-expand')]
            .find(control => control.dataset.control === expand.dataset.control)?.focus({preventScroll: true});
        };
        const pick = ['matrix', family.family, null];
        wrap.append(expand, rowButton(family.family, pick));
        mark(item(matrix.body, wrap, [amount(family.value), percentage(family.share)],
          pressed(pick) ? 'is-current' : ''), family);
        if (open) for (const article of family.articles) {
          const child = ['matrix', family.family, article.product];
          mark(item(matrix.body, rowButton(article.product, child), [amount(article.value), percentage(article.share)],
            'unit-family-child' + (pressed(child) ? ' is-current' : '')), article);
        }
      }
      if (!families.length) {
        const empty = matrix.body.insertRow().insertCell();
        empty.colSpan = 3;
        empty.textContent = 'Sin movimientos para esta selección.';
      }
      mark(item(matrix.foot, 'Total', [amount(value), percentage(share)], 'general-total'), data.matrix);
      matrix.scroll.scrollTop = scroll;
    }

    function drawChart() {
      const legendScroll = chartBody.querySelector('.general-seller-legend')?.scrollTop ?? 0;
      const rows = data.chart.rows.map(row => ({...row, name: current.level === 'family' ? label(row.family) :
        current.level === 'family-article' ? label(row.family) + ' · ' + label(row.product) : label(row.product)}));
      const focus = current.focus;
      const selectedIndex = rows.findIndex(row => pressed(['chart', row.family, row.product]));
      const measure = data.indicator === 'Ventas' ? 'Ventas · COP' : 'Cantidad';
      const title = current.level === 'family' ? 'Participación por familia' : 'Participación por artículo';
      chartTitle.textContent = current.drill === null ? title : 'Artículos de ' + label(current.drill);
      selectLevel.value = current.level;
      chartAction.replaceChildren();
      chartBody.replaceChildren();
      if (current.drill !== null) {
        const back = button('Volver a familias', 'text-btn');
        back.onclick = () => load(params, {level: 'family', drill: null, focus: null});
        chartAction.append(back);
      } else if (current.level === 'family' && focus?.[0] === 'chart' && selectedIndex >= 0) {
        const drillDown = button('Ver artículos de ' + label(focus[1]), 'text-btn');
        drillDown.onclick = () => load(params, {level: 'article', drill: focus[1], focus: null});
        chartAction.append(drillDown);
      }
      if (rows.length) {
        chartBody.append(window.pacificSalesSummaryVisuals.familyDonut(rows, data.chart.value, measure, amount, percentage,
          {focus: focus?.[0], selected: selectedIndex, pick(index) { choose(['chart', rows[index].family, rows[index].product]); }}));
        const list = chartBody.querySelector('.general-seller-legend');
        [...list.querySelectorAll('button')].forEach((control, index) => {
          const row = rows[index];
          control.dataset.control = JSON.stringify(['chart', row.family, row.product]);
        });
        list.scrollTop = legendScroll;
      } else {
        chartBody.append(node('p', 'Sin datos para mostrar participación.', 'muted'));
      }
    }

    selectLevel.onchange = () => load(params, {level: selectLevel.value, drill: null, focus: null});

    form.onsubmit = event => {
      event.preventDefault();
      const next = new URLSearchParams(new FormData(form));
      next.delete('party-group');
      next.delete('party-name');
      for (const party of directory?.values() ?? []) next.append('party', party);
      load(next, {level: current.level, drill: null, focus: null});
    };

    async function load(selection, state) {
      request?.abort();
      request = new AbortController();
      const signal = request.signal;
      const query = new URLSearchParams(selection);
      query.set('level', state.level);
      if (state.drill !== null) query.set('drill', state.drill);
      if (state.focus) query.set('focus', JSON.stringify(state.focus));
      status.textContent = 'Consultando U. Negocio/Familia…';
      try {
        const response = await fetch('/api/v1/sales/' + endpoint + '?' + query, {signal});
        const result = await response.json();
        if (signal.aborted) return;
        if (!response.ok || result.instance_id !== source.comparatives_instance_id) {
          throw new Error(result.error?.message ?? 'Recarga para verificar el corte.');
        }
        const focused = document.activeElement?.dataset.control;
        if (params !== selection) expanded.clear();
        params = selection;
        current = state;
        data = result;
        if (form.hidden) showControls();
        const {first, last, count} = data.matrix;
        context.textContent = 'Compañía 1 · ' + (first ? 'Movimientos del ' + date(first) + ' al ' + date(last) +
          ' · ' + counts.format(count) + ' líneas' : 'Sin movimientos en el período') +
          (result.periods.includes(data.cutoff.slice(0, 7)) ? ' · Incluye corte Power BI al ' + date(data.cutoff) : '');
        cross.replaceChildren();
        if (state.focus) {
          const remove = button('Quitar selección', 'text-btn');
          remove.onclick = () => load(params, {...state, focus: null});
          cross.append(node('strong', state.focus.slice(1).filter(value => value !== null).map(label).join(' · ')), remove);
        }
        drawMatrix();
        drawChart();
        grid.hidden = false;
        if (focused) [...root.querySelectorAll('[data-control]')]
          .find(control => control.dataset.control === focused)?.focus({preventScroll: true});
        status.textContent = '';
      } catch (issue) {
        if (!signal.aborted) {
          status.textContent = issue.message;
          selectLevel.value = current.level;
        }
      }
    }

    return {root, show(active) {
      root.hidden = !active;
      if (active && !data) load(params, current);
    }};
  }

  return {create};
})();
