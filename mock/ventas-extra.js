'use strict';

(() => {
  const {lines, instance, months, years, scope, group, values, sum, fix, interval, priorMonth, two, ratio, queryRows, optionData} =
    window.pacificDemoSalesData;
  const byName = new Intl.Collator('es-CO', {numeric: true, sensitivity: 'base'});
  const source = '/api/v1/sales/';
  const periodSales = group(lines, 'period');

  const amount = rows => rows.length ? fix(sum(rows, 'sales')) : null;
  const pair = (rows, prior) => ({sales: amount(rows), prior: amount(prior)});
  const invalid = message => new Response(JSON.stringify({error: {message}}), {
    status: 422, headers: {'Content-Type': 'application/json'},
  });

  function ranked(current, prior, field) {
    const present = group(current, field);
    const earlier = group(prior, field);
    const names = [...new Set([...present.keys(), ...earlier.keys()])];
    names.sort((a, b) => Number(!present.has(a)) - Number(!present.has(b)) ||
      sum(present.get(b) ?? [], 'sales') - sum(present.get(a) ?? [], 'sales') || byName.compare(a, b));
    return names.map(name => [name, present.get(name) ?? [], earlier.get(name) ?? []]);
  }

  function annualDetail([current, prior], dimension) {
    return ranked(current, prior, dimension).map(([name, rows, earlier]) => ({
      name,
      ...pair(rows, earlier),
      sellers: ranked(rows, earlier, 'seller').map(([name, rows, previous]) => ({name, ...pair(rows, previous)})),
    }));
  }

  function monthlyValues([current, prior], periods, focus = null) {
    const present = group(current, 'period');
    const earlier = group(prior, 'period');
    const overlay = focus?.map(rows => group(rows, 'period'));
    return periods.map(period => ({
      period, ...pair(present.get(period) ?? [], earlier.get(period) ?? []),
      ...(overlay ? {highlight: pair(...overlay.map(groups => groups.get(period) ?? []))} : {}),
    }));
  }

  function sellersByPeriod([current, prior], periods, barFocus, monthFocus) {
    return ranked(current, prior, 'seller').map(([name, rows, previous]) => {
      const mark = focus => focus?.map(part => part.filter(row => row.seller === name));
      return {
        name, ...pair(rows, previous),
        months: monthlyValues([rows, previous], periods, mark(monthFocus)),
        ...(barFocus ? {highlight: pair(...mark(barFocus))} : {}),
      };
    });
  }

  const highlights = {
    'month-chart': ['seller', 'seller-month'],
    table: ['seller-month'],
    matrix: ['seller'],
    seller: ['month-chart', 'seller-month'],
    'seller-month': ['month-chart'],
  };

  function annualReport(params, budget) {
    const year = params.get('year') ?? years.at(-1);
    const month = params.get('month');
    const periods = months.filter(value => value.startsWith(year));
    if (!periods.length || (month && !periods.includes(month))) return invalid('El período no está en la demostración.');

    const current = periods.flatMap(period => periodSales.get(period) ?? []);
    const comparison = periods.map(priorMonth).filter(period => periodSales.has(period));
    // Keep LY dates as their original dates, but align periods vertically on the current-year axis.
    const prior = periods.flatMap(period => (periodSales.get(priorMonth(period)) ?? []).map(row => ({...row, period})));
    const base = [current, prior];

    if (!budget) {
      const detail = month ? base.map(rows => rows.filter(row => row.period === month)) : base;
      return {
        instance_id: instance, year, month, currency: 'COP', scopes: periods.map(scope),
        comparison_scopes: comparison.map(scope), total: pair(...base), months: monthlyValues(base, periods),
        sellers: sellersByPeriod(base, periods),
        detail: {total: pair(...detail), units: annualDetail(detail, 'business_unit'),
          centers: annualDetail(detail, 'operating_center')},
      };
    }
    const origin = params.get('origin');
    const markTexts = params.getAll('mark');
    let marks;
    try {
      marks = markTexts.map(value => JSON.parse(value));
    } catch {
      return invalid('Revisa la selección de la comparativa.');
    }
    const shape = {
      table: ['period'], 'month-chart': ['period'], matrix: ['business_unit', 'seller'],
      seller: ['seller'], 'seller-month': ['seller', 'period'],
    };
    const levels = shape[origin];
    if ((origin && !levels) || (!origin && marks.length) ||
      (origin && (!marks.length || marks.some(path => !Array.isArray(path) ||
        !path.length || path.length > levels.length || path.some(value => typeof value !== 'string'))))) {
      return invalid('Revisa la selección de la comparativa.');
    }
    const focus = origin ? base.map(rows => rows.filter(row =>
      marks.some(path => path.every((value, index) => row[levels[index]] === value)))) : base;
    const forMatrix = origin === 'matrix' ? base : focus;
    const forTable = origin === 'table' ? base : focus;
    const emphasis = new Set(highlights[origin]);
    const table = monthlyValues(forTable, periods).filter(row => row.sales !== null || row.prior !== null);
    table.sort((a, b) => Number(a.sales) - Number(b.sales) || byName.compare(a.period, b.period));
    return {
      view: 'budget-annual', company: 1, instance_id: instance, published_months: months.length, year, years,
      periods, comparison_periods: comparison, dates: interval(focus[0]), year_dates: interval(current), origin, marks,
      total: pair(...forTable), detail: {total: pair(...forMatrix), units: annualDetail(forMatrix, 'business_unit')},
      months: table,
      monthly_bars: monthlyValues(origin === 'matrix' ? focus : base, periods, emphasis.has('month-chart') ? focus : null),
      sellers: sellersByPeriod(origin === 'seller-month' ? focus : base, periods, emphasis.has('seller') ? focus : null),
      seller_months: sellersByPeriod(origin === 'matrix' ? focus : base, periods, null,
        emphasis.has('seller-month') ? focus : null),
    };
  }

  const invoiceRows = lines.map(row => {
    const year = row.period.slice(0, 4);
    const month = row.period.slice(5, 7);
    const elapsed = Date.parse(row.date + 'T00:00:00Z') - Date.parse(year + '-01-01T00:00:00Z');
    const startDay = new Date(year + '-01-01T00:00:00Z').getUTCDay();
    return {...row, year, month, quarter: String(Math.ceil(Number(month) / 3)),
      week: two(Math.floor((elapsed / 86400000 + startDay) / 7) + 1), document: row.id, kind: row.document_type};
  });

  const invoiceAxes = {unit: ['business_unit', 'seller', 'customer'], calendar: ['quarter', 'month', 'customer', 'week']};
  const invoiceMarks = {
    unit: [...invoiceAxes.unit, 'document'], calendar: [...invoiceAxes.calendar, 'document'],
    seller: ['seller', 'kind'], month: ['month'],
  };
  const distinct = rows => new Set(rows.map(row => row.document)).size;
  const countGroups = (rows, field) => Object.fromEntries([...group(rows, field)].map(([name, part]) => [name, distinct(part)]));

  function invoiceCounts(rows) {
    return {
      total: distinct(rows),
      years: countGroups(rows, 'year'),
      types: Object.fromEntries([...group(rows, 'year')].map(([year, part]) => [year, countGroups(part, 'kind')])),
    };
  }

  function invoiceMatrix(rows, levels, byCount = false) {
    const [axis = 'document', ...children] = levels;
    const result = [...group(rows, axis)].map(([name, part]) => ({
      name, values: invoiceCounts(part), expandable: axis !== 'document',
      ...(axis === 'quarter' ? {children: invoiceMatrix(part, children)} : {}),
    }));
    return result.sort((a, b) => (byCount ? b.values.total - a.values.total : 0) || byName.compare(a.name, b.name));
  }

  function documentChart(rows) {
    const series = [...group(rows, 'seller')].map(([name, part]) => ({
      name, values: countGroups(part, 'kind'), total: distinct(part),
    }));
    return {types: values(rows, 'kind'), rows: series.sort((a, b) => b.total - a.total || byName.compare(a.name, b.name))};
  }

  function monthsChart(rows) {
    return Object.entries(countGroups(rows, 'month')).sort(([a], [b]) => byName.compare(a, b))
      .map(([month, count]) => ({month, count}));
  }

  function documentReport(endpoint, params, budget) {
    const selectedYears = params.getAll('year').sort(byName.compare);
    if (!selectedYears.length || selectedYears.some(year => !years.includes(year))) {
      return invalid('Selecciona un año disponible en la demostración.');
    }
    const periods = months.filter(period => selectedYears.includes(period.slice(0, 4)));
    const cohort = invoiceRows.filter(row => selectedYears.includes(row.year));
    const scope = {view: endpoint, instance_id: instance, company: 1, periods, years: selectedYears};
    if (endpoint.endsWith('-options')) {
      return {...scope, years, customers: values(cohort, 'customer'), first_period: months[0], last_period: months.at(-1)};
    }
    const base = cohort.filter(row => !params.has('customer') || row.customer === params.get('customer'));
    let marks;
    try {
      marks = params.getAll('select').map(value => JSON.parse(value));
    } catch {
      return invalid('Revisa la selección de documentos.');
    }
    const visual = marks[0]?.visual;
    const levels = invoiceMarks[visual];
    if (marks.length && (!budget || !levels || marks.some(mark => mark?.visual !== visual ||
      !Array.isArray(mark.path) || !mark.path.length || mark.path.length > levels.length))) {
      return invalid('Revisa la selección de documentos.');
    }
    const focus = marks.length ? base.filter(row => marks.some(mark =>
      (!mark.year || row.year === mark.year) && (!mark.kind || row.kind === mark.kind)
      && mark.path.every((value, index) => row[levels[index]] === value))) : base.filter(row =>
      (!params.has('seller') || row.seller === params.get('seller')) &&
      (!params.has('type') || row.kind === params.get('type')));
    const unit = visual === 'unit' ? base : focus;
    const calendar = visual === 'calendar' ? base : focus;
    const branch = params.get('matrix');
    const branchPath = params.getAll('path');
    if (branch) {
      const axes = invoiceAxes[branch];
      if (!axes || !branchPath.length || branchPath.length > axes.length) return invalid('La rama no está disponible.');
      const records = (branch === 'unit' ? unit : calendar).filter(row =>
        branchPath.every((name, index) => row[axes[index]] === name));
      return {...scope, rows: invoiceMatrix(records, axes.slice(branchPath.length))};
    }
    function matrixData(name, rows) {
      const columns = selectedYears.map(year => ({year, types: values(rows.filter(row => row.year === year), 'kind')}));
      return {
        columns: budget ? columns.filter(column => column.types.length) : columns,
        total: invoiceCounts(rows), rows: invoiceMatrix(rows, invoiceAxes[name], name === 'unit'),
      };
    }

    const chart = documentChart(visual === 'calendar' ? focus : base);
    if (visual === 'unit' || visual === 'month') chart.highlight = documentChart(focus).rows;
    const dates = interval(focus);
    return {
      ...scope, from: dates.first, until: dates.last,
      cards: {documents: distinct(focus), invoices: distinct(focus.filter(row => row.kind === 'Factura')),
        returns: distinct(focus.filter(row => row.kind === 'Nota crédito')), customers: values(focus, 'customer').length},
      chart, unit: matrixData('unit', unit), calendar: matrixData('calendar', calendar),
      ...(budget ? {monthly_chart: monthsChart(visual === 'unit' ? focus : base),
        monthly_highlight: visual === 'calendar' || visual === 'seller' ? monthsChart(focus) : null} : {}),
    };
  }

  function page(rows, params, size = 30) {
    const offset = Math.max(0, Number(params.get('offset')) || 0);
    return {offset, size, total: rows.length, rows: rows.slice(offset, offset + size)};
  }

  function detailMeasures(rows) {
    const sales = sum(rows, 'sales'), cost = sum(rows, 'cost'), quantity = sum(rows, 'quantity');
    return {
      sales: rows.length ? fix(sales) : null, cost: fix(cost), qty: fix(quantity), gross: fix(sales),
      discount: fix(0), tax: fix(0), margin: ratio(sales - cost, sales),
      unit_price: quantity ? fix(sales / quantity) : null,
    };
  }

  function annualParticipation(params) {
    const business = params.get('business'), seller = params.get('seller'), parent = params.get('parent');
    const level = params.get('level') ?? 'item';
    const axes = {item: ['product'], customers: ['customer'], pairs: ['product', 'customer']}[level];
    if (!axes) return invalid('El nivel de participación no está disponible.');
    const rows = queryRows(params);
    const families = params.getAll('focus_family');
    const subset = rows.filter(row => (!families.length || families.includes(row.family)) &&
      (!parent || row.product === parent) && (!params.has('detail') || row.family === params.get('detail')));
    let marks;
    try {
      marks = params.getAll('focus_item').map(text => JSON.parse(text));
    } catch {
      return invalid('Revisa la selección de participación.');
    }
    const highlighted = marks.length ? subset.filter(row => marks.some(path =>
      Array.isArray(path) && path.every((name, index) => row[axes[index]] === name))) : null;

    function participation(items, axis, focus = null) {
      const selections = group(items, row => JSON.stringify(axis.map(field => row[field])));
      const picked = focus ? group(focus, row => JSON.stringify(axis.map(field => row[field]))) : new Map();
      const base = sum(items, 'sales');
      return [...selections].map(([encoded, part]) => {
        const path = JSON.parse(encoded);
        const active = picked.get(encoded);
        return {
          path, name: path.join(' · '), ...detailMeasures(part), participation: ratio(sum(part, 'sales'), base),
          ...(active ? {highlight: {...detailMeasures(active), participation: ratio(sum(active, 'sales'), sum(focus, 'sales'))}} : {}),
        };
      }).sort((a, b) => Number(b.sales) - Number(a.sales) || byName.compare(a.name, b.name));
    }

    const display = highlighted ?? subset;
    return {
      view: 'budget-participation', company: 1, instance_id: instance, business, seller,
      level, parent, active_family: values(display, 'family').length === 1 ? display[0].family : null,
      active_item: values(display, 'product').length === 1 ? display[0].product : null,
      families: participation(rows, ['family'], highlighted), items: page(participation(subset, axes), params, 24),
      period: interval(display), options: optionData(rows),
    };
  }

  const invoiceDetailFields = ['kind', 'consecutive', 'day', 'business', 'document', 'item', 'description', 'unit', 'seller'];

  function annualSalesDetail(params) {
    const rows = queryRows(params);
    const family = params.get('family_pick');
    const business = params.get('business');
    const seller = params.get('seller');
    const kind = params.get('kind');
    const kindBusiness = params.get('kind_business');
    const familyRows = rows.filter(row => !family || row.family === family);
    const eligible = familyRows.filter(row => (!kind || row.document_type === kind) &&
      (!kindBusiness || row.business_unit === kindBusiness));
    const documents = eligible.map(row => ({
      kind: row.document_type, consecutive: row.id, day: row.date, business: row.business_unit,
      document: row.customer, item: row.product, description: row.product, unit: row.unit, seller: row.seller,
      ...detailMeasures([row]),
    }));
    const picked = params.get('document_pick');
    const documentIndex = picked ? documents.findIndex(row =>
      JSON.stringify(invoiceDetailFields.map(key => row[key])) === picked) : -1;
    const typeScope = documentIndex >= 0 ? [eligible[documentIndex]] : familyRows;
    const summary = (items, axis) => [...group(items, axis)].map(([name, part]) => ({
      name, ...detailMeasures(part),
    })).sort((a, b) => byName.compare(a.name, b.name));

    let sort;
    try {
      sort = JSON.parse(params.get('sort') ?? '["document","asc"]');
      if (!Array.isArray(sort) || sort.length !== 2 || !['asc', 'desc'].includes(sort[1])) throw new Error();
    } catch {
      return invalid('No se pudo ordenar el detalle de ventas.');
    }
    const [column, direction] = sort;
    documents.sort((a, b) => {
      const compare = invoiceDetailFields.includes(column) ? byName.compare(a[column], b[column]) : Number(a[column]) - Number(b[column]);
      return direction === 'desc' ? -compare : compare;
    });
    const families = family ? rows : picked ? typeScope : eligible;
    return {
      view: 'budget-participation-documents', company: 1, instance_id: instance, business, seller,
      period: interval(rows), sort,
      types: summary(typeScope, 'document_type'), families: summary(families, 'family'),
      type_children: Object.fromEntries([...group(typeScope, 'document_type')].map(([name, part]) =>
        [name, summary(part, 'business_unit')])),
      scope_total: detailMeasures(typeScope), family_total: detailMeasures(families), total: detailMeasures(eligible),
      documents: page(documents, params, 50),
    };
  }


  window.pacificDemo.register('ventas-extra', (path, params) => {
    if (!path.startsWith(source)) return undefined;
    const endpoint = path.slice(source.length);
    if (endpoint === 'annual-comparison' || endpoint === 'budget-annual') return annualReport(params, endpoint === 'budget-annual');
    if (endpoint === 'budget-annual/detail') return annualParticipation(params);
    if (endpoint === 'budget-annual/sales') return annualSalesDetail(params);
    if (/^(budget-)?invoice-(count|options)$/.test(endpoint)) return documentReport(endpoint, params, endpoint.startsWith('budget-'));
    return undefined;
  });
})();