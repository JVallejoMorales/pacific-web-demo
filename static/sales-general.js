'use strict';

window.pacificSalesGeneral = (() => {
  const fields = {
    city: 'Ciudad', customer_type: 'Tipo de cliente', seller: 'Vendedor', business_unit: 'Unidad de negocio',
    operating_center: 'Centro de operación', warehouse: 'Almacén', customer: 'Cliente',
  };
  const integer = new Intl.NumberFormat('es-CO');
  const percentage = new Intl.NumberFormat('es-CO', {style: 'percent', maximumFractionDigits: 2, minimumFractionDigits: 2});
  const periodLabel = new Intl.DateTimeFormat('es-CO', {month: 'long', year: 'numeric', timeZone: 'UTC'});
  const placeholder = '(En blanco)';
  const shown = name => name || placeholder;
  const amount = (value, digits = 2) => {
    if (value === null) return '—';
    const units = BigInt(value.replace(/[-.]/g, ''));
    const divisor = 10n ** BigInt(4 - digits);
    const rounded = (units + divisor / 2n) / divisor;
    const factor = 10n ** BigInt(digits);
    const sign = value.startsWith('-') ? '−' : '';
    return sign + integer.format(rounded / factor) + ',' + String(rounded % factor).padStart(digits, '0');
  };
  const executed = (value, indicator) => amount(value, indicator === 'Cantidad' ? 4 : 2);
  const ratio = value => value === null ? '—' : percentage.format(Number(value));
  const dayLabel = period => periodLabel.format(new Date(period + '-01T00:00:00Z'));

  function node(tag, label, className) {
    const element = document.createElement(tag);
    if (label !== undefined && label !== null) element.textContent = label;
    if (className) element.className = className;
    return element;
  }

  function table(headers, label, className = '') {
    const grid = node('table', null, 'sales-table sales-report-table ' + className);
    const head = grid.createTHead().insertRow();
    for (const label of headers) {
      const heading = node('th', label);
      heading.scope = 'col';
      head.append(heading);
    }
    const wrap = node('div', null, 'sales-report-scroll general-scroll');
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', label);
    wrap.tabIndex = 0;
    wrap.append(grid);
    return {wrap, grid, body: grid.createTBody()};
  }

  function insert(body, label, values, className = '') {
    const row = body.insertRow();
    if (className) row.className = className;
    const heading = node('th');
    heading.scope = 'row';
    if (label instanceof Node) heading.append(label);
    else heading.textContent = label;
    row.append(heading);
    for (const value of values) {
      const cell = row.insertCell();
      if (value instanceof Node) cell.append(value);
      else cell.textContent = value;
    }
    return row;
  }

  function panel(id, title, className = '') {
    const card = node('section', null, 'panel general-panel' + (className ? ' ' + className : ''));
    const heading = node('h3', title);
    heading.id = id;
    card.setAttribute('aria-labelledby', id);
    card.append(heading);
    return card;
  }

  function matrixExport(data) {
    const {svg} = window.pacificSalesSummaryVisuals;
    const label = 'Exportar matriz a Excel';
    const button = node('button', null, 'btn ghost general-excel');
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    const icon = svg('svg', {viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true'});
    icon.append(svg('path', {d: 'M12 20H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h8l4 4v4M13 4v4h4M7 11h6M7 14h4M7 17h3M17 14v7m-3-3 3 3 3-3'}));
    button.append(icon);
    const message = node('p', '', 'general-export-status muted');
    message.setAttribute('role', 'status');
    button.addEventListener('click', async () => {
      const params = new URLSearchParams({period: data.scope.period, indicator: data.indicator,
        from: data.from, until: data.until, ...data.filters});
      button.disabled = true;
      message.textContent = 'Preparando el archivo Excel…';
      try {
        const response = await fetch('/api/v1/sales/general.xlsx?' + params, {cache: 'no-store'});
        if (!response.ok || !response.headers.get('Content-Type')?.includes('spreadsheetml.sheet')) throw new Error();
        const url = URL.createObjectURL(await response.blob());
        const link = node('a');
        link.href = url;
        link.download = 'pacific-matriz-ventas-' + data.scope.period + '.xlsx';
        link.hidden = true;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        message.textContent = 'Archivo Excel listo.';
      } catch {
        message.textContent = 'No se pudo descargar el archivo Excel. Vuelve a intentarlo.';
      } finally {
        button.disabled = false;
      }
    });
    return {button, message};
  }

  function unitMatrix(data) {
    const title = 'Ejecutado por unidad de negocio';
    const card = panel('generalUnitMatrix', title, 'general-visual-card general-matrix-card');
    const heading = node('div', null, 'general-visual-heading');
    const {button, message} = matrixExport(data);
    heading.append(card.firstElementChild, button);
    const values = row => [
      executed(row.prior, data.indicator), executed(row.executed, data.indicator), amount(row.cost),
      ratio(row.margin), ratio(row.participation),
    ];
    const {wrap, grid, body} = table(['Unidad / vendedor', 'Ejecutado LY', 'Ejecutado', 'Costo', 'Margen', 'Participación'],
      title, 'general-matrix-table');
    for (const unit of data.units) {
      if (!unit.sellers.length) {
        insert(body, shown(unit.name), values(unit), 'general-subtotal');
        continue;
      }
      const toggle = node('button', null, 'general-unit-toggle');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', 'false');
      const marker = node('span', '+', 'general-unit-marker');
      marker.setAttribute('aria-hidden', 'true');
      toggle.append(marker, document.createTextNode(shown(unit.name)));
      insert(body, toggle, values(unit), 'general-subtotal');
      const sellers = unit.sellers.map(seller => {
        const row = insert(body, shown(seller.name), values(seller), 'general-seller-row');
        row.hidden = true;
        return row;
      });
      toggle.addEventListener('click', () => {
        const expanded = toggle.getAttribute('aria-expanded') !== 'true';
        toggle.setAttribute('aria-expanded', String(expanded));
        marker.textContent = expanded ? '−' : '+';
        for (const row of sellers) row.hidden = !expanded;
      });
    }
    insert(grid.createTFoot(), 'Total', values(data.total), 'general-total');
    card.append(heading, wrap, message);
    return card;
  }

  function salesBar(value, peak, digits = 2) {
    const cell = node('div', null, 'general-bar-cell');
    const number = Number(value);
    const track = node('span', null, 'general-bar');
    track.setAttribute('aria-hidden', 'true');
    const fill = node('span');
    fill.style.width = (peak ? Math.abs(number) * 100 / peak : 0) + '%';
    if (number < 0) fill.classList.add('general-bar-negative');
    track.append(fill);
    cell.append(track, node('span', amount(value, digits)));
    return cell;
  }

  function sellerChart(data) {
    const card = panel('generalSellers', 'Ventas por vendedor', 'general-visual-card general-chart-card');
    const rows = data.sellers.map(row => ({...row, name: shown(row.name)}));
    if (rows.length) card.append(window.pacificSalesSummaryVisuals.sellers(rows, data.total.sales, amount, ratio));
    else card.append(node('p', 'Sin movimientos para esta selección.', 'muted'));
    return card;
  }

  function rank(rows, indicator, product, resizeSignal) {
    const id = product ? 'generalProducts' : 'generalClients';
    const title = product ? 'Top 20 productos' : 'Top 10 clientes';
    const card = panel(id, title, 'general-visual-card general-chart-card');
    if (rows.length) card.append(window.pacificSalesSummaryVisuals.ranking(
      rows.map(row => ({...row, name: shown(row.name)})),
      {product, amount: value => executed(value, indicator), ratio, quantity: indicator === 'Cantidad', resizeSignal}));
    else card.append(node('p', 'Sin movimientos para esta selección.', 'muted'));
    return card;
  }

  function pendingRank(product) {
    const id = product ? 'generalProducts' : 'generalClients';
    const title = product ? 'Top 20 productos' : 'Top 10 clientes';
    const card = panel(id, title, 'general-visual-card general-chart-card');
    card.append(node('p', 'Pendiente de conciliar la agrupación comercial de este mes.', 'muted'));
    return card;
  }

  function trend(rows) {
    const title = 'Evolución diaria';
    const card = panel('generalDaily', title);
    if (!rows.length) {
      card.append(node('p', 'Sin movimientos para esta selección.', 'muted'));
      return card;
    }
    const select = node('select');
    const label = node('label', 'Medida y contexto', 'sales-control');
    label.append(select);
    const unitNames = [...new Set(rows.flatMap(row => Object.keys(row.quantity_by_unit)))].sort();
    const metrics = new Map([
      ['Ventas–NC · COP', row => row.sales],
      ['Costo–NC · COP', row => row.cost],
      ...unitNames.map(unit => ['Cantidad–NC · ' + unit, row => row.quantity_by_unit[unit] ?? null]),
    ]);
    for (const name of metrics.keys()) select.add(new Option(name, name));
    const plot = node('div', null, 'general-daily-plot');
    function renderDays() {
      const metric = metrics.get(select.value);
      const {wrap, body} = table(['Fecha', select.value], title);
      const peak = Math.max(0, ...rows.map(row => Math.abs(Number(metric(row)))));
      for (const row of rows) {
        const value = metric(row);
        insert(body, dateLabel(row.day), [value === null ? '—' : salesBar(value, peak,
          select.value.startsWith('Cantidad') ? 4 : 2)]);
      }
      plot.replaceChildren(wrap);
    }
    select.addEventListener('change', renderDays);
    renderDays();
    const disclosure = node('details', null, 'general-daily');
    disclosure.append(node('summary', 'Ver detalle diario'), label, plot);
    card.append(disclosure);
    return card;
  }

  function render(root, data, resizeSignal) {
    const context = node('p', null, 'general-context muted');
    const scope = data.indicator === 'Cantidad' ? 'Cantidad nativa del informe · costo en COP' : 'Importes en COP';
    let comparison = 'Comparativo ' + dayLabel(data.comparison_scope.period);
    if (data.comparison_available === false) {
      comparison = data.comparison_reason === 'warehouse_key'
        ? 'Comparativo de almacén pendiente de verificar'
        : data.comparison_reason === 'commercial'
          ? 'Comparativo comercial pendiente de conciliar'
          : 'Sin comparativo publicado';
    }
    context.textContent = scope + ' · ' + comparison +
      ' · ' + integer.format(data.total.count) + ' líneas';
    const rankings = node('div', null, 'general-rankings');
    if (data.commercial_detail === false) rankings.append(pendingRank(false), pendingRank(true));
    else rankings.append(rank(data.clients, data.indicator, false, resizeSignal), rank(data.products, data.indicator, true));
    root.replaceChildren(context, unitMatrix(data), sellerChart(data), rankings, trend(data.daily));
  }

  function create(source, viewFilters, fallback) {
    const inline = window.pacificSalesInlineFilters;
    const months = new Set(source.general_summary_months);
    const history = new Set(source.general_history_months ?? source.general_summary_months);
    const periods = new Map(source.periods.map(period => [period.range_start.slice(0, 7), period]));
    const root = node('section', null, 'general-summary sales-inline-summary');
    root.setAttribute('aria-label', 'Visuales del resumen de ventas');
    root.hidden = true;
    const controls = node('form', null, 'panel');
    controls.noValidate = true;
    const {grid, actions, status} = inline.layout(controls, 'Filtros del resumen de ventas');
    const indicator = inline.pick('Indicador', [['Ventas', 'Ventas'], ['Cantidad', 'Cantidad']], 'Ventas');
    const from = node('input');
    const until = node('input');
    from.type = until.type = 'date';
    const options = new Map(viewFilters.filter(key => Object.hasOwn(fields, key)).map(key => [key, node('select')]));
    const apply = node('button', 'Aplicar filtros', 'btn primary');
    apply.type = 'submit';
    const clear = node('button', 'Limpiar filtros', 'btn ghost');
    clear.type = 'button';
    actions.append(apply, clear);
    const results = node('div', null, 'general-content');
    results.setAttribute('aria-live', 'polite');
    root.append(controls, results);
    const catalogs = new Map();
    const saved = new Map();
    let selectedPeriod = source.range_start.slice(0, 7);
    let opened = false;
    let ready = false;
    let job;
    let optionsJob;
    let rankingLayout;
    let lastQuery;

    function renderFields() {
      const enabled = history.has(selectedPeriod);
      grid.replaceChildren(...inline.selectedPeriodChoices(periods.keys(), selectedPeriod, true, choosePeriod));
      for (const key of viewFilters) {
        if (key === 'indicator') {
          indicator.input.disabled = !months.has(selectedPeriod);
          grid.append(indicator.field);
        } else if (options.has(key)) {
          const select = options.get(key);
          grid.append(inline.wrap(fields[key], select));
        }
      }
      from.disabled = until.disabled = !enabled;
      grid.append(inline.wrap('Fecha documental desde', from), inline.wrap('Hasta (inclusive)', until));
      actions.hidden = !enabled;
    }

    function setDates(period, previous) {
      from.min = until.min = period + '-01';
      from.max = until.max = dateShift(periods.get(period).range_end_exclusive, -1);
      from.value = previous?.from ?? from.min;
      until.value = previous?.until ?? until.max;
    }

    function resetFields(previous) {
      const catalog = catalogs.get(selectedPeriod);
      indicator.input.value = months.has(selectedPeriod) ? (previous?.indicator ?? 'Ventas') : 'Ventas';
      setDates(selectedPeriod, previous);
      for (const [key, select] of options) {
        const available = catalog?.options[key];
        select.disabled = !available?.length;
        select.replaceChildren(new Option(select.disabled ? 'No disponible' : 'Todos', ''));
        for (const name of available ?? []) {
          const label = catalog.labels?.[key]?.[name] ?? name;
          select.add(new Option(shown(label), JSON.stringify(name)));
        }
        if (previous?.filters && Object.hasOwn(previous.filters, key)) {
          const value = JSON.stringify(previous.filters[key]);
          if (Array.from(select.options).some(option => option.value === value)) select.value = value;
        }
      }
      inline.bindCustomerType(options, catalog?.customer_by_type);
    }

    async function get(route, params, signal) {
      const response = await fetch('/api/v1/sales/' + route + '?' + new URLSearchParams(params), {
        signal, cache: 'no-store', headers: {Accept: 'application/json'},
      });
      if (!response.ok) throw new Error('No se pudo comprobar la selección.');
      const payload = await response.json();
      const period = periods.get(params.period);
      if (payload.instance_id !== source.comparatives_instance_id || payload.scope?.version_id !== period.version_id ||
          payload.scope?.profile_id !== period.profile || payload.scope?.period !== params.period) {
        throw new Error('La respuesta no corresponde al período seleccionado.');
      }
      return payload;
    }

    async function showReport() {
      if (!opened || !ready) return;
      const selected = Object.fromEntries([...options].filter(([, select]) => select.value)
        .map(([key, select]) => [key, JSON.parse(select.value)]));
      const params = {period: selectedPeriod, indicator: indicator.input.value, from: from.value, until: until.value, ...selected};
      const id = JSON.stringify(params);
      if (lastQuery === id) return;
      job?.abort();
      const active = new AbortController();
      job = active;
      status.textContent = 'Consultando la selección…';
      apply.disabled = clear.disabled = true;
      results.setAttribute('aria-busy', 'true');
      results.hidden = true;
      try {
        const payload = await get('general', params, active.signal);
        if (job !== active || !opened) return;
        rankingLayout?.abort();
        rankingLayout = new AbortController();
        render(results, payload, rankingLayout.signal);
        results.hidden = false;
        lastQuery = id;
        saved.set(params.period, {indicator: params.indicator, from: params.from, until: params.until, filters: selected});
        status.textContent = payload.commercial_detail === false
          ? 'Histórico de la matriz. Ciudad, tipo de cliente y rankings comerciales pendientes de conciliar.'
          : '';
      } catch (error) {
        if (job === active && opened && error.name !== 'AbortError') {
          status.textContent = error.message;
          lastQuery = undefined;
        }
      } finally {
        if (job === active) {
          apply.disabled = clear.disabled = false;
          results.setAttribute('aria-busy', 'false');
        }
      }
    }

    async function choosePeriod(period, focus) {
      job?.abort();
      optionsJob?.abort();
      selectedPeriod = period;
      lastQuery = undefined;
      ready = false;
      results.hidden = true;
      resetFields(saved.get(period));
      renderFields();
      if (focus) grid.querySelector('select[aria-label="' + focus + '"]')?.focus({preventScroll: true});
      const enabled = history.has(period);
      fallback(enabled, period);
      if (!enabled) {
        status.textContent = 'Período fuera del histórico publicado.';
        return;
      }
      const active = new AbortController();
      optionsJob = active;
      apply.disabled = clear.disabled = true;
      status.textContent = 'Cargando filtros del mes…';
      try {
        if (!catalogs.has(period)) {
          const [payload, relationResponse] = await Promise.all([
            get('general-options', {period}, active.signal),
            months.has(period) ? fetch('/api/v1/sales/customer-types?' + new URLSearchParams({period}),
              {cache: 'no-store', signal: active.signal}) : null,
          ]);
          let customerLinks;
          if (relationResponse) {
            if (!relationResponse.ok) throw new Error('No se pudo consultar la relación entre tipos y clientes.');
            const relation = await relationResponse.json();
            if (relation.instance_id !== payload.instance_id || relation.period !== period) {
              throw new Error('La relación entre tipos y clientes no corresponde al período.');
            }
            customerLinks = relation.customer_by_type;
          }
          if (optionsJob !== active || !opened) return;
          catalogs.set(period, {...payload, customer_by_type: customerLinks});
        }
        resetFields(saved.get(period));
        ready = true;
        await showReport();
      } catch (error) {
        if (optionsJob === active && opened && error.name !== 'AbortError') {
          status.textContent = error.message;
          apply.disabled = false;
        }
      }
    }

    controls.addEventListener('submit', event => {
      event.preventDefault();
      if (!ready) {
        choosePeriod(selectedPeriod);
        return;
      }
      if (!from.value || !until.value || from.value < from.min || until.value > until.max || from.value > until.value) {
        status.textContent = 'Elige un rango válido dentro del mes.';
        from.focus();
        return;
      }
      showReport();
    });
    clear.addEventListener('click', () => {
      resetFields();
      showReport();
    });
    return {
      root,
      show(visible) {
        root.hidden = !visible;
        if (!visible) {
          opened = false;
          job?.abort();
          optionsJob?.abort();
          rankingLayout?.abort();
          return;
        }
        if (opened || typeof state === 'undefined' || !state.identity) return;
        opened = true;
        choosePeriod(selectedPeriod);
      },
    };
  }

  return {create};
})();
