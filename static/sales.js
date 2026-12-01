"use strict";

const ui = Object.fromEntries(Array.from(document.querySelectorAll("[id]"), element => [element.id, element]));
const routePrefix = "/api/v1/sales";
const RETAINED_SOURCE_MODE = "demo_fixture";
const FEBRUARY_SOURCE_MODE = "retained_h203_local";
const RETAINED_HISTORY = "retained_historical_sales";
const RETAINED_2026 = "retained_h213_local";
const LAB_SOURCE_MODE = "dwh_fixture_local";
const DWH_SOURCE_MODE = "dwh_session_read";
const identityFields = [
  "api_contract", "module", "instance_id", "source_mode", "dataset_id",
  "cohort_id", "version_id", "capture_id", "semantic_projection_version",
  "manifest_sha256", "source_fingerprint", "projection_contract_sha256", "filter_contract_sha256",
];
const filters = {
  document_type: "Tipo de documento",
  document_class: "Clase de documento",
  document_status: "Estado documental",
  operating_center: "Centro de operación",
  seller: "Vendedor",
  customer: "Cliente",
  warehouse: "Bodega",
  item_extension: "Artículo (extensión)",
  inventory_type: "Tipo de inventario",
  business_unit: "Unidad de negocio",
  cost_center: "Centro de costo",
  currency_context: "Contexto monetario",
  movement_unit: "Unidad de movimiento",
};
const primaryFilters = new Set(["document_type", "document_status", "operating_center"]);
const monetaryMetrics = [
  ["sales_net_nc", "Ventas − NC", "Neto de movimiento con signo según la regla de notas crédito."],
  ["cost_nc", "Costo − NC", "Costo de movimiento con signo según la regla de notas crédito."],
  ["margin_ratio_of_sums", "Margen", "Razón entre el resultado y las ventas de toda la selección."],
];
const metricStates = {
  EMPTY_SELECTION: "Sin movimientos",
  BLANK_ZERO_SALES: "Ventas netas iguales a cero",
  BLANK_BY_RETAINED_ZERO_SALES_RULE_LOCAL: "Ventas netas iguales a cero",
  NOT_ACQUIRED: "No disponible en la captura",
  NOT_SUPPORTED: "Total único no disponible",
  UNKNOWN_INPUTS: "Componentes desconocidos",
};
const intFormat = new Intl.NumberFormat("es-CO");
const dateFormat = new Intl.DateTimeFormat("es-CO", {day: "numeric", month: "long", year: "numeric", timeZone: "UTC"});
const periodFormat = new Intl.DateTimeFormat("es-CO", {month: "long", year: "numeric", timeZone: "UTC"});

const state = {
  bootstrap: null, sourceMode: null, identity: null, scope: null, profile: null, filters: null,
  pages: [null], pageIndex: 0, nextCursor: null, total: 0, trend: [],
  bootJob: null, job: null, retry: null, loadingPage: false,
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function fixedDecimal(value) {
  const match = /^(-?)(\d+)\.(\d{4})$/.exec(value ?? "");
  if (!match) return null;
  const [, sign, whole, fraction] = match;
  return sign + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + fraction;
}

function minorUnits(value) {
  return fixedDecimal(value) === null ? null : BigInt(value.replace(".", ""));
}

function ratioLabel(metric) {
  if (!metric || !/^-?\d+$/.test(metric.exact_numerator ?? "") || !/^[1-9]\d*$/.test(metric.exact_denominator ?? "")) return null;
  const n = BigInt(metric.exact_numerator);
  const d = BigInt(metric.exact_denominator);
  const scaled = ((n < 0n ? -n : n) * 1000000n + d / 2n) / d;
  const decimal = (n < 0n ? "-" : "") + String(scaled / 10000n) + "." + String(scaled % 10000n).padStart(4, "0");
  return fixedDecimal(decimal) + " %";
}

function dateShift(value, days) {
  const date = new Date(value + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function dateLabel(value) {
  return dateFormat.format(new Date(value.slice(0, 10) + "T00:00:00Z"));
}

function nativeLabel(value) {
  if (value === null) return "Sin valor (NULL)";
  if (value === undefined) return "No disponible";
  if (Array.isArray(value)) return value.map(nativeLabel).join(" / ");
  if (typeof value === "object") return Object.values(value).map(nativeLabel).join(" / ");
  if (value === "") return "Texto vacío";
  const padded = / +$/.exec(String(value));
  return padded
    ? String(value).slice(0, padded.index) + " (" + padded[0].length + (padded[0].length === 1 ? " espacio final)" : " espacios finales)")
    : String(value);
}

function currencyLabel(context) {
  return [
    context.document_currency_code,
    context.conversion_currency_code,
    context.local_currency_code,
  ].map(nativeLabel).join(" / ");
}

function currencyKey(context) {
  return JSON.stringify([context.document_currency_code, context.conversion_currency_code, context.local_currency_code]);
}

function unitKey(context) {
  return JSON.stringify([context.native_code, context.native_type]);
}

function metricText(metric, formatter = item => fixedDecimal(item.value)) {
  return (metric && formatter(metric)) || metricStates[metric?.state] || "Dato no disponible";
}

function metricCard(label, metric, description, {formatter, lead = false} = {}) {
  const card = element("div", undefined, "sales-kpi" + (lead ? " lead" : ""));
  const formatted = metricText(metric, formatter);
  const value = element("dd", formatted, "sales-value");
  if (metricStates[metric?.state] || formatted === "Dato no disponible") value.classList.add("sales-missing");
  card.append(element("dt", label), value);
  if (description) value.append(element("p", description));
  return card;
}

function scopeEntry(label, value) {
  ui.salesProvenanceFields.append(element("dt", label), element("dd", value));
}

function setError(message, retry) {
  ui.salesErrorText.textContent = message;
  ui.salesError.hidden = false;
  state.retry = retry;
  ui.salesRetry.hidden = !retry;
}

function clearError() {
  ui.salesError.hidden = true;
  state.retry = null;
}

async function request(path, params, signal) {
  const {bootstrap, sourceMode, identity: expectedIdentity} = state;
  const query = new URLSearchParams({...bootstrap, ...params});
  const response = await fetch(routePrefix + "/" + path + "?" + query, {
    signal,
    cache: "no-store",
    headers: {Accept: "application/json"},
  });
  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("La API local no devolvió una respuesta de Ventas.");
  }
  if (!response.ok) throw new Error(payload.error?.message || "La API local no pudo completar la consulta.");
  const identity = payload.response_identity;
  if (!identity || identity.api_contract !== "pacific.sales.api/1" ||
      identity.module !== "sales" || identity.source_mode !== sourceMode ||
      identity.cohort_id !== bootstrap.cohort_id || identity.version_id !== bootstrap.version_id ||
      identityFields.some(key => typeof identity[key] !== "string" || !identity[key])) {
    throw new Error("La identidad de la respuesta no coincide con la revisión local.");
  }
  const profileId = bootstrap.profile;
  const profileFields = profileId ? ["selection_profile_id", "selection_profile_sha256"] : [];
  if (profileId && (identity.selection_profile_id !== profileId || payload.selection_profile?.id !== profileId ||
      identity.selection_profile_sha256 !== payload.selection_profile.profile_sha256 ||
      !/^[a-f0-9]{64}$/.test(identity.selection_profile_sha256))) {
    throw new Error("La respuesta no corresponde al perfil seleccionado.");
  }
  const publicationKey = bootstrap.publication_key;
  const publicationFields = publicationKey ? ["publication_key", "publication_evidence_sha256", "operational_mode"] : [];
  if (publicationKey && (identity.publication_key !== publicationKey ||
      !/^[a-f0-9]{64}$/.test(identity.publication_evidence_sha256) ||
      !["published_h196", "published_h205", "published_h220", "published_h242"].includes(identity.operational_mode))) {
    throw new Error("La respuesta no corresponde a la publicación seleccionada.");
  }
  if (expectedIdentity && [...identityFields, ...profileFields, ...publicationFields].some(key => identity[key] !== expectedIdentity[key])) {
    throw new Error("Cambió la instancia o la versión. Recarga la pantalla para continuar.");
  }
  return payload;
}

function utcTimestampKey(value) {
  if (typeof value !== "string") return null;
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?(?:Z|\+00:00)$/.exec(value);
  if (!match) return null;
  const [, timestamp, fraction = ""] = match;
  const date = new Date(timestamp + "Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 19) !== timestamp) return null;
  return timestamp + "." + fraction.padEnd(9, "0");
}

function verifyReviewContext(context, sourceMode) {
  const publicationKey = state.bootstrap.publication_key;
  if (publicationKey) {
    const release = context.publication;
    if (sourceMode !== DWH_SOURCE_MODE || context.publication_state !== "PUBLICADO" ||
        context.published_version !== true || release?.publication_state !== "PUBLICADO" ||
        release.publication_key !== publicationKey || release.version_id !== state.bootstrap.version_id ||
        release.company_id !== context.scope?.company_native_code ||
        release.publication_evidence_sha256 !== context.response_identity.publication_evidence_sha256 ||
        !utcTimestampKey(release.published_at_utc)) {
      throw new Error("La API no acreditó la publicación seleccionada.");
    }
  } else if (context.publication_state !== "NO_PUBLICADO" || context.published_version !== false) {
    throw new Error("El estado de publicación no coincide con esta revisión local.");
  }
  if (![DWH_SOURCE_MODE, LAB_SOURCE_MODE].includes(sourceMode)) return;
  const window = context.database_read_window;
  const start = utcTimestampKey(window?.from_utc);
  const end = utcTimestampKey(window?.to_utc);
  if (window?.state !== "CLOSED_BEFORE_HTTP" || context.database_connected_during_HTTP !== false ||
      context.refresh_policy !== "startup_only" || context.browser_reload_refreshes_SQL !== false ||
      !start || !end || end < start) {
    throw new Error("La API no acreditó una lectura del DWH cerrada antes de servir la pantalla.");
  }
}

function renderProfile(profile) {
  const {rules} = profile;
  ui.salesProfileTitle.textContent = profile.label;
  ui.salesProfileScope.textContent = intFormat.format(rules.allowed_warehouse_descriptions.length) +
    " descripciones de bodega en Power BI · Conciliación numérica de la selección";
  ui.salesProfileCount.textContent = intFormat.format(profile.occurrences) + " líneas en el perfil completo";
  const warehouses = element("ul");
  for (const label of rules.allowed_warehouse_descriptions) warehouses.append(element("li", label));
  const warehouse = rules.excluded_warehouse;
  const historical = profile.id === "matrix_historical";
  const description = historical
    ? "Las bodegas se identifican por el código y la descripción del mes en Power BI."
    : "El filtro de bodega muestra las claves nativas con movimientos en el lote.";
  ui.salesProfileFilterInfo.replaceChildren(warehouses, element("p", description));
  if (warehouse) {
    ui.salesProfileFilterInfo.append(element("p", "La bodega nativa " + warehouse.native_id +
      " queda fuera de este perfil." +
      (warehouse.model_code ? " Power BI la identifica como " + warehouse.model_code + " para este corte." : "")));
  }
  if (rules.excluded_items.length) {
    ui.salesProfileFilterInfo.append(element("p", "Artículos excluidos: " + rules.excluded_items.map(item =>
      item.description + " (" + item.commercial_code + ")").join(", ") + "."));
  }
  ui.salesProfile.hidden = false;
  ui.salesProvenanceLimits.textContent = "La conciliación numérica corresponde a la matriz observada. " +
    "El corte histórico común, las reglas de acceso por filas y el maestro histórico de bodega siguen pendientes. " +
    "El comparativo mensual usa las matrices conciliadas de ambos períodos. La exportación está deshabilitada.";

  const branch = profile.selector_default;
  if (branch) {
    for (const option of ui.salesParameter.options) option.defaultSelected = option.value === branch;
    const blank = ui.salesParameter.options[0];
    blank.hidden = true;
    blank.disabled = true;
    ui.salesParameter.value = branch;
  }
}

function renderProfileSelection(summary, query, branch) {
  if (!state.profile) return;
  const fullDates = query.document_date_from === state.scope.range_start &&
    query.document_date_to_exclusive === state.scope.range_end_exclusive;
  const hasNativeFilters = Object.keys(filters).some(key => key in query);
  const complete = fullDates && !hasNativeFilters &&
    summary.counts.selected_reportable_occurrences === state.profile.occurrences &&
    branch === state.profile.selector_default;
  ui.salesProfileSelection.textContent = complete
    ? "Selección completa de la matriz con el indicador " + branch + "."
    : "Selección filtrada dentro del perfil. Los valores corresponden a los filtros y al indicador elegidos.";
}

function renderContext(context) {
  const scope = context.scope;
  state.scope = scope;
  const period = "Compañía " + scope.company_native_code + " · " + dateLabel(scope.range_start) +
    " al " + dateLabel(dateShift(scope.range_end_exclusive, -1));
  ui.salesScope.textContent = period;
  const published = Boolean(state.bootstrap.publication_key);
  ui.salesBadge.textContent = published ? "PUBLICADO" : "DEMO";
  ui.salesBadge.classList.toggle("published", published);
  if (ui.salesEnvironment) ui.salesEnvironment.textContent = published ? "Web compartida" : "Demostración";
  const isDwh = state.sourceMode === DWH_SOURCE_MODE;
  const isLab = state.sourceMode === LAB_SOURCE_MODE;
  if (ui.salesSourceBadge) ui.salesSourceBadge.textContent = isDwh ? "LECTURA DWH" : isLab ? "DWH DE PRUEBA" : "Datos de demostración";
  if (ui.salesCompanyAvatar) {
    ui.salesCompanyAvatar.textContent = "C" + scope.company_native_code;
    ui.salesCompanyAvatar.setAttribute("aria-label", "Compañía " + scope.company_native_code);
  }
  const sourceLabel = published ? "Lectura del DWH" :
    isDwh ? "Lectura de verificación del DWH" :
    isLab ? "DWH de laboratorio" :
    state.sourceMode === FEBRUARY_SOURCE_MODE ? "Captura retenida de febrero" :
    [RETAINED_HISTORY, RETAINED_2026].includes(state.sourceMode) ? "Captura retenida de Ventas" : "Datos de demostración";
  ui.salesSidebarSource.textContent = sourceLabel + " · Solo lectura";
  const closureNote = isDwh || isLab ? "La conexión SQL se cerró antes de servir la pantalla. " : "";
  ui.salesNotice.replaceChildren(
    element("strong", sourceLabel + ". "),
    document.createTextNode(closureNote + "Importes y cantidades provisionales. Moneda del importe y unidad de cant1 por certificar."),
  );
  ui.salesNotice.hidden = false;
  ui.salesProvenanceFields.replaceChildren();
  scopeEntry("Alcance", period);
  scopeEntry("Origen", sourceLabel);
  if (isDwh || isLab) {
    const {from_utc: from, to_utc: to} = context.database_read_window;
    scopeEntry("Ventana de lectura SQL (UTC)", from + " a " + to);
  }
  scopeEntry("Fecha de referencia", "Fecha del documento (" + scope.date_role + ")");
  scopeEntry("Publicación", published ? "Publicada para este corte" : "Deshabilitada");
  if (published) {
    scopeEntry("Clave de publicación", context.publication.publication_key);
    scopeEntry("Fecha de publicación (UTC)", context.publication.published_at_utc);
  }
  scopeEntry(isDwh ? "Captura de origen" : "Captura", context.response_identity.capture_id);
  scopeEntry("Versión", context.response_identity.version_id);
  ui.salesProvenance.hidden = false;
  if (state.bootstrap.profile) {
    state.profile = context.selection_profile;
    renderProfile(state.profile);
  }
  ui.salesProvenanceLimits.textContent = 'Ejemplos ficticios preparados para esta revisión.';
  for (const input of [ui.salesFrom, ui.salesUntil]) {
    input.min = scope.range_start;
    input.max = dateShift(scope.range_end_exclusive, -1);
  }
  ui.salesFrom.value = ui.salesFrom.min;
  ui.salesUntil.value = ui.salesUntil.max;
}

function warehouseFilterLabel(profile) {
  return profile?.id === "matrix_historical" ? "Bodega (código y descripción)" : "Bodega (clave nativa)";
}

function filterOptionLabel(key, option, profile) {
  if (key === "warehouse" && profile?.id === "matrix_historical") {
    const [code, label] = option.native_value;
    return label + " · " + code;
  }
  const raw = key === "currency_context" && option.native_value && !Array.isArray(option.native_value)
    ? currencyLabel(option.native_value) : nativeLabel(option.native_value);
  return option.label ? option.label + " · " + raw : raw;
}

function renderFilters(options) {
  ui.salesPrimaryFilters.replaceChildren();
  ui.salesExtraFilters.replaceChildren();
  for (const [key, label] of Object.entries(filters)) {
    const wrap = element("label", state.profile && key === "warehouse" ? warehouseFilterLabel(state.profile) : label);
    const select = element("select");
    select.name = key;
    select.id = "filter_" + key;
    wrap.htmlFor = select.id;
    select.add(new Option(state.profile ? "Todos en el perfil" : "Todos los valores", "", true, true));
    for (const option of options[key]) select.add(new Option(filterOptionLabel(key, option, state.profile), option.id));
    wrap.append(select);
    (primaryFilters.has(key) ? ui.salesPrimaryFilters : ui.salesExtraFilters).append(wrap);
  }
  ui.salesFilters.hidden = false;
}

function selectedFilters() {
  const query = {
    document_date_from: ui.salesFrom.value,
    document_date_to_exclusive: dateShift(ui.salesUntil.value, 1),
  };
  for (const key of Object.keys(filters)) {
    const value = ui.salesFilters.elements.namedItem(key).value;
    if (value) query[key] = value;
  }
  return query;
}

function groupTitle(context) {
  return "Contexto " + currencyLabel(context);
}

function renderSummary(summary) {
  const root = ui.salesMetrics;
  root.replaceChildren();
  const count = summary.counts;
  state.total = count.selected_reportable_occurrences;
  ui.salesStatus.textContent = intFormat.format(state.total) + " ocurrencias · " +
    intFormat.format(count.selected_distinct_native_movements) + " movimientos · " +
    intFormat.format(count.selected_represented_headers) + " documentos representados";
  if (!state.total) {
    root.append(element("p", "No hay movimientos con los filtros seleccionados.", "panel sales-empty"));
    return;
  }
  for (const group of summary.monetary_groups) {
    const title = element("h3", groupTitle(group.context), "sales-context-title");
    title.append(element("span", "Documental / conversión / local"));
    const cards = element("dl", undefined, "sales-kpis");
    for (const [key, label, description] of monetaryMetrics) {
      const formatter = key === "margin_ratio_of_sums" ? ratioLabel : undefined;
      cards.append(metricCard(label, group[key], description, {formatter, lead: key === "sales_net_nc"}));
    }
    for (const quantity of summary.quantity_groups) {
      if (currencyKey(quantity.context) !== currencyKey(group.context)) continue;
      cards.append(metricCard("Cantidad − NC", quantity.quantity_nc, "Unidad nativa " + nativeLabel(quantity.context.native_code)));
    }
    root.append(title, cards);
  }
  const executed = summary.executed;
  const cards = element("dl", undefined, "sales-kpis sales-executed");
  if (executed?.branch) {
    const description = executed.state === "NOT_SUPPORTED"
      ? "Consulta los valores por contexto o unidad en los indicadores."
      : "Valor del período y los filtros aplicados.";
    cards.append(metricCard("Ejecutado · " + executed.branch, executed, description));
  } else {
    cards.append(metricCard("Ejecutado", executed, "Elige Ventas o Cantidad en los filtros.", {
      formatter: () => "Sin selección",
    }));
  }
  root.append(cards);
}

function trendChoice(key, label, context, groupsKey) {
  const signature = currencyKey(context) + (groupsKey === "quantity_groups" ? unitKey(context) : "");
  return {
    id: key + signature,
    label,
    key,
    groupsKey,
    matches(group) {
      const groupSignature = currencyKey(group.context) + (groupsKey === "quantity_groups" ? unitKey(group.context) : "");
      return groupSignature === signature;
    },
  };
}

function renderSeries(summary, series) {
  const select = ui.salesTrendMetric;
  const prior = select.value;
  const choices = [];
  for (const group of summary.monetary_groups) {
    const label = currencyLabel(group.context);
    choices.push(
      trendChoice("sales_net_nc", "Ventas − NC · " + label, group.context, "monetary_groups"),
      trendChoice("cost_nc", "Costo − NC · " + label, group.context, "monetary_groups"),
    );
  }
  for (const group of summary.quantity_groups) {
    const label = nativeLabel(group.context.native_code) + " · " + currencyLabel(group.context);
    choices.push(trendChoice("quantity_nc", "Cantidad − NC · " + label, group.context, "quantity_groups"));
  }
  state.trend = {choices, points: series.points};
  select.replaceChildren();
  for (const choice of choices) select.add(new Option(choice.label, choice.id));
  select.disabled = choices.length === 0;
  if (choices.some(choice => choice.id === prior)) select.value = prior;
  renderChart();
}

function renderChart() {
  const root = ui.salesChart;
  root.replaceChildren();
  const selected = state.trend.choices.find(choice => choice.id === ui.salesTrendMetric.value);
  if (!selected) {
    root.append(element("p", "No hay una serie para los filtros seleccionados.", "sales-empty"));
    return;
  }
  const points = state.trend.points.map(point => {
    const group = point[selected.groupsKey].find(selected.matches);
    const metric = group?.[selected.key];
    return {date: point.document_date, metric, value: minorUnits(metric?.value)};
  });
  const peak = points.reduce((maximum, {value}) => {
    const absolute = value === null ? 0n : value < 0n ? -value : value;
    return absolute > maximum ? absolute : maximum;
  }, 0n);
  const graph = element("div", undefined, "sales-chart");
  graph.style.setProperty("--days", String(points.length));
  const caption = element("p", "Selecciona un día para consultar su valor exacto.", "sales-trend-caption");
  let active;
  for (const point of points) {
    const day = element("div", undefined, "sales-day");
    const button = element("button");
    button.type = "button";
    const date = dateLabel(point.date);
    const text = point.metric ? metricText(point.metric) : "Sin datos para este contexto";
    button.setAttribute("aria-label", date + " · " + selected.label + " · " + text);
    button.setAttribute("aria-pressed", "false");
    button.title = date + " · " + text;
    const positive = element("span", undefined, "sales-bar-pos");
    const negative = element("span", undefined, "sales-bar-neg");
    for (const part of [positive, negative]) part.setAttribute("aria-hidden", "true");
    if (point.value !== null && point.value !== 0n && peak > 0n) {
      const bar = element("span");
      const sign = point.value < 0n;
      const scale = Number((sign ? -point.value : point.value) * 1000n / peak) / 10;
      bar.style.setProperty("--bar-height", Math.max(scale, 2) + "%");
      (sign ? negative : positive).append(bar);
    }
    const tick = element("small", point.date.slice(8, 10) + "/" + point.date.slice(5, 7));
    tick.setAttribute("aria-hidden", "true");
    button.append(positive, negative, tick);
    button.addEventListener("click", () => {
      if (active) active.setAttribute("aria-pressed", "false");
      active = button;
      active.setAttribute("aria-pressed", "true");
      caption.replaceChildren(element("strong", date + " · "), document.createTextNode(text));
    });
    day.append(button);
    graph.append(day);
  }
  root.append(graph, caption);
}

function renderMovements(page) {
  ui.salesRows.replaceChildren();
  for (const item of page.items) {
    const values = [
      dateLabel(item.document_date),
      nativeLabel(item.document_type) + " · " + String(item.document_native_id),
      String(item.movement_native_id),
      nativeLabel(item.document_status),
      nativeLabel(item.item_extension),
      currencyLabel(item.currency_context),
      nativeLabel(item.movement_unit),
      fixedDecimal(item.derived_local.sales_net_nc),
      fixedDecimal(item.derived_local.cost_nc),
      fixedDecimal(item.derived_local.quantity_nc),
    ];
    const row = element("tr");
    values.forEach((value, index) => {
      row.append(element("td", value ?? "Dato no disponible", index >= 7 ? "numeric" : undefined));
    });
    ui.salesRows.append(row);
  }
  if (page.items.length === 0) {
    const row = element("tr");
    const cell = element("td", "Sin ocurrencias para esta selección.");
    cell.colSpan = 10;
    row.append(cell);
    ui.salesRows.append(row);
  }
  const first = page.items.length ? state.pageIndex * page.page_size + 1 : 0;
  const last = page.items.length ? first + page.items.length - 1 : 0;
  ui.salesPageStatus.textContent = intFormat.format(first) + "–" + intFormat.format(last) +
    " de " + intFormat.format(state.total) + " ocurrencias";
}

function pageControls() {
  ui.salesPrevious.disabled = state.loadingPage || state.pageIndex === 0;
  ui.salesNext.disabled = state.loadingPage || !state.nextCursor;
  ui.salesPageSize.disabled = state.loadingPage;
  ui.salesRows.closest("table").setAttribute("aria-busy", String(state.loadingPage));
}

async function loadPage(index, reset = false) {
  const job = state.job;
  const requestedSize = ui.salesPageSize.value;
  const cursor = reset ? null : index > state.pageIndex ? state.nextCursor : state.pages[index];
  const query = {...state.filters, page_size: requestedSize};
  if (cursor) query.cursor = cursor;
  state.loadingPage = true;
  pageControls();
  clearError();
  try {
    const page = await request("movements", query, job.signal);
    if (job !== state.job) return;
    if (reset) state.pages = [null];
    state.pageIndex = index;
    state.pages[index] = cursor;
    state.nextCursor = page.next_cursor;
    renderMovements(page);
  } catch (error) {
    if (job === state.job && error.name !== "AbortError") {
      setError(error.message, () => {
        ui.salesPageSize.value = requestedSize;
        loadPage(index, reset);
      });
    }
  } finally {
    if (job === state.job) {
      state.loadingPage = false;
      pageControls();
    }
  }
}

async function loadResults() {
  state.job?.abort();
  const job = new AbortController();
  state.job = job;
  const query = selectedFilters();
  const metricQuery = {...query};
  const branch = ui.salesParameter.value;
  if (branch) metricQuery.parameter_selection = branch;
  const pageSize = ui.salesPageSize.value;
  clearError();
  ui.salesResults.hidden = true;
  ui.salesResults.setAttribute("aria-busy", "true");
  ui.salesStatus.textContent = "Consultando la selección…";
  if (state.profile) ui.salesProfileSelection.textContent = "Comprobando la selección…";
  try {
    const [summary, series, page] = await Promise.all([
      request("summary", metricQuery, job.signal),
      request("series", {...metricQuery, grain: "day"}, job.signal),
      request("movements", {...query, page_size: pageSize}, job.signal),
    ]);
    if (job !== state.job) return;
    state.filters = query;
    state.pages = [null];
    state.pageIndex = 0;
    state.nextCursor = page.next_cursor;
    renderSummary(summary);
    renderProfileSelection(summary, query, branch);
    renderSeries(summary, series);
    renderMovements(page);
    ui.salesResults.hidden = false;
  } catch (error) {
    if (job === state.job && error.name !== "AbortError") {
      ui.salesStatus.textContent = "Selección sin resultados disponibles.";
      if (state.profile) ui.salesProfileSelection.textContent = "La selección no pudo comprobarse.";
      setError(error.message, loadResults);
    }
  } finally {
    if (job === state.job) {
      state.loadingPage = false;
      pageControls();
      ui.salesResults.setAttribute("aria-busy", "false");
    }
  }
}

async function start(bootstrap) {
  state.bootJob?.abort();
  state.job?.abort();
  const boot = new AbortController();
  state.bootJob = boot;
  state.job = null;
  state.identity = null;
  state.profile = null;
  ui.salesFilters.hidden = true;
  ui.salesResults.hidden = true;
  ui.salesProfile.hidden = true;
  ui.salesNotice.hidden = true;
  ui.salesProvenance.hidden = true;
  ui.salesExtra.open = false;
  ui.salesProfileFilters.open = false;
  ui.salesScope.textContent = "Comprobando compañía y período…";
  ui.salesStatus.textContent = "Cargando el período…";
  clearError();
  try {
    if (!bootstrap) {
      bootstrap = JSON.parse(ui["sales-bootstrap"].textContent);
      if (Array.isArray(bootstrap.periods) && bootstrap.periods.length > 1) {
        const periods = new Map(bootstrap.periods.map(period => [period.version_id, period]));
        ui.salesPeriod.replaceChildren(...bootstrap.periods.map(period =>
          new Option(periodFormat.format(new Date(period.range_start + "T00:00:00Z")), period.version_id)));
        ui.salesPeriod.value = bootstrap.version_id;
        ui.salesPeriod.onchange = () => start(periods.get(ui.salesPeriod.value));
        ui.salesPeriodControl.hidden = false;
      }
    }
    if (!bootstrap.cohort_id || !bootstrap.version_id) throw new Error("La versión local no está configurada.");
    state.sourceMode = Object.hasOwn(bootstrap, "source_mode") ? bootstrap.source_mode : RETAINED_SOURCE_MODE;
    if (![RETAINED_SOURCE_MODE, FEBRUARY_SOURCE_MODE, RETAINED_HISTORY, RETAINED_2026,
        DWH_SOURCE_MODE, LAB_SOURCE_MODE].includes(state.sourceMode)) {
      throw new Error("El origen de la revisión de Ventas no está admitido.");
    }
    state.bootstrap = {cohort_id: bootstrap.cohort_id, version_id: bootstrap.version_id};
    if (bootstrap.profile) state.bootstrap.profile = bootstrap.profile;
    if (Object.hasOwn(bootstrap, "publication_key")) {
      if (state.sourceMode !== DWH_SOURCE_MODE || !/^[a-f0-9]{64}$/.test(bootstrap.publication_key)) {
        throw new Error("La clave de publicación de Ventas no es válida.");
      }
      state.bootstrap.publication_key = bootstrap.publication_key;
      if (ui.salesSidebar && location.protocol === "http:" && location.port === "8767" &&
          ["127.0.0.1", "localhost"].includes(location.hostname)) {
        const purchaseLink = ui.salesSidebar.querySelector('a[href="/pacific-web-demo/"]');
        if (purchaseLink) {
          const purchaseURL = new URL("/", location.origin);
          purchaseURL.port = "8765";
          purchaseLink.href = purchaseURL.href;
        }
      }
    }
    const context = await request("context", {}, boot.signal);
    if (boot !== state.bootJob) return;
    verifyReviewContext(context, state.sourceMode);
    if (bootstrap.range_start && (bootstrap.range_start !== context.scope.range_start ||
        bootstrap.range_end_exclusive !== context.scope.range_end_exclusive)) {
      throw new Error("El período de la respuesta no coincide con la selección.");
    }
    state.identity = context.response_identity;
    const filtersResponse = await request("filters", {}, boot.signal);
    if (boot !== state.bootJob) return;
    renderContext(context);
    renderFilters(filtersResponse.options);
    await loadResults();
  } catch (error) {
    if (boot === state.bootJob && error.name !== "AbortError") {
      ui.salesStatus.textContent = "No se pudo cargar la pantalla de Ventas.";
      setError(error.message, () => start(bootstrap));
    }
  }
}

function toggleMenu(open) {
  ui.salesSidebar.classList.toggle("open", open);
  ui.salesBackdrop.classList.toggle("open", open);
  ui.salesMenu.setAttribute("aria-expanded", String(open));
  ui.salesMenu.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  if (open) ui.salesSidebar.querySelector("a").focus();
  else ui.salesMenu.focus();
}

ui.salesFilters.addEventListener("submit", event => {
  event.preventDefault();
  if (ui.salesFrom.value > ui.salesUntil.value) {
    setError("La fecha inicial debe ser anterior o igual a la fecha final.", null);
    ui.salesUntil.focus();
    return;
  }
  loadResults();
});
ui.salesReset.addEventListener("click", () => {
  ui.salesFilters.reset();
  ui.salesFrom.value = ui.salesFrom.min;
  ui.salesUntil.value = ui.salesUntil.max;
  ui.salesExtra.open = false;
  loadResults();
});
ui.salesTrendMetric.addEventListener("change", renderChart);
ui.salesPageSize.addEventListener("change", () => loadPage(0, true));
ui.salesPrevious.addEventListener("click", () => loadPage(state.pageIndex - 1));
ui.salesNext.addEventListener("click", () => loadPage(state.pageIndex + 1));
ui.salesRetry.addEventListener("click", () => state.retry?.());
if (ui.salesMenu) {
  ui.salesMenu.addEventListener("click", () => toggleMenu(!ui.salesSidebar.classList.contains("open")));
  ui.salesBackdrop.addEventListener("click", () => toggleMenu(false));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && ui.salesSidebar.classList.contains("open")) toggleMenu(false);
  });
}
document.querySelector(".sales-scope-link").addEventListener("click", () => { ui.salesProvenance.open = true; });
start();
