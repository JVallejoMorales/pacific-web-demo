'use strict';

window.pacificBudgetAnnual = (() => {
  const endpoint = '/api/v1/sales/budget-annual';
  const date = new Intl.DateTimeFormat('es-CO', {year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC'});
  const day = text => text ? date.format(new Date(text + 'T00:00:00Z')) : '—';
  const labels = {detail: 'Detalle Participación x Familia x producto',
    monthly: 'Ventas x Familia Mes a Mes', sales: 'Detalle de ventas'};
  const matrixColumns = [['prior', 'Ventas LY'], ['sales', 'Ventas']];
  const key = JSON.stringify;

  function create(source) {
    const {el, button, panel, table, writeRow, legend, scale, values, bars, spoken, caption,
      amount, monthName, sellerMonths} = window.pacificSalesAnnual.components;
    const root = el('section', undefined, 'sales-annual budget-annual');
    root.hidden = true;
    const main = el('div');
    const filter = el('div', undefined, 'panel sales-inline-filters');
    const toolbar = el('div', undefined, 'annual-years');
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', 'Año');
    filter.append(el('span', 'Año', 'annual-filter-title'), toolbar);
    const status = el('p', '', 'sales-inline-filter-status');
    status.setAttribute('role', 'status');
    const content = el('div', undefined, 'annual-content');
    const detail = window.pacificBudgetParticipation.create(source, {external: true});
    const ranking = window.pacificSalesRanking.create(source, {budget: true, external: true});
    main.append(filter, status, content);
    root.append(main, detail.root, ranking.root);
    const years = [...new Set(source.periods.map(row => row.range_start.slice(0, 4)))].sort();
    let year = years.at(-1);
    let origin = null;
    let marks = [];
    let detailTarget;
    let rendered;
    let request;
    let visible = false;
    let selectedTrigger;
    const expanded = new Set();
    const controls = years.map(value => {
      const item = button(value, 'annual-chip');
      item.addEventListener('click', () => {
        if (value !== year) expanded.clear();
        year = value;
        origin = null;
        marks = [];
        detailTarget = null;
        load();
      });
      toolbar.append(item);
      return item;
    });

    function isPicked(scope, path) {
      return scope === origin && marks.some(value => key(value) === key(path));
    }

    function mark(scope, path, event) {
      const menu = event.type === 'contextmenu' || event.type === 'keydown';
      if (menu && ['matrix', 'seller', 'seller-month'].includes(scope) && rendered) {
        detailTarget = {scope, path};
        draw(rendered, {scope, path, menu});
        return;
      }
      detailTarget = null;
      const prior = scope === origin ? marks : [];
      const current = prior.findIndex(value => key(value) === key(path));
      if (!(event.ctrlKey || event.metaKey)) marks = current >= 0 && prior.length === 1 ? [] : [path];
      else marks = current < 0 ? [...prior, path].slice(0, 64) : prior.filter((_, i) => i !== current);
      origin = marks.length ? scope : null;
      load({scope, path});
    }

    function attach(control, scope, path) {
      control.dataset.scope = scope;
      control.dataset.annualMark = key(path);
      control.setAttribute('aria-pressed', String(isPicked(scope, path)));
      control.onclick = event => mark(scope, path, event);
      if (scope === 'matrix' || scope === 'seller') {
        control.oncontextmenu = event => {
          event.preventDefault();
          mark(scope, path, event);
        };
        control.onkeydown = event => {
          if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault();
            mark(scope, path, event);
          }
        };
      }
      return control;
    }

    function matrixCard(report) {
      const card = panel('Comparativa anual', 'budgetAnnualMatrix');
      const grid = table(card, ['Unidad / Vendedor', ...matrixColumns.map(([, title]) => title)],
        'Comparativa por unidad y vendedor');
      for (const [index, row] of report.detail.units.entries()) {
        const names = el('span', undefined, 'budget-annual-unit');
        const expander = button(expanded.has(row.name) ? '−' : '+', 'general-unit-toggle');
        const child = grid.createTBody();
        child.id = 'budget-annual-rows-' + index;
        const label = caption(row.name);
        function openRows() {
          const open = expanded.has(row.name);
          child.hidden = !open;
          expander.setAttribute('aria-expanded', String(open));
          expander.setAttribute('aria-label', (open ? 'Contraer ' : 'Expandir ') + label);
          expander.textContent = open ? '−' : '+';
        }
        expander.setAttribute('aria-controls', child.id);
        expander.onclick = () => {
          if (expanded.has(row.name)) expanded.delete(row.name);
          else expanded.add(row.name);
          openRows();
        };
        names.append(expander, attach(button(label, 'text-btn'), 'matrix', [row.name]));
        const head = grid.createTBody();
        grid.insertBefore(head, child);
        writeRow(head, names, row, 'general-subtotal', null, matrixColumns);
        for (const seller of row.sellers) {
          writeRow(child, attach(button(caption(seller.name), 'text-btn'), 'matrix', [row.name, seller.name]),
            seller, 'general-seller-row', null, matrixColumns);
        }
        openRows();
      }
      writeRow(grid.createTFoot(), 'Total', report.detail.total, 'general-total', null, matrixColumns);
      return card;
    }

    function monthTable(report) {
      const card = panel('Detalle mensual', 'budgetAnnualMonths');
      const grid = table(card, ['Año', 'Mes', 'Ventas', 'Ventas LY'], 'Tabla mensual de la Comparativa');
      grid.tHead.rows[0].cells[2].setAttribute('aria-sort', 'ascending');
      const body = grid.createTBody();
      for (const row of report.months) {
        const control = attach(button(monthName(row.period), 'text-btn'), 'table', [row.period]);
        writeRow(body, control, row, isPicked('table', [row.period]) ? 'annual-month-selected' : '');
        const yearCell = el('td', row.period.slice(0, 4));
        body.lastElementChild.prepend(yearCell);
      }
      writeRow(grid.createTFoot(), 'Total', report.total, 'general-total');
      grid.tFoot.rows[0].cells[0].colSpan = 2;
      return card;
    }

    function barList(title, id, entries, scope, name, path) {
      const card = panel(title, id);
      if (scope === 'month-chart') card.classList.add('budget-annual-month-chart');
      card.append(legend());
      const list = el('ul', undefined, 'annual-seller-list');
      const axis = scale(values([...entries, ...entries.map(x => x.highlight).filter(Boolean)]));
      for (const data of entries) {
        const item = el('li');
        const choice = attach(button(undefined, 'annual-seller budget-annual-bar'), scope, path(data));
        const text = name(data);
        choice.setAttribute('aria-label', text + ' · ' + spoken(data));
        choice.title = text + ' · ' + spoken(data) + (data.highlight ? ' · Selección · ' + spoken(data.highlight) : '');
        const amounts = el('span', undefined, 'annual-seller-amounts');
        for (const price of [data.sales, data.prior]) amounts.append(el('span', amount(price)));
        choice.append(el('span', text, 'annual-category'), bars(data, axis, data.highlight), amounts);
        item.append(choice);
        list.append(item);
      }
      const scroll = el('div', undefined, 'annual-list-scroll');
      scroll.append(list);
      card.append(scroll);
      return card;
    }

    function closeDetail() {
      detail.show(false);
      ranking.show(false);
      main.hidden = false;
      selectedTrigger?.focus({preventScroll: true});
    }

    function openDetail(mode, {scope, path}, event) {
      selectedTrigger = event.currentTarget;
      const parameters = new URLSearchParams();
      const periods = origin === 'table' || origin === 'month-chart' ? marks.map(mark => mark[0]) :
        origin === 'seller-month' ? marks.map(mark => mark[1]) : [];
      main.hidden = true;
      if (mode === 'ranking') {
        parameters.set('year', year);
        parameters.set('seller', path[0]);
        for (const period of new Set(scope === 'seller-month' ? [path[1]] : periods)) parameters.append('period', period);
        ranking.open(parameters, closeDetail);
        return;
      }
      parameters.set('business', path[0]);
      if (mode !== 'monthly') {
        parameters.set('year', year);
        for (const period of new Set(periods)) parameters.append('period', period);
        if (path.length === 2) parameters.set('seller', path[1]);
        else if (origin === 'seller' && marks.length === 1) parameters.set('seller', marks[0][0]);
      }
      detail.open(mode, parameters, closeDetail);
    }

    function context(report) {
      const interval = el('p', 'Desde ' + day(report.dates.first) + ' · Hasta ' + day(report.dates.last),
        'muted general-context');
      const controls = el('div', undefined, 'budget-participation-actions');
      if (!marks.length && !detailTarget) return [interval, controls];
      const clear = button('Quitar selección', 'btn ghost');
      clear.onclick = () => {
        marks = [];
        origin = null;
        detailTarget = null;
        load();
      };
      controls.append(clear);
      const target = detailTarget ?? (marks.length === 1 ? {scope: origin, path: marks[0]} : null);
      if (!target || !['matrix', 'seller', 'seller-month'].includes(target.scope)) return [interval, controls];
      controls.append(el('strong', caption(target.path.at(target.scope === 'matrix' ? -1 : 0))));
      const actions = target.scope === 'matrix' ? Object.entries(labels) : [['ranking', 'Ranking']];
      for (const [mode, title] of actions) {
        const action = button(title, 'btn ghost');
        action.dataset.drill = mode;
        action.onclick = event => openDetail(mode, target, event);
        controls.append(action);
      }
      return [interval, controls];
    }

    function draw(data, focus) {
      rendered = data;
      const panels = el('div', undefined, 'annual-panels budget-annual-panels');
      const monthly = el('section', undefined, 'budget-annual-monthly');
      monthly.append(monthTable(data), barList('Ventas por mes', 'budgetAnnualMonthChart', data.monthly_bars,
        'month-chart', value => monthName(value.period), item => [item.period]));
      panels.append(matrixCard(data), monthly,
        barList('Comparativa anual por vendedor', 'budgetAnnualSeller', data.sellers, 'seller',
          row => caption(row.name), row => [row.name]),
        sellerMonths({...data, sellers: data.seller_months}, {
          id: 'budgetAnnualSellerMonths', picked: path => isPicked('seller-month', path),
          activate: (path, event) => mark('seller-month', path, event)}));
      const old = [...content.querySelectorAll('.annual-list-scroll,.annual-multiples,.annual-table-scroll')].map(node => node.scrollTop);
      content.replaceChildren(...context(data), panels);
      [...content.querySelectorAll('.annual-list-scroll,.annual-multiples,.annual-table-scroll')]
        .forEach((node, i) => { node.scrollTop = old[i] ?? 0; });
      if (focus?.menu) content.querySelector('[data-drill]')?.focus({preventScroll: true});
      else if (focus) [...content.querySelectorAll('[data-annual-mark]')].find(node =>
        node.dataset.annualMark === key(focus.path) &&
        (node.dataset.scope ?? 'seller-month') === focus.scope)?.focus({preventScroll: true});
    }

    async function load(focus) {
      request?.abort();
      const operation = new AbortController();
      request = operation;
      status.removeAttribute('data-error');
      status.textContent = 'Cargando comparativa…';
      root.setAttribute('aria-busy', 'true');
      controls.forEach((item, i) => item.setAttribute('aria-pressed', String(year === years[i])));
      const params = new URLSearchParams({year});
      if (origin) {
        params.set('origin', origin);
        marks.forEach(path => params.append('mark', key(path)));
      }
      try {
        const response = await fetch(endpoint + '?' + params, {signal: operation.signal, cache: 'no-store'});
        if (!response.ok) throw Error('No se pudo cargar la comparativa.');
        const data = await response.json();
        if (operation.signal.aborted) return;
        if (data.instance_id !== source.comparatives_instance_id || data.year !== year ||
            data.company !== 1 || data.view !== 'budget-annual' || data.published_months !== source.periods.length) {
          throw Error('El corte recibido no coincide con el catálogo de Ventas.');
        }
        draw(data, focus);
        content.hidden = false;
        status.textContent = '';
      } catch (problem) {
        if (operation.signal.aborted) return;
        content.hidden = true;
        status.setAttribute('data-error', '');
        status.textContent = problem.message;
      } finally {
        if (!operation.signal.aborted) root.removeAttribute('aria-busy');
      }
    }

    return {root, show(next) {
      if (next === visible) return;
      visible = next;
      root.hidden = !next;
      if (next) load();
      else {
        request?.abort();
        detail.show(false);
        ranking.show(false);
        main.hidden = false;
      }
    }};
  }

  return {create};
})();
