'use strict';

window.pacificManagementParticipation = (() => {
  const endpoint = '/api/v1/sales/management-participation';
  const decimal = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const whole = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 0});
  const percentage = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const dateFormat = new Intl.DateTimeFormat('es-CO', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});
  const monthFormat = new Intl.DateTimeFormat('es-CO', {month: 'short', year: 'numeric', timeZone: 'UTC'});
  const names = {family: 'Familia', articles: 'Artículo', expanded: 'Familia y artículo', branch: 'Artículo'};
  const title = value => value === '' ? '(En blanco)' : value;
  const format = (formatter, value) => value == null ? '—' : formatter.format(Number(value));
  const amount = value => format(decimal, value);
  const ratio = value => format(percentage, value);
  const isoDate = value => dateFormat.format(new Date(value + 'T00:00:00Z'));
  const monthName = value => monthFormat.format(new Date(value + '-01T00:00:00Z'));
  const dateLabel = ({first, last}) => first ? isoDate(first) + ' – ' + isoDate(last) : 'Sin movimientos para la selección.';
  const encode = JSON.stringify;
  const initial = () => ({mode: 'main', filters: new URLSearchParams({date: '2026'}), level: 'family', parent: '', detail: []});

  function create(source) {
    const {node, button, panel, tableSetup, heading} = window.pacificSalesClientStatus.components;
    const root = node('section', null, 'sales-finance-matrix management-summary sales-participation-view management-participation');
    root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters');
    form.setAttribute('aria-label', 'Filtros de Participación de Gerencia');
    form.hidden = true;
    const controls = node('div', null, 'finance-filter-grid');
    const picker = window.pacificManagementSummary.filterPicker(controls);
    const actions = node('div', null, 'sales-inline-filter-actions');
    const apply = button('Aplicar filtros', 'btn primary');
    apply.type = 'submit';
    const clearFilters = button('Limpiar filtros', 'btn ghost');
    actions.append(apply, clearFilters);
    form.append(controls, actions);
    const status = node('p', null, 'finance-matrix-status');
    status.setAttribute('role', 'status');
    const results = node('div', null, 'management-participation-results');
    root.append(form, status, results);

    const history = [];
    let state;
    let pending;
    let resize;
    let opened = false;
    let active = null;
    let monthlySelection = null;
    const expanded = new Set();
    let updateChoices;

    function requestFor(settings) {
      if (settings.mode === 'monthly') return endpoint + '/monthly?' + settings.query;
      const query = new URLSearchParams(settings.filters);
      query.set('level', settings.level);
      if (settings.parent) query.set('parent', settings.parent);
      if (settings.detail.length) query.set('detail', encode(settings.detail));
      return endpoint + '?' + query;
    }

    async function load(settings, {remember = false, filters = false} = {}) {
      pending?.abort();
      pending = new AbortController();
      const {signal} = pending;
      const scrollTop = results.querySelector('.participation-scroll')?.scrollTop ?? 0;
      root.setAttribute('aria-busy', 'true');
      apply.disabled = clearFilters.disabled = true;
      status.textContent = 'Cargando participación de Gerencia…';
      try {
        const response = await fetch(requestFor(settings), {signal, cache: 'no-store'});
        if (!response.ok) throw new Error('Consulta de participación');
        const data = await response.json();
        const expected = settings.mode === 'monthly' ? 'management-participation-monthly' : 'management-participation';
        if (data.instance_id !== source.comparatives_instance_id || data.view !== expected) throw new Error('Origen distinto');
        if (signal.aborted) return;
        if (remember && state) history.push({state, active, scrollTop});
        state = {...settings, data};
        active = monthlySelection = null;
        expanded.clear();
        if (filters) picker.draw(data, state.filters);
        draw();
        status.textContent = '';
      } catch {
        if (!signal.aborted) {
          status.textContent = 'No se pudo cargar la selección. Vuelve a aplicar los filtros.';
          if (filters) results.replaceChildren();
          form.hidden = settings.mode !== 'main';
        }
      } finally {
        if (!signal.aborted) {
          root.removeAttribute('aria-busy');
          apply.disabled = clearFilters.disabled = false;
        }
      }
    }

    function back() {
      const prior = history.pop();
      if (!prior) return;
      pending?.abort();
      root.removeAttribute('aria-busy');
      apply.disabled = clearFilters.disabled = false;
      status.textContent = '';
      state = prior.state;
      active = prior.active;
      draw();
      const scroll = results.querySelector('.participation-scroll');
      if (scroll) scroll.scrollTop = prior.scrollTop;
      results.querySelector('[aria-pressed="true"]')?.focus({preventScroll: true});
    }

    function depth(level, parent = '') {
      load({...state, level, parent});
    }

    function openDetail(row) {
      load({...state, mode: 'detail', level: 'family', parent: '', detail: row.path}, {remember: true});
    }

    function openMonthly(row) {
      const query = new URLSearchParams();
      if (state.level !== 'articles') query.set('family', row.path[0]);
      if (state.level !== 'family') query.set('article', row.path.at(-1));
      load({...state, mode: 'monthly', query}, {remember: true});
    }

    function displayCards(total, context) {
      const overview = node('section', null, 'management-participation-overview');
      const cards = node('dl', null, 'sales-kpis general-kpis management-summary-cards');
      for (const [key, name, value] of [['sales', 'Ventas · COP', format(whole, total.sales)],
                                       ['margin', 'Rentabilidad', ratio(total.margin)]]) {
        const entry = node('div', null, key === 'sales' ? 'sales-kpi lead' : 'sales-kpi');
        entry.append(node('dt', name), node('dd', value, 'sales-value'));
        cards.append(entry);
      }
      const labels = node('p', context.filter(Boolean).join(' · '), 'general-context management-participation-scope');
      overview.append(cards, labels);
      return overview;
    }

    function pick(row) {
      active = active && encode(active.path) === encode(row.path) ? null : row;
      for (const item of results.querySelectorAll('[data-participation-path]')) {
        item.setAttribute('aria-pressed', String(active != null && item.dataset.participationPath === encode(active.path)));
      }
      updateChoices();
    }

    function drawParticipation() {
      const {data, level, mode, parent, filters, detail} = state;
      const scope = node('p', dateLabel(data.period), 'general-context participation-base');
      let detailOverview;
      let detailLabels;
      if (mode === 'detail') {
        const name = detail.map(title).join(' · ');
        const selectedList = field => {
          const values = filters.getAll(field).map(title);
          return values.length ? values.join(', ') : 'Todos';
        };
        detailLabels = [name, 'Unidad de negocio · ' + selectedList('unit'), 'Cliente · ' + selectedList('customer')];
        detailOverview = displayCards(data.cards, detailLabels);
        results.append(headingBlock('Detalle de participación', scope), detailOverview);
      } else results.append(scope);

      const tools = node('div', null, 'management-participation-tools');
      tools.setAttribute('role', 'toolbar');
      tools.setAttribute('aria-label', 'Jerarquía de participación');
      const up = button('Subir a familias', 'btn ghost');
      const next = button('Ver artículos', 'btn ghost');
      const expand = button('Expandir familias', 'btn ghost');
      up.disabled = level === 'family';
      next.disabled = expand.disabled = level !== 'family';
      up.onclick = () => depth('family');
      next.onclick = () => depth('articles');
      expand.onclick = () => depth('expanded');
      tools.append(up, next, expand);
      const selection = node('div', null, 'management-participation-tools management-participation-selection');
      const chosen = node('span');
      const drill = button('Desglosar familia', 'btn ghost');
      const detailButton = button('Ver detalle', 'btn ghost');
      const monthlyButton = button('Ver mes a mes', 'btn ghost');
      drill.onclick = () => { if (active) depth('branch', active.path[0]); };
      detailButton.onclick = () => { if (active) openDetail(active); };
      monthlyButton.onclick = () => { if (active) openMonthly(active); };
      selection.append(chosen, drill, detailButton, monthlyButton);
      updateChoices = () => {
        drill.disabled = !active || level !== 'family';
        detailButton.disabled = !active || level === 'articles' || mode === 'detail';
        monthlyButton.disabled = !active;
        chosen.textContent = active ? active.path.map(title).join(' · ') : 'Selecciona una barra para ver sus opciones.';
        scope.textContent = dateLabel(active ?? data.period);
        if (detailOverview) {
          const totals = displayCards(active ?? data.cards, detailLabels);
          detailOverview.replaceChildren(...totals.children);
        }
      };
      updateChoices();
      const heading = parent ? 'Participación de artículos · ' + parent : 'Participación y rentabilidad · ' + names[level];
      const rows = data.rows.map(row => ({...row, name: level === 'expanded' ? row.path.map(title).join(' / ') : row.name}));
      const plot = window.pacificSalesParticipation.chart('management-participation-plot', heading, rows, {
        onActivate: pick, isActive: path => active != null && encode(active.path) === encode(path)
      });
      const base = node('p', 'Base de participación · ' + format(whole, data.base.sales) + ' COP', 'general-context participation-base');
      plot.prepend(tools, selection, base);
      results.append(plot);
    }

    function headingBlock(name, context) {
      const block = node('div', null, 'management-participation-back');
      const copy = node('div');
      const previous = button('Volver al gráfico', 'btn ghost');
      previous.onclick = back;
      copy.append(node('h3', name), context);
      block.append(copy, previous);
      return block;
    }

    function setMonthlySelection(origin, period, row = null) {
      const prior = monthlySelection;
      monthlySelection = prior?.origin === origin && prior.period === period && encode(prior.row?.path) === encode(row?.path)
        ? null : {origin, period, row};
      draw();
    }

    function drawMonthlyMatrix(data, dates) {
      const box = panel('Ventas y margen por familia y artículo', 'management-participation-monthly-matrix');
      const table = tableSetup('Matriz de ventas y margen de Gerencia');
      table.scroll.classList.add('management-participation-table');
      const col = heading(table.head, 'Familia / Artículo');
      col.rowSpan = 2;
      const measures = table.head.parentElement.insertRow();
      for (const period of [...dates, 'total']) {
        const group = heading(table.head, period === 'total' ? 'Total' : monthName(period));
        group.scope = 'colgroup';
        group.colSpan = 2;
        heading(measures, 'Ventas');
        heading(measures, 'Margen');
      }
      function cells(tr, amounts, row) {
        for (const [index, value] of amounts.entries()) {
          const period = dates[index] ?? null;
          for (const [key, label, formatter] of [['sales', 'Ventas', whole], ['margin', 'Margen', percentage]]) {
            const td = tr.insertCell();
            const text = format(formatter, value?.[key]);
            if (row && value?.[key] != null) {
              const pick = button(text, 'finance-city-cross');
              const identity = encode([row.path, period, key]);
              pick.dataset.monthlyCell = identity;
              const selected = monthlySelection;
              pick.setAttribute('aria-pressed', String(selected?.origin === 'matrix' && selected.period === period
                && encode(selected.row.path) === encode(row.path)));
              pick.title = key === 'sales' ? amount(value[key]) : text;
              pick.setAttribute('aria-label', title(row.path.at(-1)) + ' · ' + (period ? monthName(period) : 'Total') + ' · ' + label + ' · ' + text);
              pick.onclick = () => {
                const {scrollLeft, scrollTop} = table.scroll;
                setMonthlySelection('matrix', period, row);
                const next = results.querySelector('.management-participation-table');
                next.scrollLeft = scrollLeft;
                next.scrollTop = scrollTop;
                [...next.querySelectorAll('[data-monthly-cell]')].find(item => item.dataset.monthlyCell === identity)?.focus({preventScroll: true});
              };
              td.append(pick);
            } else td.textContent = text;
          }
        }
      }
      function line(item) {
        const tr = table.body.insertRow();
        const first = node('th');
        first.scope = 'row';
        const label = node('span', null, 'finance-quantity-tree-label');
        label.style.setProperty('--management-level', item.path.length - 1);
        if (item.items) {
          const key = item.path[0];
          const open = expanded.has(key);
          const toggle = button(open ? '−' : '+', 'finance-quantity-tree-toggle');
          toggle.dataset.monthlyToggle = key;
          toggle.setAttribute('aria-label', (open ? 'Contraer ' : 'Desplegar ') + title(key));
          toggle.setAttribute('aria-expanded', String(open));
          toggle.onclick = () => {
            if (open) expanded.delete(key);
            else expanded.add(key);
            draw();
            [...results.querySelectorAll('[data-monthly-toggle]')].find(element => element.dataset.monthlyToggle === key)?.focus();
          };
          label.append(toggle);
        }
        label.append(node('span', title(item.path.at(-1))));
        first.append(label);
        tr.append(first);
        const shown = dates.map(period => item.cells[period]);
        cells(tr, [...shown, dates.length === 1 ? shown[0] : item.total], item);
      }
      for (const family of data.rows.filter(row => dates.some(period => row.cells[period]))) {
        line(family);
        if (expanded.has(family.path[0])) for (const item of family.items.filter(row => dates.some(period => row.cells[period]))) line(item);
      }
      const totals = table.foot.insertRow();
      const label = node('th', 'Total');
      label.scope = 'row';
      totals.append(label);
      const visible = dates.map(period => data.months[period]);
      cells(totals, [...visible, dates.length === 1 ? visible[0] : data.total]);
      box.append(table.scroll);
      return box;
    }

    function drawMonthly() {
      const {data} = state;
      const {total, families, article, window: bounds, months} = data;
      const current = monthlySelection;
      const fromMatrix = current?.origin === 'matrix';
      const context = fromMatrix ? (current.period ? current.row.cells[current.period] : current.row.total) : total;
      const subtitle = node('p', dateLabel(context), 'general-context');
      results.append(headingBlock('Ventas x Familia mes a mes', subtitle),
        displayCards(context, [...families.map(title), article && title(article),
          'Período del informe · ' + isoDate(bounds[0]) + ' – ' + isoDate(bounds[1])]));
      const plot = panel('Ventas, costo y margen por mes', 'management-participation-monthly-plot');
      const rows = Object.entries(months).map(([key, value]) => {
        const overlay = fromMatrix && (!current.period || current.period === key) ? current.row.cells[key] : undefined;
        return {...value, name: monthName(key), key, highlight_sales: overlay?.sales, highlight_cost: overlay?.cost};
      });
      if (current) {
        const cleanup = button('Quitar selección', 'btn ghost');
        cleanup.onclick = () => { monthlySelection = null; draw(); };
        plot.append(cleanup);
      }
      if (rows.length) {
        plot.append(window.pacificSalesSummaryVisuals.salesCostAndMargin(rows, {
          amount, ratio, resizeSignal: resize.signal, highlight: fromMatrix,
          isActive: key => current?.origin === 'chart' && key === current.period,
          onActivate: index => {
            const {key} = rows[index];
            setMonthlySelection('chart', key);
            [...results.querySelectorAll('[data-chart-key]')].find(node => node.dataset.chartKey === key)?.focus({preventScroll: true});
          }
        }));
      } else plot.append(node('p', 'Sin movimientos para esta selección.', 'general-context'));
      const periods = current?.origin === 'chart' ? [current.period] : Object.keys(months);
      results.append(plot, drawMonthlyMatrix(data, periods));
    }

    function draw() {
      form.hidden = state.mode !== 'main';
      resize?.abort();
      resize = new AbortController();
      results.replaceChildren();
      if (state.mode === 'monthly') drawMonthly();
      else drawParticipation();
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      picker.close();
      history.length = 0;
      load({...initial(), filters: picker.selection()}, {filters: true});
    });
    clearFilters.onclick = () => {
      picker.reset();
      picker.close();
      history.length = 0;
      load(initial(), {filters: true});
    };
    return {root, show(visible) {
      if (opened === visible) return;
      opened = visible;
      root.hidden = !visible;
      if (visible && !state) load(initial(), {filters: true});
    }};
  }

  return {create};
})();
