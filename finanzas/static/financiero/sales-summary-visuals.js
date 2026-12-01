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

  function linkSelection(items, show, initial = 0) {
    let current;
    function select(i) {
      if (i === current) return;
      if (current !== undefined) {
        items[current].classList.remove('is-current');
        items[current].setAttribute('aria-pressed', 'false');
      }
      items[i].classList.add('is-current');
      items[i].setAttribute('aria-pressed', 'true');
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

  function donut(rows, total, {series, centerLabel, format, isVolume, note}) {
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
    const arcs = [];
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
        arc.addEventListener('click', () => select(i));
        plot.append(arc);
        arcs[i] = arc;
        offset += length;
      }
      const entry = html('li');
      const button = html('button', 'general-seller-key');
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', isVolume ? row.name + ': ' + series.map(entry => (
        entry.label + ' ' + entry.format(row[entry.key]))).join('; ') :
        row.name + ': ' + series[0].format(row.sales) + ' COP; margen ' + series[1].format(row.margin));
      const percent = isVolume ? series[1].format(row.share) : (value > 0
        ? series[1].format(String(value / positive)) : value < 0 ? 'Negativo' : '0 %');
      button.append(swatch(color), html('span', 'general-seller-name', row.name),
        html('span', 'general-seller-percent', percent));
      entry.append(button);
      list.append(entry);
      return button;
    });
    const select = linkSelection(selection, index => {
      arcs.forEach((arc, i) => arc.classList.toggle('is-current', i === index));
      detail.show(rows[index]);
    });
    const center = html('div', 'general-donut-center');
    center.append(html('span', null, centerLabel), html('strong', null, compact.format(Number(total))));
    center.title = format(total);
    figure.append(plot, center);
    aside.append(detail.root, list);
    root.append(aside, figure);
    if (signed || !positive) {
      root.append(html('p', 'general-chart-note', note || (isVolume
        ? 'La leyenda y el total incluyen las cantidades negativas. La dona dibuja las cantidades positivas.'
        : !positive ? 'No hay ventas positivas para dibujar. La leyenda conserva los importes de la selección.'
          : 'La dona reparte las ventas positivas. El total neto también incluye los saldos negativos.')));
    }
    return root;
  }

  function sellers(rows, total, amount, ratio) {
    return donut(rows, total, {centerLabel: 'Total neto · COP', format: value => amount(value) + ' COP',
      isVolume: false, series: [{key: 'sales', label: 'Ventas–NC · COP', color: 'var(--navy)', format: amount},
        {key: 'margin', label: 'Margen', color: 'var(--teal)', format: ratio}]});
  }

  function volume(rows, total, amount, ratio) {
    return donut(rows, total, {centerLabel: rows.length > 1 ? 'Suma de cantidades' : 'Cantidad neta',
      format: amount, isVolume: true,
      series: [{key: 'quantity', label: 'Cantidad neta', color: 'var(--navy)', format: amount},
        {key: 'share', label: 'Participación', color: 'var(--teal)', format: ratio}]});
  }

  function bankDebt(rows, total, amount, ratio) {
    return donut(rows, total, {centerLabel: 'Saldo final', format: amount, isVolume: true,
      note: 'La dona reparte los saldos positivos. La leyenda conserva los importes del corte.',
      series: [{key: 'balance', label: 'Saldo final', color: 'var(--navy)', format: amount},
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

  function columnPlot(rows, series, {amountLabel, plotLabel, start, end, width, selected, onSelect, reference}) {
    const lineSeries = series.filter(entry => entry.line);
    const barSeries = series.filter(entry => !entry.line);
    const lineOnly = barSeries.length === 0;
    const margins = rows.flatMap(row => lineSeries.map(entry => present(row[entry.key]))).filter(value => value !== null);
    const widthPer = (width - start - end) / rows.length;
    const gapBetweenBars = 6;
    const barWidth = lineOnly ? 0 :
      Math.min(17, Math.max(1, (widthPer - 4 - gapBetweenBars * (barSeries.length - 1)) / barSeries.length));
    const clusterWidth = barWidth * barSeries.length + gapBetweenBars * (barSeries.length - 1);
    const top = 30, height = 180, bottom = top + height;
    const plot = svg('svg', {viewBox: '0 0 ' + width + ' 261', class: 'general-ranking-svg',
      role: 'group', 'aria-label': plotLabel});
    plot.style.setProperty('--plot-width', width + 'px');
    const amounts = rows.flatMap(row => barSeries.map(entry => present(row[entry.key]))).filter(value => value !== null);
    const referenceAmount = reference ? present(reference.amount) : null;
    if (referenceAmount !== null) amounts.push(referenceAmount);
    const axis = lineOnly ? scale(margins, 3) : scale(amounts);
    const marginAxis = lineOnly ? axis : margins.length ? scale(margins, 3) : null;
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
      marks.append(svg('text', {x: start - 9, y: y(value) + 4, 'text-anchor': 'end'},
        lineOnly ? percentTick.format(value) : compact.format(value)));
    }
    if (marginAxis && !lineOnly) {
      marks.append(svg('text', {x: width - end + 8, y: 15}, '%'));
      for (const value of marginAxis.ticks) {
        marks.append(svg('text', {x: width - end + 8, y: y(value, marginAxis) + 4}, percentTick.format(value)));
      }
    }
    plot.append(marks);
    const items = rows.map((row, i) => {
      const center = x(i);
      const name = svg('text', {x: center, y: bottom + 18, 'text-anchor': 'middle', class: 'general-axis-label'});
      labelLines(row.axisName || row.name, widthPer - 13, measure).forEach((part, j) =>
        name.append(svg('tspan', {x: center, dy: j ? 13 : 0}, part)));
      const item = svg('g', {tabindex: 0, role: 'button', 'aria-pressed': 'false', class: 'general-chart-group',
        'aria-label': row.name + '; ' + series.map(s => s.label + ' ' + s.format(row[s.key])).join('; ')});
      item.append(svg('rect', {x: center - widthPer / 2 + 3, y: top - 2, width: widthPer - 6, height: height + 45,
        rx: 6, class: 'general-chart-highlight'}), name);
      for (const [j, entry] of barSeries.entries()) {
        const value = present(row[entry.key]);
        if (value === null) continue;
        const left = center - clusterWidth / 2 + j * (barWidth + gapBetweenBars);
        if (value === 0) {
          item.append(svg('line', {x1: left, x2: left + barWidth - 1, y1: baseline, y2: baseline,
            stroke: entry.color, 'stroke-width': 2, 'stroke-linecap': 'round'}));
        } else {
          item.append(svg('rect', {x: left, y: Math.min(y(value), baseline), width: barWidth,
            height: Math.abs(y(value) - baseline), rx: 3.5, fill: entry.color}));
        }
      }
      plot.append(item);
      return item;
    });
    for (const seriesLine of marginAxis ? lineSeries : []) {
      const line = svg('g', {'aria-hidden': 'true', class: 'general-margin-line'});
      line.style.setProperty('--series-color', seriesLine.color);
      let path = '', gap = true;
      for (const [i, row] of rows.entries()) {
        const value = present(row[seriesLine.key]);
        if (value === null) { gap = true; continue; }
        const point = [x(i), y(value, marginAxis)];
        path += (gap ? 'M' : 'L') + point.join(' ') + ' ';
        gap = false;
        line.append(svg('circle', {cx: point[0], cy: point[1], r: 3.8}));
      }
      line.prepend(svg('path', {d: path}));
      plot.append(line);
    }
    if (referenceAmount !== null) {
      const level = y(referenceAmount);
      const guide = svg('g', {class: 'general-chart-reference', role: 'img', 'aria-label': reference.label});
      guide.append(svg('line', {x1: start, x2: width - end, y1: level, y2: level}),
        svg('text', {x: start + 5, y: level - 5}, reference.label));
      plot.append(guide);
    }
    linkSelection(items, onSelect, selected);
    return plot;
  }

  function columns(rows, {series, amountLabel, className, region, plotLabel, minWidth = 0, categoryWidth, scrollNote,
                          resizeSignal, reference}) {
    const root = html('div', 'general-ranking-chart ' + className);
    const detail = readout(series);
    const frame = html('div', 'general-chart-viewport');
    frame.tabIndex = 0;
    frame.setAttribute('role', 'region');
    frame.setAttribute('aria-label', region);
    const lineSeries = series.filter(entry => entry.line);
    const lineOnly = lineSeries.length === series.length;
    const start = lineOnly ? 80 : 60;
    const end = !lineOnly && rows.some(row => lineSeries.some(entry => present(row[entry.key]) !== null)) ? 50 : 12;
    const minimum = Math.max(minWidth, start + rows.length * categoryWidth + end);
    let width = minimum;
    let selected = 0;
    function renderPlot() {
      const focused = [...frame.querySelectorAll('.general-chart-group')].indexOf(document.activeElement);
      const plot = columnPlot(rows, series, {amountLabel, plotLabel, start, end, width, selected, reference, onSelect(index) {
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

  function ranking(rows, {product, amount, ratio, quantity, resizeSignal}) {
    const series = [{key: 'prior', label: 'Ejecutado LY', color: 'var(--navy)', format: amount},
      {key: 'executed', label: 'Ejecutado', color: 'var(--orange)', format: amount}];
    if (!product) series.push({key: 'margin', label: 'Margen', color: 'var(--teal)', format: ratio, line: true});
    return columns(rows, {series, amountLabel: quantity ? 'Cantidad' : 'COP',
      className: product ? 'general-product-chart' : 'general-client-chart',
      region: product ? 'Columnas por producto' : 'Columnas y margen por cliente',
      plotLabel: product ? 'Comparativo por producto' : 'Comparativo y margen por cliente',
      minWidth: 330, categoryWidth: product ? 88 : 68, resizeSignal: product ? undefined : resizeSignal,
      scrollNote: 'Desplaza el gráfico para ver todas las categorías.'});
  }

  function quantityByDay(rows, amount, resizeSignal) {
    const series = [{key: 'quantity', label: 'Cantidad del día', color: 'var(--navy)', format: amount},
      {key: 'month_to_date', label: 'Acumulado del mes', color: 'var(--orange)', format: amount}];
    return columns(rows, {series, amountLabel: 'Cantidad', className: 'quantity-time-chart',
      region: 'Cantidades por fecha', plotLabel: 'Cantidad diaria y acumulada',
      categoryWidth: 68, resizeSignal, scrollNote: 'Desplaza el gráfico para ver todas las fechas.'});
  }

  return {sellers, ranking, volume, bankDebt, quantityByDay, columns, svg};
})();
