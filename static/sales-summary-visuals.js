'use strict';

window.pacificSalesSummaryVisuals = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const palette = ['var(--navy)', 'var(--orange)', 'var(--teal)', 'var(--slate)', '#e5ac89',
    '#628e8b', '#9bb9cf', '#bf5140', '#8ca66f', '#715884', '#e2b75d', '#597993'];
  const compact = new Intl.NumberFormat('es-CO', {notation: 'compact', maximumFractionDigits: 1});
  const percentTick = new Intl.NumberFormat('es-CO', {style: 'percent', maximumFractionDigits: 1});
  const present = value => value === null ? null : Number(value);

  function html(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function svg(tag, attributes, text) {
    const el = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function swatch(color, line = false) {
    const mark = html('span', 'general-chart-swatch' + (line ? ' general-chart-swatch-line' : ''));
    mark.style.setProperty('--series', color);
    mark.setAttribute('aria-hidden', 'true');
    return mark;
  }

  function seriesLegend(series) {
    const list = html('ul', 'general-chart-legend');
    for (const entry of series) {
      const item = html('li');
      item.append(swatch(entry.color, entry.line), document.createTextNode(entry.label));
      list.append(item);
    }
    return list;
  }

  function readout(series) {
    const root = html('div', 'general-chart-readout');
    const name = html('strong', 'general-chart-selected');
    const measures = html('dl');
    const values = series.map(entry => {
      const term = html('dt');
      term.append(swatch(entry.color, entry.line), document.createTextNode(entry.label));
      const value = html('dd');
      const pair = html('div');
      pair.append(term, value);
      measures.append(pair);
      return value;
    });
    root.append(name, measures);
    return {root, show(row) {
      name.textContent = row.name;
      for (const [i, entry] of series.entries()) values[i].textContent = entry.format(row[entry.key]);
    }};
  }

  function linkSelection(items, show, initial = 0, usePressed = true) {
    let current;
    function select(i) {
      if (i === current) return;
      if (current !== undefined) {
        items[current].classList.remove('is-current');
        if (usePressed) items[current].setAttribute('aria-pressed', 'false');
      }
      items[i].classList.add('is-current');
      if (usePressed) items[i].setAttribute('aria-pressed', 'true');
      current = i;
      show(i);
    }
    items.forEach((item, i) => {
      item.addEventListener('pointerenter', () => select(i));
      item.addEventListener('focus', () => select(i));
      item.addEventListener('click', () => select(i));
      if (item.namespaceURI === NS) {
        item.addEventListener('keydown', event => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          select(i);
        });
      }
    });
    select(initial);
    return select;
  }

  function donut(rows, total, {series, centerLabel, format, isVolume, interaction}) {
    const root = html('div', 'general-donut');
    const aside = html('div', 'general-donut-info');
    const figure = html('div', 'general-donut-figure');
    const detail = readout(series);
    const measure = series[0].key;
    const positive = rows.reduce((sum, row) => sum + Math.max(0, Number(row[measure])), 0);
    const signed = rows.some(row => Number(row[measure]) < 0);
    const plot = svg('svg', {viewBox: '0 0 256 256', 'aria-hidden': 'true', class: 'general-donut-svg'});
    plot.append(svg('circle', {cx: 128, cy: 128, r: 91, fill: 'none', stroke: 'var(--bg)', 'stroke-width': 40}));
    const circumference = 2 * Math.PI * 91;
    let offset = 0;
    let colorIndex = 0;
    const arcs = [], accents = [];
    const list = html('ul', 'general-seller-legend');
    const selection = rows.map((row, i) => {
      const value = Number(row[measure]);
      const color = value > 0 ? palette[colorIndex++ % palette.length] : 'var(--muted)';
      if (value > 0) {
        const length = value / positive * circumference;
        const gap = positive === value ? 0 : Math.min(5, length / 4);
        const arc = svg('circle', {cx: 128, cy: 128, r: 91, fill: 'none', stroke: color,
          'stroke-width': 38, transform: 'rotate(-90 128 128)', class: 'general-donut-slice',
          'stroke-dasharray': (length - gap) + ' ' + (circumference - length + gap),
          'stroke-dashoffset': -offset - gap / 2});
        arc.addEventListener('pointerenter', () => select(i));
        arc.addEventListener('click', event => {
          select(i);
          interaction?.pick(i, event);
        });
        plot.append(arc);
        arcs[i] = arc;
        if (interaction?.focus === 'chart') arc.classList.toggle('is-muted', !(interaction.isActive?.(i) ?? i === interaction.selected));
        if (interaction?.focus === 'matrix') {
          arc.classList.add('is-muted');
          const highlight = Math.min(value, Number(row.highlight));
          if (highlight > 0) {
            const emphasized = Math.max(0, length * highlight / value - gap);
            const accent = svg('circle', {cx: 128, cy: 128, r: 91, fill: 'none', stroke: color,
              'stroke-width': 38, transform: 'rotate(-90 128 128)', class: 'general-donut-highlight',
              'stroke-dasharray': emphasized + ' ' + (circumference - emphasized),
              'stroke-dashoffset': -offset - gap / 2, 'pointer-events': 'none'});
            accents.push(accent);
          }
        }
        offset += length;
      }
      const entry = html('li');
      const button = html('button', 'general-seller-key');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(interaction?.focus === 'chart' && (interaction.isActive?.(i) ?? i === interaction.selected)));
      if (interaction) button.addEventListener('click', event => interaction.pick(i, event));
      button.setAttribute('aria-label', isVolume ? row.name + ': ' + series.map(entry => (
        entry.label + ' ' + entry.format(row[entry.key]))).join(interaction ? ' · ' : '; ') :
        row.name + ': ' + series[0].format(row.sales) + ' COP; margen ' + series[1].format(row.margin));
      const percent = isVolume ? series[1].format(row.share) : (value > 0
        ? series[1].format(String(value / positive)) : value < 0 ? 'Negativo' : '0 %');
      button.append(swatch(color), html('span', 'general-seller-name', row.name),
        html('span', 'general-seller-percent', percent));
      entry.append(button);
      list.append(entry);
      return button;
    });
    plot.append(...accents);
    const select = linkSelection(selection, index => {
      arcs.forEach((arc, i) => arc.classList.toggle('is-current', i === index));
      detail.show(rows[index]);
    }, Math.max(0, interaction?.selected ?? 0), !interaction);
    const center = html('div', 'general-donut-center');
    center.append(html('span', null, centerLabel), html('strong', null, compact.format(Number(total))));
    center.title = format(total);
    figure.append(plot, center);
    aside.append(detail.root, list);
    root.append(aside, figure);
    if (signed || !positive) {
      root.append(html('p', 'general-chart-note', interaction
        ? 'La dona representa los valores positivos. La matriz conserva los saldos con su signo.'
        : isVolume
        ? 'La leyenda y el total incluyen las cantidades negativas. La dona dibuja las cantidades positivas.'
        : !positive ? 'No hay ventas positivas para dibujar. La leyenda conserva los importes de la selección.'
          : 'La dona reparte las ventas positivas. El total neto también incluye los saldos negativos.'));
    }
    return root;
  }

  function sellers(rows, total, amount, ratio, interaction) {
    return donut(rows, total, {centerLabel: 'Total neto · COP', format: value => amount(value) + ' COP',
      isVolume: false, interaction, series: [{key: 'sales', label: 'Ventas–NC · COP', color: 'var(--navy)', format: amount},
        {key: 'margin', label: 'Margen', color: 'var(--teal)', format: ratio}]});
  }

  function volume(rows, total, amount, ratio, options = {}) {
    return donut(rows, total, {centerLabel: options.centerLabel || (rows.length > 1 ? 'Suma de cantidades' : 'Cantidad neta'),
      format: amount, isVolume: true, interaction: options.interaction,
      series: [{key: 'quantity', label: options.label || 'Cantidad neta', color: 'var(--navy)', format: amount},
        {key: 'share', label: 'Participación', color: 'var(--teal)', format: ratio}]});
  }

  function familyDonut(rows, total, label, amount, ratio, interaction) {
    return donut(rows, total, {centerLabel: 'Total de la dona', format: amount, isVolume: true, interaction,
      series: [{key: 'value', label, color: 'var(--navy)', format: amount},
        {key: 'share', label: 'Participación', color: 'var(--teal)', format: ratio}]});
  }

  function scale(values, divisions = 4) {
    const max = Math.max(0, ...values);
    const min = Math.min(0, ...values);
    const raw = ((max - min) || 1) / divisions;
    const power = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].find(value => value * power >= raw) * power;
    const low = Math.floor(min / step);
    const high = Math.ceil((max || (!min ? 1 : 0)) / step);
    return {min: low * step, max: high * step,
      ticks: Array.from({length: high - low + 1}, (_, i) => (i + low) * step)};
  }

  function labelLines(name, limit, measure) {
    if (measure(name) <= limit) return [name];
    const ellipsis = text => {
      let clipped = text;
      while (clipped && measure(clipped.trimEnd() + '…') > limit) clipped = clipped.slice(0, -1);
      return clipped.trimEnd() + '…';
    };
    const words = name.split(' ');
    let first = '';
    while (words.length) {
      const next = first ? first + ' ' + words[0] : words[0];
      if (measure(next) > limit) break;
      first = next;
      words.shift();
    }
    if (!first) return [ellipsis(name)];
    const rest = words.join(' ');
    return [first, measure(rest) <= limit ? rest : ellipsis(rest)];
  }

  function columnPlot(rows, series, {amountLabel, plotLabel, start, end, width, selected, onSelect, onActivate, scaleRows, reference, references, activeDay, highlight, isActive}) {
    const lineSeries = series.find(entry => entry.line);
    const barSeries = series.filter(entry => !entry.line);
    const margins = lineSeries ? scaleRows.map(row => present(row[lineSeries.key])).filter(value => value !== null) : [];
    const widthPer = (width - start - end) / rows.length;
    const top = 30, height = 180, bottom = top + height;
    const plot = svg('svg', {viewBox: '0 0 ' + width + ' 261', class: 'general-ranking-svg',
      role: 'group', 'aria-label': plotLabel});
    plot.style.setProperty('--plot-width', width + 'px');
    const amounts = scaleRows.flatMap(row => barSeries.map(entry => present(row[entry.key]))).filter(value => value !== null);
    const axis = scale(amounts);
    const marginAxis = margins.length ? scale(margins, 3) : null;
    const y = (value, s = axis) => bottom - (value - s.min) / (s.max - s.min) * height;
    const x = i => start + (i + .5) * widthPer;
    const baseline = y(0);
    const textMetrics = document.createElement('canvas').getContext('2d');
    textMetrics.font = '700 11px Roboto, Arial, sans-serif';
    const measure = text => textMetrics.measureText(text).width;
    const marks = svg('g', {'aria-hidden': 'true', class: 'general-chart-axis'});
    marks.append(svg('text', {x: start - 9, y: 15, 'text-anchor': 'end'}, amountLabel));
    for (const value of axis.ticks) {
      marks.append(svg('line', {x1: start, x2: width - end, y1: y(value), y2: y(value),
        class: value === 0 ? 'general-chart-zero' : 'general-chart-gridline'}));
      marks.append(svg('text', {x: start - 9, y: y(value) + 4, 'text-anchor': 'end'}, compact.format(value)));
    }
    if (marginAxis) {
      marks.append(svg('text', {x: width - end + 8, y: 15}, '%'));
      for (const value of marginAxis.ticks) {
        marks.append(svg('text', {x: width - end + 8, y: y(value, marginAxis) + 4}, percentTick.format(value)));
      }
    }
    if (reference != null) {
      marks.append(svg('line', {x1: start, x2: width - end, y1: y(Number(reference)), y2: y(Number(reference)),
        class: 'finance-quantity-average'}));
    }
    for (const [label, value, color] of references) {
      const at = y(Number(value));
      const guide = svg('line', {x1: start, x2: width - end, y1: at, y2: at, stroke: color,
        'stroke-width': 1.4, 'stroke-dasharray': '5 4', class: 'quantity-reference'});
      guide.append(svg('title', {}, label));
      marks.append(guide);
    }
    plot.append(marks);
    const items = rows.map((row, i) => {
      const center = x(i);
      const name = svg('text', {x: center, y: bottom + 18, 'text-anchor': 'middle', class: 'general-axis-label'});
      labelLines(row.name, widthPer - 13, measure).forEach((part, j) =>
        name.append(svg('tspan', {x: center, dy: j ? 13 : 0}, part)));
      const item = svg('g', {tabindex: 0, role: 'button', 'aria-pressed': 'false', class: 'general-chart-group',
        'aria-label': row.name + '; ' + series.map(s => s.label + ' ' + s.format(row[s.key])).join('; ')});
      if (isActive) {
        item.dataset.chartKey = row.key;
        item.setAttribute('aria-pressed', String(isActive(row.key)));
      }
      item.append(svg('rect', {x: center - widthPer / 2 + 3, y: top - 2, width: widthPer - 6, height: height + 45,
        rx: 6, class: 'general-chart-highlight'}), name);
      for (const [j, entry] of barSeries.entries()) {
        const value = present(row[entry.key]);
        if (value === null) continue;
        const left = center + (barSeries.length === 1 ? -8.5 : j === 0 ? -20 : 3);
        const opacity = highlight || (activeDay != null && row.day !== activeDay) ? 0.4 : 1;
        const drawBar = (amount, alpha, extra = {}) => {
          if (amount === 0) {
            item.append(svg('line', {x1: left, x2: left + 16, y1: baseline, y2: baseline,
              stroke: entry.color, 'stroke-width': 2, 'stroke-linecap': 'round', opacity: alpha, ...extra}));
          } else {
            item.append(svg('rect', {x: left, y: Math.min(y(amount), baseline), width: 17,
              height: Math.abs(y(amount) - baseline), rx: 3.5, fill: entry.color, opacity: alpha, ...extra}));
          }
        };
        drawBar(value, opacity);
        const overlay = highlight ? present(row['highlight_' + entry.key]) : null;
        if (overlay !== null) drawBar(overlay, 1, {class: 'finance-quantity-highlight'});
      }
      plot.append(item);
      return item;
    });
    if (marginAxis) {
      const line = svg('g', {'aria-hidden': 'true', class: 'general-margin-line'});
      let path = '', gap = true;
      for (const [i, row] of rows.entries()) {
        const value = present(row[lineSeries.key]);
        if (value === null) { gap = true; continue; }
        const point = [x(i), y(value, marginAxis)];
        path += (gap ? 'M' : 'L') + point.join(' ') + ' ';
        gap = false;
        line.append(svg('circle', {cx: point[0], cy: point[1], r: 3.8}));
      }
      line.prepend(svg('path', {d: path}));
      plot.append(line);
    }
    linkSelection(items, onSelect, selected, !isActive);
    if (onActivate) items.forEach((item, index) => {
      item.addEventListener('click', event => onActivate(index, event));
      item.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') onActivate(index, event);
      });
    });
    return plot;
  }

  function columns(rows, {series, amountLabel, className, region, plotLabel, minWidth = 0, categoryWidth, scrollNote,
                          resizeSignal, scaleRows = rows, initial = 0, onActivate, reference, references = [], activeDay, highlight, isActive}) {
    const root = html('div', 'general-ranking-chart ' + className);
    const detail = readout(series);
    const frame = html('div', 'general-chart-viewport');
    frame.tabIndex = 0;
    frame.setAttribute('role', 'region');
    frame.setAttribute('aria-label', region);
    const lineSeries = series.find(entry => entry.line);
    const start = 60;
    const end = lineSeries && scaleRows.some(row => row[lineSeries.key] !== null) ? 50 : 12;
    const minimum = Math.max(minWidth, start + rows.length * categoryWidth + end);
    let width = minimum;
    let selected = initial;
    function renderPlot() {
      const focused = [...frame.querySelectorAll('.general-chart-group')].indexOf(document.activeElement);
      const plot = columnPlot(rows, series, {amountLabel, plotLabel, start, end, width, selected, scaleRows, onActivate, reference, references, activeDay, highlight, isActive, onSelect(index) {
        selected = index;
        detail.show(rows[index]);
      }});
      frame.replaceChildren(plot);
      if (focused !== -1) plot.querySelectorAll('.general-chart-group')[focused].focus({preventScroll: true});
    }
    renderPlot();
    root.append(seriesLegend(series), detail.root, frame);
    const note = scrollNote && (resizeSignal || rows.length > 7)
      ? html('p', 'general-chart-note', scrollNote) : null;
    if (note) root.append(note);
    if (resizeSignal) {
      const observer = new ResizeObserver(([entry]) => {
        const available = entry.contentRect.width;
        if (!available) return;
        if (note) note.hidden = available >= minimum;
        const next = Math.max(minimum, available);
        if (next !== width) {
          width = next;
          renderPlot();
        }
      });
      if (note) note.hidden = true;
      observer.observe(frame);
      resizeSignal.addEventListener('abort', () => observer.disconnect(), {once: true});
    }
    return root;
  }

  function ranking(rows, {product, amount, ratio, quantity, resizeSignal, currentInBlue = false, onActivate, isActive, highlight}) {
    const series = [{key: 'prior', label: 'Ejecutado LY', color: currentInBlue ? 'var(--orange)' : 'var(--navy)', format: amount},
      {key: 'executed', label: 'Ejecutado', color: currentInBlue ? 'var(--navy)' : 'var(--orange)', format: amount}];
    if (!product) series.push({key: 'margin', label: 'Margen', color: 'var(--teal)', format: ratio, line: true});
    return columns(rows, {series, amountLabel: quantity ? 'Cantidad' : 'COP',
      className: product ? 'general-product-chart' : 'general-client-chart',
      region: product ? 'Columnas por producto' : 'Columnas y margen por cliente',
      plotLabel: product ? 'Comparativo por producto' : 'Comparativo y margen por cliente',
      minWidth: 330, categoryWidth: product ? 88 : 68, resizeSignal: product && !currentInBlue ? undefined : resizeSignal,
      onActivate, isActive, highlight,
      scrollNote: 'Desplaza el gráfico para ver todas las categorías.'});
  }

  function managementRanking(rows, {amount, ratio, resizeSignal, onActivate, isActive}) {
    const series = [{key: 'executed', label: 'Ventas', color: 'var(--navy)', format: amount},
      {key: 'prior', label: 'Ventas LY', color: 'var(--orange)', format: amount},
      {key: 'margin', label: 'Margen', color: 'var(--teal)', format: ratio, line: true}];
    return columns(rows, {series, amountLabel: 'COP', className: 'general-client-chart management-ranking',
      region: 'Columnas y margen por cliente', plotLabel: 'Ventas, ventas LY y margen por cliente',
      minWidth: 330, categoryWidth: 68, resizeSignal, isActive, onActivate,
      scrollNote: 'Desplaza el gráfico para ver todas las categorías.'});
  }

  function quantityByDay(rows, amount, resizeSignal, options = {}) {
    const series = [{key: 'quantity', label: 'Cantidad del día', color: 'var(--navy)', format: amount},
      {key: 'month_to_date', label: 'Acumulado del mes', color: 'var(--orange)', format: amount}];
    return columns(rows, {series, amountLabel: options.amountLabel || 'Cantidad', className: 'quantity-time-chart',
      region: 'Cantidades por fecha', plotLabel: 'Cantidad diaria y acumulada',
      categoryWidth: options.categoryWidth || 68, resizeSignal, scrollNote: 'Desplaza el gráfico para ver todas las fechas.',
      reference: options.reference, references: options.references, onActivate: options.onActivate, activeDay: options.activeDay,
      initial: Math.max(0, rows.findIndex(row => row.day === options.activeDay)), highlight: options.highlight});
  }

  function clientSalesAndMargin(rows, amount, ratio, resizeSignal, interaction = {}) {
    const series = [{key: 'sales', label: 'Ventas', color: 'var(--navy)', format: amount},
      {key: 'margin', label: 'Margen', color: 'var(--teal)', format: ratio, line: true}];
    return columns(rows, {series, amountLabel: 'COP', className: 'general-client-chart',
      region: 'Ventas y margen por cliente', plotLabel: 'Columnas y margen por cliente', minWidth: 330,
      categoryWidth: 68, resizeSignal, onActivate: interaction.onActivate, isActive: interaction.isActive,
      scrollNote: 'Desplaza el gráfico para ver todas las categorías.'});
  }

  function salesCostAndMargin(rows, {amount, ratio, resizeSignal, onActivate, isActive, highlight}) {
    const series = [{key: 'sales', label: 'Ventas', color: 'var(--navy)', format: amount},
      {key: 'cost', label: 'Costo', color: 'var(--slate)', format: amount},
      {key: 'margin', label: 'Margen', color: 'var(--teal)', format: ratio, line: true}];
    return columns(rows, {series, amountLabel: 'COP', className: 'management-ranking',
      region: 'Ventas, costo y margen por mes', plotLabel: 'Ventas, costo y margen por mes', minWidth: 330,
      categoryWidth: 78, resizeSignal, onActivate, isActive, highlight, scrollNote: 'Desplaza el gráfico para ver todos los meses.'});
  }

  function clientPareto(rows, {amount, ratio, resizeSignal, scaleRows, initial, onActivate, highlight, isActive}) {
    const series = [{key: 'sales', label: 'Ventas', color: 'var(--navy)', format: amount},
      {key: 'cumulative', label: 'Pareto', color: 'var(--teal)', format: ratio, line: true}];
    return columns(rows, {series, amountLabel: 'COP', className: 'general-client-chart', region: 'Pareto de clientes',
      plotLabel: 'Ventas y participación acumulada por cliente', categoryWidth: 58, minWidth: 330,
      resizeSignal, scaleRows, initial, onActivate, highlight, isActive,
      scrollNote: 'Desplaza el gráfico para ver las categorías de la página.'});
  }

  function productsByMargin(rows, amount, ratio, interaction = {}) {
    const sales = {key: 'sales', label: 'Ventas', color: 'var(--navy)', format: amount};
    const series = [sales, {key: 'margin', label: 'Margen', color: 'var(--teal)', format: ratio, line: true}];
    if (interaction.highlight) series.push({key: 'highlight_sales', label: 'Ventas resaltadas', color: 'var(--navy)', format: amount});
    const detail = readout(series);
    const root = html('div', 'general-ranking-chart family-products-chart');
    const list = html('ul', 'family-product-list');
    list.setAttribute('aria-label', 'Ventas por producto');
    const values = rows.flatMap(row => [Number(row.sales), Number(row.highlight?.sales ?? 0)]);
    const scale = Math.max(1, ...values.map(Math.abs));
    const hasNegative = values.some(value => value < 0);
    if (hasNegative) root.classList.add('family-products-with-negative');
    root.classList.toggle('family-products-highlighted', Boolean(interaction.highlight));
    function bar(amount, className) {
      const fill = html('span', className);
      const value = Number(amount);
      fill.style.inlineSize = Math.abs(value) / scale * (hasNegative ? 50 : 100) + '%';
      fill.toggleAttribute('data-negative', value < 0);
      return fill;
    }
    const items = rows.map((row, index) => {
      const entry = html('li');
      const button = html('button', 'family-product-bar');
      button.type = 'button';
      button.setAttribute('aria-label', row.name + ', Ventas ' + amount(row.sales) + ', Margen ' + ratio(row.margin));
      if (interaction.onActivate) {
        button.dataset.chartKey = row.key;
        button.setAttribute('aria-pressed', String(Boolean(interaction.isActive?.(row.key))));
        button.addEventListener('click', event => interaction.onActivate(index, event));
      }
      const track = html('span', 'family-product-track');
      track.setAttribute('aria-hidden', 'true');
      track.append(bar(row.sales, 'family-product-fill'));
      if (interaction.highlight && row.highlight) {
        track.append(bar(row.highlight.sales, 'family-product-fill family-product-highlight'));
      }
      button.append(html('span', 'family-product-name', row.name), track, html('span', 'family-product-total', amount(row.sales)));
      entry.append(button);
      list.append(entry);
      return button;
    });
    linkSelection(items, index => detail.show({...rows[index], highlight_sales: rows[index].highlight?.sales ?? null}),
      Math.max(0, rows.findIndex(row => interaction.isActive?.(row.key))), !interaction.onActivate);
    root.append(detail.root, list);
    return root;
  }

  return {sellers, ranking, managementRanking, volume, familyDonut, quantityByDay, clientSalesAndMargin, salesCostAndMargin,
    clientPareto, productsByMargin, svg};
})();
