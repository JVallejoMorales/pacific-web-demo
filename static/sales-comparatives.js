'use strict';

window.pacificSalesComparatives = (() => {
  const periodLabel = new Intl.DateTimeFormat('es-CO', {month: 'long', year: 'numeric', timeZone: 'UTC'});
  const number = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const percent = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const shown = name => name || '(En blanco)';
  const formatPeriod = month => periodLabel.format(new Date(month + '-01T00:00:00Z'));
  const amount = value => value === null ? '—' : number.format(Number(value));
  const ratio = value => value === null ? '—' : percent.format(Number(value));

  function el(tag, text, className) {
    const item = document.createElement(tag);
    if (text != null) item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function panel(title) {
    const card = el('section', null, 'panel general-panel');
    card.append(el('h3', title));
    return card;
  }

  function table(container, label, headings) {
    const wrapper = el('div', null, 'sales-report-scroll general-scroll');
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', label);
    wrapper.tabIndex = 0;
    const grid = el('table', null, 'sales-table sales-report-table');
    const head = grid.createTHead().insertRow();
    for (const text of headings) {
      const item = el('th', text);
      item.scope = 'col';
      head.append(item);
    }
    wrapper.append(grid);
    container.append(wrapper);
    return grid.createTBody();
  }

  function row(body, name, values, kind) {
    const line = body.insertRow();
    if (kind) line.className = kind;
    const label = el('th');
    label.scope = 'row';
    if (name instanceof Node) label.append(name);
    else label.textContent = name;
    line.append(label);
    for (const value of values) {
      const cell = line.insertCell();
      if (value instanceof Node) cell.append(value);
      else cell.textContent = value;
    }
    return line;
  }

  function values(metric, withMargins) {
    return withMargins ? [amount(metric.executed), ratio(metric.margin), amount(metric.prior), ratio(metric.margin_ly)]
      : [amount(metric.sales), amount(metric.sales_ly)];
  }

  function compareBar(value, max, prior) {
    const node = el('div', null, 'comparison-value');
    const track = el('span', null, 'comparison-track');
    track.setAttribute('aria-hidden', 'true');
    const number = Number(value);
    if (value !== null) {
      const fill = el('span', null, 'comparison-bar ' + (prior ? 'comparison-prior' : ''));
      const width = Math.abs(number) / max * 50;
      fill.style.width = width + '%';
      fill.style.left = (number < 0 ? 50 - width : 50) + '%';
      track.append(fill);
    }
    node.append(track, el('span', amount(value)));
    return node;
  }

  function comparisonsTable(container, title, label, entries, header, activePeriod, pick) {
    const card = panel(title);
    if (label) card.append(el('p', label, 'muted small'));
    const body = table(card, title, [header, 'Ventas (COP)', 'Ventas LY (COP)']);
    const max = Math.max(1, ...entries.flatMap(item => [Math.abs(Number(item.sales)), Math.abs(Number(item.sales_ly))]));
    for (const item of entries) {
      let caption = shown(item.name);
      if (pick) {
        caption = el('button', formatPeriod(item.period), 'text-btn');
        caption.type = 'button';
        caption.setAttribute('aria-pressed', String(item.period === activePeriod));
        caption.addEventListener('click', () => pick(item.period));
      }
      row(body, caption, [compareBar(item.sales, max, false), compareBar(item.sales_ly, max, true)],
        item.period === activePeriod ? 'general-subtotal' : '');
    }
    container.append(card);
  }

  function hierarchy(container, title, header, groups, total, withMargins, indicator, prefix) {
    const card = panel(title);
    const headings = withMargins ? ['Ejecutado (' + (indicator === 'Ventas' ? 'COP' : 'cantidad') + ')', 'Margen',
      'Ejecutado LY', 'Margen LY'] : ['Ventas (COP)', 'Ventas LY (COP)'];
    const body = table(card, title, [header, ...headings]);
    for (const [index, group] of groups.entries()) {
      const name = shown(group.name);
      const toggle = el('button', name, 'general-unit-toggle');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', 'false');
      row(body, toggle, values(group, withMargins), 'general-subtotal');
      const childIds = [];
      const nested = group.sellers.map((seller, s) => {
        const child = row(body, shown(seller.name), values(seller, withMargins), 'general-seller-row');
        child.id = prefix + '-' + index + '-' + s;
        childIds.push(child.id);
        child.hidden = true;
        return child;
      });
      toggle.setAttribute('aria-controls', childIds.join(' '));
      toggle.addEventListener('click', () => {
        const open = toggle.getAttribute('aria-expanded') !== 'true';
        toggle.setAttribute('aria-expanded', String(open));
        for (const child of nested) child.hidden = !open;
      });
    }
    if (total) row(body, 'Total', values(total, withMargins), 'general-total');
    container.append(card);
  }

  function create(source, profiles) {
    const inline = window.pacificSalesInlineFilters;
    const root = el('section', null, 'general-summary sales-inline-summary sales-comparison');
    root.setAttribute('aria-label', 'Comparativos de Ventas');
    root.hidden = true;
    const form = el('form', null, 'panel');
    const {grid: fields, actions, status} = inline.layout(form, 'Filtros del comparativo');
    const apply = el('button', 'Aplicar filtros', 'btn primary');
    apply.type = 'submit';
    const reset = el('button', 'Quitar filtros', 'text-btn');
    reset.type = 'button';
    actions.append(apply, reset);
    const content = el('div', null, 'general-content');
    root.append(form, content);
    const periods = source.periods.map(item => item.range_start.slice(0, 7));
    const selections = new Map();
    let currentMode;
    let period = source.range_start.slice(0, 7);
    let indicator = 'Ventas';
    let filterValues = {};
    let job;
    const optionsCache = new Map();

    async function get(route, params, signal) {
      const response = await fetch('/api/v1/sales/' + route + '?' + new URLSearchParams(params),
        {cache: 'no-store', signal});
      if (!response.ok) throw new Error('No hay datos conciliados para esa selección.');
      const data = await response.json();
      if (data.instance_id !== source.comparatives_instance_id) throw new Error('La instancia de Ventas cambió.');
      return data;
    }

    function paint(report) {
      const {total} = report;
      const isAnnual = currentMode === 'annual';
      const filterCount = Object.keys(report.filters).length;
      const intro = 'Compañía 1 · ' + (isAnnual ? 'Año ' + report.period.slice(0, 4) + ' · Detalle ' : '')
        + formatPeriod(report.period) + ' · Comparativo ' + formatPeriod(report.comparison_period)
        + (filterCount ? ' · ' + filterCount + ' filtros aplicados' : '');
      content.replaceChildren(el('p', intro, 'general-context muted'));
      const caption = isAnnual ? 'Ventas y año anterior' : 'Ejecutado y margen';
      const dataCard = panel(caption);
      const grid = el('dl', null, 'sales-kpis general-kpis');
      const series = isAnnual ? [['Ventas', amount(total.sales)], ['Ventas LY', amount(total.sales_ly)]]
        : [['Ejecutado', amount(total.executed)], ['Margen', ratio(total.margin)],
           ['Ejecutado LY', amount(total.prior)], ['Margen LY', ratio(total.margin_ly)]];
      for (const [label, value] of series) {
        const card = el('div', null, 'sales-kpi');
        card.append(el('dt', label), el('dd', value, 'sales-value'));
        grid.append(card);
      }
      dataCard.append(grid);
      dataCard.append(el('p', report.indicator === 'Cantidad' ? 'Cantidad–NC de la selección; el margen se calcula sobre Ventas–NC.'
        : 'Importes en COP. Un guion indica que no hay un valor comparable.', 'muted small'));
      content.append(dataCard);
      if (report.detail_available && report.units.length) {
        const unitTitle = isAnnual ? 'Comparativa por unidad y vendedor' : 'Ejecutado y margen por unidad de negocio';
        const units = isAnnual ? report.units : [...report.units].sort((a, b) => a.name.localeCompare(b.name, 'es-CO'));
        hierarchy(content, unitTitle, 'Unidad de negocio', units, total, !isAnnual, report.indicator, 'compare-unit');
        if (isAnnual) {
          comparisonsTable(content, 'Comparativa anual por vendedor', 'Valores del mes elegido.', report.sellers, 'Vendedor');
          hierarchy(content, 'Ventas por centro y vendedor', 'Centro de operación', report.centers, total, false, 'Ventas', 'compare-center');
        }
      } else if (report.detail_available) {
        content.append(el('p', 'No hay movimientos con esa combinación de filtros.', 'muted'));
      }
      const yearNote = filterCount ? 'Totales del año sin los filtros del detalle seleccionado.' : 'Selecciona un mes para ver su detalle.';
      comparisonsTable(content, 'Ventas por mes', yearNote, report.year,
        'Mes', report.period, next => changePeriod(next));
      const scope = report.detail_available
        ? (isAnnual ? 'El detalle por vendedor está conciliado para enero de 2025 y de 2026. La serie por vendedor de los demás meses queda pendiente.'
          : 'Detalle conciliado hasta vendedor en los dos eneros. El desglose por cliente, familia y artículo y el filtro de almacén siguen pendientes.')
        : 'Para este mes están disponibles los totales; el detalle comercial y la selección de cantidad están conciliados para los dos eneros.';
      content.append(el('p', scope, 'muted small'));
    }

    function changePeriod(next, focus) {
      if (period !== next) {
        period = next;
        indicator = 'Ventas';
        filterValues = {};
        render(focus);
      }
    }

    async function render(focus) {
      job?.abort();
      const controller = new AbortController();
      job = controller;
      content.replaceChildren();
      actions.hidden = true;
      status.textContent = 'Consultando comparativos…';
      const keys = profiles[currentMode];
      const fullDetail = currentMode === 'monthly';
      fields.replaceChildren(...inline.selectedPeriodChoices(periods, period, keys.includes('month'), changePeriod));
      if (focus) fields.querySelector('select[aria-label="' + focus + '"]')?.focus({preventScroll: true});
      try {
        let catalog = fullDetail ? optionsCache.get(period) : {};
        if (fullDetail && !catalog) {
          catalog = await get('comparatives-options', {period}, controller.signal);
          optionsCache.set(period, catalog);
        }
        if (job !== controller || controller.signal.aborted) return;
        const options = catalog.options ?? {};
        const detail = Object.keys(options).length > 0;
        let measure;
        const inputs = new Map();
        for (const key of keys) {
          if (key === 'year' || key === 'month') continue;
          if (key === 'indicator' && detail) {
            measure = inline.pick('Indicador', [['Ventas', 'Ventas'], ['Cantidad', 'Cantidad']], indicator);
            fields.append(measure.field);
            continue;
          }
          if (!options[key]?.length) {
            inline.unavailable(fields, key);
            continue;
          }
          const list = options[key];
          const selected = Object.hasOwn(filterValues, key) ? JSON.stringify(filterValues[key]) : '';
          const input = inline.pick(inline.names[key], [['', 'Todos'], ...list.map(value => [JSON.stringify(value), shown(value)])], selected);
          inputs.set(key, input.input);
          fields.append(input.field);
        }
        inline.bindCustomerType(inputs, catalog.customer_by_type);
        form.onsubmit = event => {
          event.preventDefault();
          indicator = measure?.input.value ?? 'Ventas';
          filterValues = Object.fromEntries([...inputs].filter(([, select]) => select.value !== '')
            .map(([key, select]) => [key, JSON.parse(select.value)]));
          render();
        };
        reset.onclick = () => {
          indicator = 'Ventas';
          filterValues = {};
          render();
        };
        actions.hidden = !fullDetail || !detail;
        const report = await get('comparatives', {period, indicator, ...filterValues}, controller.signal);
        if (job !== controller || controller.signal.aborted) return;
        paint(report);
        status.textContent = '';
      } catch (error) {
        if (job !== controller || controller.signal.aborted) return;
        status.textContent = error.message;
        const retry = el('button', 'Volver a intentar', 'btn ghost');
        retry.type = 'button';
        retry.onclick = render;
        content.replaceChildren(retry);
      }
    }
    return {
      root, show(next) {
        if (next === currentMode) return;
        if (currentMode) selections.set(currentMode, {period, indicator, filterValues});
        currentMode = next;
        root.hidden = !next;
        if (next) {
          const saved = selections.get(next);
          period = saved?.period ?? source.range_start.slice(0, 7);
          indicator = saved?.indicator ?? 'Ventas';
          filterValues = saved?.filterValues ?? {};
          render();
        } else job?.abort();
      },
    };
  }
  return {create};
})();
