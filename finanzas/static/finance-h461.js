"use strict";

const $ = id => document.getElementById(id);
const el = (tag, value, css) => {
  const node = document.createElement(tag);
  if (value !== undefined && value !== null) node.textContent = value;
  if (css) node.className = css;
  return node;
};
const ER = "RPT06-P02";
const UTILITY = "RPT06-P03";
const ER_MONTH = "RPT06-P04";
const ER_LY = "RPT06-P05";
const ER_UDN = "RPT06-P06";
const BALANCE = "RPT06-P07";
const BANK_DEBT = "RPT06-P08";
const COST_VARIATION = "RPT06-P09";
const AUXILIARY_VARIATION = "RPT06-P10";
const GROUP_VARIATION = "RPT06-P11";
const COMER_FIN = "RPT06-P12";
const SALES_DETAIL = "RPT06-P13";
const LEDGER_DETAIL = "RPT06-P14";
const HISTORY = "historico";
const reportButtons = [];
const appliedPeriods = new Map();
const accountContexts = new Map();
let comparisonDayPeriod;
let appliedUnits = [];
const appliedExpenses = new Map();
let appliedBank = {currency: "", thirds: []};
const reportSelections = new Map();
const pendingLabels = {
  partial: "El cotejo de esta página está en curso.",
  inventory: "Vista del catálogo sin datos de demostración."
};
const displayDate = iso => iso.split("-").reverse().join("/");
const monthName = new Intl.DateTimeFormat("es-CO", {month: "long", timeZone: "UTC"});
const erPages = new Set([ER, ER_MONTH, ER_LY, ER_UDN]);
let catalog, currentView, periodConfig, chartResize;
let requestNumber = 0;
let balanceThirdState;
let balanceThirdRequest = 0;
const dwhDimensions = [
  ["gerencia", "Segmentación de gerencia"], ["gasto", "Gasto PyG"], ["grupo", "Grupo PyG"],
  ["unidad", "Unidad de negocio"], ["centro", "Centro de costo"], ["operacion", "Centro de operación"],
  ["tercero", "Tercero"]
];
let appliedDwh = {};
const dwhSelections = new Map();
const dwhSearchResetters = new Map();
const utilityDetails = new Map();
const balanceDimensions = [
  ["nit", "NIT"], ["balance_tercero", "Tercero"], ["balance_descripcion", "Descripción de cuenta"],
  ["balance_cuenta", "Grupo, cuenta y auxiliar"], ["balance_centro", "Centro de costo"]
];
const balancePickers = new Map();
const bankDimensions = [
  ["deuda_cuenta", "Cuenta contable"], ["deuda_descripcion", "Descripción de cuenta"],
  ["deuda_centro", "Centro de costo"]
];
const costDimensions = [
  ["costo_gasto", "Gasto"], ["costo_auxiliar", "Auxiliar"], ["costo_cuenta", "Cuenta contable"],
  ["costo_razon", "Razón social"], ["costo_centro", "Centro de costo"],
  ["costo_operacion", "Centro de operación"], ["costo_unidad", "Unidad de negocio"],
  ["costo_tipo", "Tipo de gasto"], ["costo_concepto", "Concepto de gasto"]
];
const costPickers = new Map();
const comerDimensions = [
  ["comer_cuenta", "Cuenta contable"], ["comer_centro", "Centro de operación"],
  ["comer_unidad", "Unidad de negocio"], ["comer_cliente", "Cliente"], ["comer_estado", "Estado"]
];
const comerPickers = new Map();
const isComerDwh = (view = currentView) => view?.id === COMER_FIN && isDwhView(view);
const salesDetailDimensions = [
  ["detalle_calendario", "Calendario"], ["detalle_cliente", "Cliente"], ["detalle_centro", "Centro de operación"],
  ["detalle_unidad", "Unidad de negocio"], ["detalle_tipo", "Tipo Doc"], ["detalle_vendedor", "Vendedor"]
];
const salesDetailPickers = new Map();
const isSalesDetailDwh = (view = currentView) => view?.id === SALES_DETAIL && isDwhView(view);
const defaultSalesDetailSelection = () => ({detalle_calendario: catalog.salesDetailFilters.defaults.detalle_calendario});
const ledgerDimensions = [
  ["contable_calendario", "Calendario"], ["contable_asiento", "ASIENTO"], ["contable_unidad", "UdeN"],
  ["contable_costo", "C. COSTO"], ["contable_operacion", "C. OPERACION"], ["contable_cuenta", "CUENTA"],
  ["contable_estado", "ESTADO"]
];
const ledgerPickers = new Map();
const isLedgerDetailDwh = (view = currentView) => view?.id === LEDGER_DETAIL && isDwhView(view);
const defaultLedgerSelection = () => catalog.ledgerDetailFilters.defaults;
const isDwhView = (view = currentView) => Boolean(catalog?.dwhViews?.includes(view?.id));
const isBalanceDwh = (view = currentView) => view?.id === BALANCE && isDwhView(view);
const isBankDwh = (view = currentView) => view?.id === BANK_DEBT && isDwhView(view);
const isCostDwh = (view = currentView) =>
  [COST_VARIATION, AUXILIARY_VARIATION, GROUP_VARIATION].includes(view?.id) && isDwhView(view);
const isRetainedUnitView = (view = currentView) => view?.id === ER_UDN && !isDwhView(view);
const dwhKeysForView = () => catalog?.dwhFilterKeys?.[currentView?.id] || [];
const dwhBlankLabel = key => key === "tercero" ? "Sin proveedor bancario" : "(Sin dato)";

function setupDwhFilters() {
  if (!catalog.liveFilters) return;
  const {bounds, options} = catalog.liveFilters;
  for (const id of ["dwhDateFrom", "dwhDateTo"]) {
    $(id).min = bounds[0];
    $(id).max = bounds[1];
  }
  $("dwhDimensionFilters").replaceChildren(...dwhDimensions.map(([key, name]) => {
    const field = el("div", null, "sales-inline-filter finance-filter-field");
    field.id = "dwhField-" + key;
    const label = el("label", name);
    label.id = "dwhLabel-" + key;
    const picker = el("details", null, "finance-unit-picker");
    picker.id = "dwhPicker-" + key;
    picker.setAttribute("aria-labelledby", label.id);
    const caption = el("summary", "Todas");
    caption.id = "dwhCaption-" + key;
    caption.setAttribute("aria-labelledby", label.id + " " + caption.id);
    const menu = el("div", null, "finance-unit-options");
    const search = el("input", null, "finance-picker-search");
    search.type = "search";
    search.setAttribute("aria-label", "Buscar " + name);
    search.placeholder = "Buscar " + name.toLocaleLowerCase("es-CO");
    const normalize = text => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es-CO");
    const filterChoices = () => {
      const query = normalize(search.value.trim());
      list.querySelectorAll("label").forEach(choice => { choice.hidden = !normalize(choice.textContent).includes(query); });
    };
    search.addEventListener("input", filterChoices);
    if (options[key].length > 12) menu.append(search);
    const reset = el("button", "Todas", "btn ghost");
    reset.type = "button";
    reset.addEventListener("click", () => {
      menu.querySelectorAll('input[type="checkbox"]').forEach(input => { input.checked = false; });
      search.value = "";
      filterChoices();
      caption.textContent = "Todas";
    });
    menu.append(reset);
    const list = el("div");
    list.id = "dwhOptions-" + key;
    dwhSearchResetters.set(key, () => { search.value = ""; filterChoices(); });
    for (const value of options[key]) {
      const choice = el("label");
      const input = el("input");
      input.type = "checkbox";
      input.value = value || "__BLANK__";
      input.addEventListener("change", () => {
        const values = checkedValues(list.id);
        caption.textContent = values.length ? `${values.length} seleccionada${values.length === 1 ? "" : "s"}` : "Todas";
      });
      choice.append(input, el("span", value || dwhBlankLabel(key)));
      list.append(choice);
    }
    menu.append(list);
    picker.append(caption, menu);
    picker.addEventListener("keydown", event => {
      if (event.key === "Escape") { picker.open = false; caption.focus(); }
    });
    field.append(label, picker);
    return field;
  }));
  setDwhFilters({});
}

function setDwhFilters(selection) {
  if (isBalanceDirection()) { setBalanceDirectionFilters(selection); return; }
  if (isDirectionDwh()) { setDirectionFilters(selection); return; }
  if (isCenterBudgetDwh()) { setCenterBudgetFilters(selection); return; }
  if (isPayrollBudgetDwh()) { setPayrollBudgetFilters(selection); return; }
  if (isExecutionExpenseDwh()) { setExecutionExpenseFilters(selection); return; }
  if (isExpenseBudgetDwh()) { setExpenseBudgetFilters(selection); return; }
  if (isExchangeDwh()) { setExchangeFilters(selection); return; }
  if (isCxpBankDwh()) { setCxpBankFilters(selection); return; }
  if (isCxpDwh()) { setCxpFilters(selection); return; }
  const filters = isCostDwh() ? catalog.costFilters : isBalanceDwh() ? catalog.balanceFilters :
    isBankDwh() ? catalog.bankFilters : isComerDwh() ? catalog.comerFinFilters : isSalesDetailDwh() ? catalog.salesDetailFilters :
    isLedgerDetailDwh() ? catalog.ledgerDetailFilters : isPositionDwh() ? catalog.positionFilters : catalog.liveFilters;
  if (!filters) return;
  const [first, last] = filters.bounds;
  for (const id of ["dwhDateFrom", "dwhDateTo"]) {
    $(id).min = first;
    $(id).max = last;
  }
  $("dwhDateFrom").value = selection.desde || first;
  $("dwhDateTo").value = selection.hasta || last;
  const lookupPickers = isBalanceDwh() ? balancePickers : isCostDwh() ? costPickers :
    isComerDwh() ? comerPickers : isSalesDetailDwh() ? salesDetailPickers : isLedgerDetailDwh() ? ledgerPickers :
    isPositionDwh() ? positionPickers : null;
  if (lookupPickers) {
    for (const [key, picker] of lookupPickers) {
      const defaults = filters.defaults?.[key] || [];
      const labels = filters.labels?.[key];
      picker.set(selection[key] || defaults || [], labels);
    }
    return;
  }
  if (isBankDwh()) {
    for (const [key] of bankDimensions) {
      const selected = selection[key] || [];
      $("bankOptions-" + key).querySelectorAll("input").forEach(input => {
        input.checked = selected.includes(input.value);
      });
      $("bankDimensionPicker-" + key).open = false;
      updateBankDimensionCaption(key);
    }
    return;
  }
  for (const [key] of dwhDimensions) {
    const values = selection[key] || [];
    $("dwhOptions-" + key).querySelectorAll("input").forEach(input => {
      input.checked = values.includes(input.value === "__BLANK__" ? "" : input.value);
    });
    $("dwhCaption-" + key).textContent = values.length === 1 ? (values[0] || dwhBlankLabel(key)) :
      values.length ? `${values.length} seleccionadas` : "Todas";
    $("dwhPicker-" + key).open = false;
    dwhSearchResetters.get(key)?.();
  }
}

function readDwhFilters() {
  if (isBalanceDirection()) return readBalanceDirectionFilters();
  if (isDirectionDwh()) return readDirectionFilters();
  if (isCenterBudgetDwh()) return readCenterBudgetFilters();
  if (isPayrollBudgetDwh()) return readPayrollBudgetFilters();
  if (isExecutionExpenseDwh()) return readExecutionExpenseFilters();
  if (isExpenseBudgetDwh()) return readExpenseBudgetFilters();
  if (isExchangeDwh()) return readExchangeFilters();
  if (isCxpBankDwh()) return readCxpBankFilters();
  if (isCxpDwh()) return readCxpFilters();
  if (isPositionDwh()) {
    return Object.fromEntries([...positionPickers].map(([key, picker]) => [key, picker.values()]));
  }
  const selection = {desde: $("dwhDateFrom").value, hasta: $("dwhDateTo").value,
    mes: $("financeMonth").value || null, trimestre: $("financeQuarter").value || null};
  if (isSalesDetailDwh() || isLedgerDetailDwh()) selection.mes = selection.trimestre = null;
  const lookupPickers = isBalanceDwh() ? balancePickers : isCostDwh() ? costPickers :
    isComerDwh() ? comerPickers : isSalesDetailDwh() ? salesDetailPickers : isLedgerDetailDwh() ? ledgerPickers : null;
  for (const key of dwhKeysForView()) {
    selection[key] = lookupPickers ? lookupPickers.get(key).values()
      : checkedValues((isBankDwh() ? "bankOptions-" : "dwhOptions-") + key)
        .map(value => isBankDwh() || value !== "__BLANK__" ? value : "");
    if (isComerDwh() && catalog.comerFinFilters.defaults[key] && selection[key].length === 0) {
      selection[key] = [0];
    }
  }
  return selection;
}

function addDwhParams(query, selection, keys = dwhKeysForView()) {
  if (isBalanceDirection()) { addBalanceDirectionParams(query, selection); return; }
  if (isDirectionDwh()) { addDirectionParams(query, selection); return; }
  if (isCenterBudgetDwh()) { addCenterBudgetParams(query, selection); return; }
  if (isPayrollBudgetDwh()) { addPayrollBudgetParams(query, selection); return; }
  if (isExecutionExpenseDwh()) { addExecutionExpenseParams(query, selection); return; }
  if (isExpenseBudgetDwh()) { addExpenseBudgetParams(query, selection); return; }
  if (isExchangeDwh()) { addExchangeParams(query, selection); return; }
  if (isCxpBankDwh()) { addCxpBankParams(query, selection); return; }
  if (isCxpDwh()) { addCxpParams(query, selection); return; }
  if (isPositionDwh()) { addPositionParams(query, selection); return; }
  for (const name of ["desde", "hasta", "mes", "trimestre"]) {
    if (selection[name]) query.set(name, selection[name]);
  }
  if (selection.fecha_directa === false) query.set("fecha_directa", "false");
  for (const key of keys) {
    for (const value of selection[key] || []) query.append(key, value);
  }
}

function setupLookupFilters(container, dimensions, pickers, prefix, route) {
  $(container).replaceChildren(...dimensions.map(([key, name]) => {
    const field = el("div", null, "sales-inline-filter finance-filter-field");
    field.id = prefix + "Field-" + key;
    const label = el("label", name);
    label.id = prefix + "Label-" + key;
    const picker = el("details", null, "finance-unit-picker");
    picker.setAttribute("aria-labelledby", label.id);
    const caption = el("summary", "Todos");
    caption.id = prefix + "Caption-" + key;
    caption.setAttribute("aria-labelledby", label.id + " " + caption.id);
    const menu = el("div", null, "finance-unit-options");
    const search = el("input", null, "finance-picker-search");
    search.type = "search";
    search.maxLength = 120;
    search.placeholder = "Buscar " + name.toLocaleLowerCase("es-CO");
    search.setAttribute("aria-label", "Buscar " + name);
    const reset = el("button", "Todos", "btn ghost");
    reset.type = "button";
    const status = el("p", null, "balance-options-status");
    status.setAttribute("aria-live", "polite");
    const list = el("div");
    const pages = el("div", null, "balance-options-nav");
    const previous = el("button", "Anterior", "btn ghost");
    const next = el("button", "Siguiente", "btn ghost");
    previous.disabled = next.disabled = true;
    previous.type = next.type = "button";
    pages.append(previous, next);
    menu.append(search, reset, status, list, pages);
    picker.append(caption, menu);
    field.append(label, picker);

    const selected = new Map();
    // Retain labels already chosen in this tab while options are paged.
    const chosenLabels = new Map();
    let choices = [], page = 1, ticket = 0, typing;

    function updateCaption() {
      caption.textContent = selected.size === 1 ? selected.values().next().value
        : selected.size > 1 ? selected.size + " seleccionados" : "Todos";
    }

    function paint() {
      const options = new Map(selected);
      for (const {id, label: text} of choices) options.set(id, text);
      list.replaceChildren(...[...options].map(([id, text]) => {
        const choice = el("label");
        const box = el("input");
        box.type = "checkbox";
        box.checked = selected.has(id);
        box.addEventListener("change", () => {
          if (box.checked) {
            selected.set(id, text);
            chosenLabels.set(id, text);
          } else {
            selected.delete(id);
          }
          updateCaption();
        });
        choice.append(box, el("span", text));
        return choice;
      }));
    }

    async function load(pageNumber) {
      const request = ++ticket;
      const params = new URLSearchParams({filtro: key, buscar: search.value.trim(), pagina: pageNumber});
      menu.setAttribute("aria-busy", "true");
      choices = [];
      previous.disabled = next.disabled = true;
      paint();
      status.textContent = "Cargando opciones…";
      try {
        const data = await getJson("/api/finance/v1/" + route + "?" + params);
        if (request !== ticket) return;
        choices = data.options;
        page = data.page;
        status.textContent = choices.length === 0 ? "Sin coincidencias"
          : data.pages > 1 ? "Página " + page + " de " + data.pages : "";
        previous.disabled = page <= 1;
        next.disabled = page >= data.pages;
        paint();
      } catch {
        if (request === ticket) status.textContent = "No se pudieron cargar las opciones.";
      } finally {
        if (request === ticket) menu.setAttribute("aria-busy", "false");
      }
    }

    picker.addEventListener("toggle", () => {
      if (picker.open) load(1);
      else {
        clearTimeout(typing);
        ticket++;
      }
    });
    picker.addEventListener("keydown", event => {
      if (event.key === "Escape") { picker.open = false; caption.focus(); }
      if (event.key === "Enter" && event.target === search) event.preventDefault();
    });
    search.addEventListener("input", () => {
      clearTimeout(typing);
      typing = setTimeout(() => load(1), 180);
    });
    previous.addEventListener("click", () => load(page - 1));
    next.addEventListener("click", () => load(page + 1));
    reset.addEventListener("click", () => {
      selected.clear();
      search.value = "";
      updateCaption();
      load(1);
    });
    pickers.set(key, {
      values: () => [...selected.keys()],
      set: (ids, knownLabels = {}) => {
        for (const [id, label] of Object.entries(knownLabels)) chosenLabels.set(Number(id), label);
        selected.clear();
        for (const id of ids) if (chosenLabels.has(id)) selected.set(id, chosenLabels.get(id));
        picker.open = false;
        search.value = "";
        updateCaption();
        paint();
      }
    });
    return field;
  }));
}

const balanceLabels = {SI: "Saldo inicial", DB: "Débito", CR: "Crédito",
  "BALANCE FINAL": "Saldo final", MOVIMIENTO: "Movimiento"};
const balanceFilterLabels = {NIT: "NIT", TERCERO: "Tercero", "CTA DESCRIPCION": "Descripción de cuenta",
  "Grupo, Cuenta, Aux": "Grupo, cuenta y auxiliar", CENTRO_COSTO_DESCRIPCION: "Centro de costo"};

function message(text = "") {
  $("financeError").textContent = text;
  $("financeError").hidden = !text;
}

async function getJson(path) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

function syncLink() {
  const url = new URL(location.href);
  url.searchParams.set("vista", currentView.id);
  const period = appliedPeriods.get(currentView.id);
  if (period) url.searchParams.set("period", period);
  else url.searchParams.delete("period");
  url.searchParams.delete("unidad");
  url.searchParams.delete("moneda");
  url.searchParams.delete("tercero");
  url.searchParams.delete("gasto");
  for (const name of ["desde", "hasta", "mes", "trimestre",
    "nivel", "cxp_moneda", "fx_columnas", ...exchangeDimensions.map(([key]) => key), ...cxpBankDates,
    "bl_periodo", "bl_columnas", "bl_cruce", "di_columnas", "di_cruce", ...directionDimensions.map(([key]) => key),
    "pc_cruce", ...centerBudgetDimensions.map(([key]) => key),
    "nm_cruce", ...payrollBudgetDimensions.map(([key]) => key),
    "gx_hasta", "gx_cruce", ...executionExpenseDimensions.map(([key]) => key),
    ...expenseBudgetLayout, ...expenseBudgetDimensions.map(([key]) => key), ...[...dwhDimensions, ...balanceDimensions, ...bankDimensions,
      ...costDimensions, ...positionDimensions, ...cxpDimensions, ...cxpBankDimensions].map(([key]) => key)]) {
    url.searchParams.delete(name);
  }
  if (isPositionDwh()) {
    addPositionParams(url.searchParams, appliedDwh);
  } else if (isCxpBankDwh()) {
    addCxpBankParams(url.searchParams, appliedDwh);
  } else if (isCxpDwh()) {
    addCxpParams(url.searchParams, appliedDwh);
  } else if (isBalanceDirection()) {
    addBalanceDirectionParams(url.searchParams, appliedDwh);
  } else if (isDirectionDwh()) {
    addDirectionParams(url.searchParams, appliedDwh);
  } else if (isCenterBudgetDwh()) {
    addCenterBudgetParams(url.searchParams, appliedDwh);
  } else if (isPayrollBudgetDwh()) {
    addPayrollBudgetParams(url.searchParams, appliedDwh);
  } else if (isExecutionExpenseDwh()) {
    addExecutionExpenseParams(url.searchParams, appliedDwh);
  } else if (isExpenseBudgetDwh()) {
    addExpenseBudgetParams(url.searchParams, appliedDwh);
  } else if (isExchangeDwh()) {
    addExchangeParams(url.searchParams, appliedDwh);
  } else if (isDwhView()) {
    if (appliedDwh.desde) url.searchParams.set("desde", appliedDwh.desde);
    if (appliedDwh.hasta) url.searchParams.set("hasta", appliedDwh.hasta);
    if (appliedDwh.mes) url.searchParams.set("mes", appliedDwh.mes);
    if (appliedDwh.trimestre) url.searchParams.set("trimestre", appliedDwh.trimestre);
    if (!isBalanceDwh() && !isBankDwh() && !isCostDwh() && !isComerDwh() && !isSalesDetailDwh() && !isLedgerDetailDwh()) {
      for (const key of dwhKeysForView()) for (const value of appliedDwh[key] || []) url.searchParams.append(key, value);
    }
  }
  if (isRetainedUnitView()) {
    for (const unit of appliedUnits) url.searchParams.append("unidad", unit);
  }
  if (currentView.id === BANK_DEBT) {
    if (appliedBank.currency) url.searchParams.set("moneda", appliedBank.currency);
    for (const third of appliedBank.thirds) url.searchParams.append("tercero", third);
  }
  if (periodConfig?.expenses) {
    for (const expense of appliedExpenses.get(currentView.id) || []) url.searchParams.append("gasto", expense);
  }
  history.replaceState(null, "", url);
}

function filtersFor(view) {
  if (view.id === ER) return {items: catalog.availablePeriods, initial: catalog.defaultPeriod, route: "er-general",
    content: "periodContent", render: drawCut};
  if (view.id === ER_MONTH) return {items: catalog.availablePeriods, initial: catalog.defaultPeriod, route: "er-mes",
    content: "periodContent", render: drawCut};
  if (view.id === ER_LY) return {items: catalog.erComparisonPeriods, initial: catalog.erComparisonDefaultPeriod, route: "er-ly",
    content: "periodContent", render: drawCut};
  if (view.id === ER_UDN) return {items: catalog.erUnitPeriods, initial: catalog.erUnitDefaultPeriod, route: "er-udn",
    content: "periodContent", render: drawCut};
  if (view.id === UTILITY) return {items: catalog.utilityPeriods, initial: catalog.utilityDefaultPeriod, route: "er-utilidad",
    content: "utilityContent", render: drawUtility};
  if (view.id === BALANCE) return {items: catalog.balancePeriods, initial: catalog.balanceDefaultPeriod, route: "balance",
    content: "balanceContent", render: drawBalance};
  if (view.id === BANK_DEBT) return {items: catalog.bankPeriods, initial: catalog.bankDefaultPeriod, route: "deudas-bancarias",
    content: "bankContent", render: drawBank};
  if (view.id === COST_VARIATION) return {items: catalog.costPeriods, initial: catalog.costDefaultPeriod,
    route: "variacion-centro-costo", content: "costContent", render: drawCostVariation};
  if (view.id === AUXILIARY_VARIATION) return {items: catalog.auxiliaryPeriods, initial: catalog.auxiliaryDefaultPeriod,
    route: "variacion-desc-auxiliar", content: "costContent", expenses: catalog.auxiliaryExpenses,
    render: payload => drawCostVariation(payload, "variacion-desc-auxiliar")};
  if (view.id === GROUP_VARIATION) return {items: catalog.groupPeriods, initial: catalog.groupDefaultPeriod,
    route: "variacion-grupo-tercero", content: "costContent", expenses: catalog.groupExpenses,
    render: payload => drawCostVariation(payload, "variacion-grupo-tercero", {areaConceptSelection: true})};
  if (view.id === COMER_FIN && catalog.comerFinPeriods) {
    return {items: catalog.comerFinPeriods, initial: catalog.comerFinDefaultPeriod,
      calendar: catalog.comerFinPeriods.find(item => item.id === "calendario"),
      route: "comer-fin", content: "comerContent", render: drawComerFin};
  }
  if (view.id === SALES_DETAIL && catalog.salesDetailPeriods) {
    return {items: catalog.salesDetailPeriods, initial: catalog.salesDetailDefaultPeriod,
      route: "detalle-ventas", content: "salesDetailContent", render: drawSalesDetail};
  }
  if (view.id === LEDGER_DETAIL && catalog.ledgerDetailPeriods) {
    return {items: catalog.ledgerDetailPeriods, initial: HISTORY,
      route: "detalle-contable", content: "ledgerDetailContent", render: drawLedgerDetail};
  }
  if (isBalanceDirection(view)) return {items: [{id: HISTORY}], initial: HISTORY, route: balanceDirectionRouteFor(view),
    content: "balanceDirectionContent", render: drawBalanceDirection};
  if (isDirectionDwh(view) && catalog.directionFilters) {
    return {items: [{id: HISTORY}], initial: HISTORY, route: directionStatementView(view) ? directionOptionsRoute(view) : directionBudgetView(view) ? directionBudgetRoute : directionRoute,
      content: "directionContent", render: drawDirection};
  }
  if (isCenterBudgetDwh(view) && catalog.centerBudgetFilters) {
    return {items: [{id: HISTORY}], initial: HISTORY, route: centerViewRoute(view),
      content: "centerBudgetContent", render: drawCenterBudget};
  }
  if (isPayrollBudgetDwh(view) && catalog.payrollBudgetFilters) {
    return {items: [{id: HISTORY}], initial: HISTORY, route: payrollBudgetRoute,
      content: "payrollBudgetContent", render: drawPayrollBudget};
  }
  if (isExecutionExpenseDwh(view) && catalog.expenseExecutionFilters) {
    return {items: [{id: HISTORY}], initial: HISTORY, route: executionExpensesRoute,
      content: "executionExpenseContent", render: drawExecutionExpense};
  }
  if (isExpenseBudgetDwh(view) && catalog.auxiliaryBudgetFilters) {
    return {items: [{id: HISTORY}], initial: HISTORY, route: expenseBudgetRouteFor(view),
      content: "expenseBudgetContent", render: drawExpenseBudget};
  }
  if (isExchangeDwh(view) && catalog.exchangeFilters) {
    return {items: [{id: HISTORY}], initial: HISTORY, route: "diferencia-cambio",
      content: "exchangeContent", render: drawExchangeDifference};
  }
  if (view.id === CXP_BANKS && catalog.cxpBankPeriods) {
    return {items: catalog.cxpBankPeriods, initial: HISTORY, route: "cuentas-por-pagar-bancos",
      content: "cxpBankContent", render: drawCxpBank};
  }
  if (view.id === CXP && catalog.cxpPeriods) {
    return {items: catalog.cxpPeriods, initial: HISTORY, route: "cuentas-por-pagar",
      content: "cxpContent", render: drawCxp};
  }
  if (view.id === POSITION && catalog.positionPeriods) {
    return {items: catalog.positionPeriods, initial: HISTORY, route: "estado-situacion",
      content: "positionContent", render: drawPosition};
  }
  return null;
}

function buildMonthAndQuarter(month = "", quarter = "") {
  const year = $("financeYear").value;
  const calendarYears = periodConfig.calendar?.id === year;
  const months = periodConfig.items.map(item => item.id).filter(id => /^\d{4}-\d{2}$/.test(id) && (calendarYears || !year && isDwhView() || id.startsWith(year + "-")));
  const quarters = periodConfig.items.map(item => item.id).filter(id => /^\d{4}-Q[1-4]$/.test(id) && (!year && isDwhView() || id.startsWith(year + "-")));
  const monthSelect = $("financeMonth");
  const quarterSelect = $("financeQuarter");
  const monthNumbers = [...new Set(months.map(id => id.slice(5)))].sort();
  const quarterNumbers = [...new Set(quarters.map(id => id.at(-1)))].sort();
  monthSelect.replaceChildren(new Option("Todos los meses", ""), ...monthNumbers.map(k => {
    return new Option(monthName.format(new Date(Date.UTC(2000, Number(k) - 1, 1))), k);
  }));
  quarterSelect.replaceChildren(new Option("Todos los trimestres", ""),
    ...quarterNumbers.map(k => new Option("Trimestre " + k, k)));
  monthSelect.disabled = !year && !isDwhView() || !months.length;
  quarterSelect.disabled = !year && !isDwhView() || !quarters.length;
  monthSelect.value = monthNumbers.includes(month) ? month : "";
  quarterSelect.value = quarterNumbers.includes(quarter) ? quarter : "";
}

function buildPeriodControls(period) {
  const years = periodConfig.items.map(item => item.id).filter(id => /^\d{4}$/.test(id)).reverse();
  const year = $("financeYear");
  const calendar = periodConfig.calendar;
  const choices = calendar ? [new Option("Todas", ""), new Option(calendar.label, calendar.id)]
    : [new Option("Todos los años", "")];
  year.replaceChildren(...choices, ...years.map(id => new Option(id, id)));
  year.value = period === HISTORY ? "" : period === calendar?.id ? period : period.slice(0, 4);
  $("financeQuarterField").hidden = !periodConfig.items.some(item => /^\d{4}-Q[1-4]$/.test(item.id));
  buildMonthAndQuarter(/^\d{4}-\d{2}$/.test(period) ? period.slice(5) : isDwhView() ? appliedDwh.mes || "" : "",
    /^\d{4}-Q[1-4]$/.test(period) ? period.at(-1) : isDwhView() ? appliedDwh.trimestre || "" : "");
}

function selectedPeriod() {
  if (isDirectionDwh() || isCenterBudgetDwh() || isPayrollBudgetDwh() || isExecutionExpenseDwh() || isExpenseBudgetDwh() || isExchangeDwh()) return HISTORY;
  if (isSalesDetailDwh() || isLedgerDetailDwh() || isPositionDwh() || isCxpDwh() || isCxpBankDwh()) return HISTORY;
  const year = $("financeYear").value;
  const month = $("financeMonth").value;
  const quarter = $("financeQuarter").value;
  if (!year) return HISTORY;
  if (year === periodConfig.calendar?.id) return year;
  if (month) return `${year}-${month}`;
  if (quarter) return `${year}-Q${quarter}`;
  return year;
}

function yearContext(period) {
  return period === HISTORY ? HISTORY : period.slice(0, 4);
}

function pickedUnits() {
  return checkedValues("erUnitOptions");
}

function checkedValues(target) {
  return [...$(target).querySelectorAll("input:checked")].map(option => option.value);
}

function setCheckboxChoices(target, choices, emptyLabel = "") {
  $(target).replaceChildren(...choices.map(name => {
    const label = el("label");
    const check = el("input");
    check.type = "checkbox";
    check.value = name;
    label.append(check, el("span", name || emptyLabel));
    return label;
  }));
}

function syncUnitCaption() {
  const selection = pickedUnits();
  $("erUnitCaption").textContent = selection.length === 0 ? "Todas" :
    selection.length === 1 ? selection[0] : `${selection.length} unidades`;
}

function setUnitPicker(selection) {
  for (const option of $("erUnitOptions").querySelectorAll("input")) {
    option.checked = selection.includes(option.value);
  }
  syncUnitCaption();
  $("erUnitPicker").open = false;
}

function setupUnitPicker(units) {
  setCheckboxChoices("erUnitOptions", units);
  $("erUnitOptions").addEventListener("change", syncUnitCaption);
  $("erUnitReset").addEventListener("click", () => {
    setUnitPicker([]);
    $("erUnitCaption").focus();
  });
  $("erUnitPicker").addEventListener("keydown", event => {
    if (event.key === "Escape" && $("erUnitPicker").open) {
      $("erUnitPicker").open = false;
      $("erUnitCaption").focus();
    }
  });
}

function syncExpenseCaption() {
  const chosen = checkedValues("auxExpenseOptions");
  $("auxExpenseCaption").textContent = chosen.length === 0 ? "Todos" :
    chosen.length === 1 ? chosen[0] : `${chosen.length} tipos de gasto`;
}

function setExpensePicker(chosen) {
  for (const input of $("auxExpenseOptions").querySelectorAll("input")) {
    input.checked = chosen.includes(input.value);
  }
  syncExpenseCaption();
  $("auxExpensePicker").open = false;
}

function setupExpensePicker() {
  $("auxExpenseOptions").addEventListener("change", syncExpenseCaption);
  $("auxExpenseReset").addEventListener("click", () => {
    setExpensePicker([]);
    $("auxExpenseCaption").focus();
  });
  $("auxExpensePicker").addEventListener("keydown", event => {
    if (event.key === "Escape" && $("auxExpensePicker").open) {
      $("auxExpensePicker").open = false;
      $("auxExpenseCaption").focus();
    }
  });
}

function updateBankCaption() {
  const chosen = checkedValues("bankThirdOptions");
  $("bankThirdCaption").textContent = chosen.length === 0 ? "Todos" :
    chosen.length === 1 ? chosen[0] : `${chosen.length} terceros`;
}

function setBankFilters(filters) {
  $("bankCurrency").value = filters.currency || "";
  for (const input of $("bankThirdOptions").querySelectorAll("input")) {
    input.checked = filters.thirds.includes(input.value);
  }
  updateBankCaption();
  $("bankThirdPicker").open = false;
}

function updateBankDimensionCaption(key) {
  const values = checkedValues("bankOptions-" + key);
  $("bankDimensionCaption-" + key).textContent = values.length === 1 ? (values[0] || "(Sin dato)") :
    values.length ? `${values.length} seleccionados` : "Todos";
}

function setupBankDwhFilters() {
  if (!catalog.bankFilters) return;
  $("bankDimensionFilters").replaceChildren(...bankDimensions.map(([key, name]) => {
    const field = el("div", null, "sales-inline-filter finance-filter-field");
    const label = el("label", name);
    label.id = "bankDimensionLabel-" + key;
    const picker = el("details", null, "finance-unit-picker");
    picker.id = "bankDimensionPicker-" + key;
    picker.setAttribute("aria-labelledby", label.id);
    const caption = el("summary", "Todos");
    caption.id = "bankDimensionCaption-" + key;
    caption.setAttribute("aria-labelledby", label.id + " " + caption.id);
    const menu = el("div", null, "finance-unit-options");
    const reset = el("button", "Todas las opciones", "btn ghost");
    reset.type = "button";
    const options = el("div");
    options.id = "bankOptions-" + key;
    menu.append(reset, options);
    picker.append(caption, menu);
    field.append(label, picker);
    reset.addEventListener("click", () => {
      options.querySelectorAll("input").forEach(input => { input.checked = false; });
      updateBankDimensionCaption(key);
      caption.focus();
    });
    options.addEventListener("change", () => updateBankDimensionCaption(key));
    picker.addEventListener("keydown", event => {
      if (event.key !== "Escape" || !picker.open) return;
      picker.open = false;
      caption.focus();
    });
    return field;
  }));
  for (const [key] of bankDimensions) setCheckboxChoices("bankOptions-" + key, catalog.bankFilters[key], "(Sin dato)");
}

function setupBankFilters(currencies, thirds) {
  setupBankDwhFilters();
  $("bankCurrency").replaceChildren(new Option("Todas", ""), ...currencies.map(name => new Option(name, name)));
  setCheckboxChoices("bankThirdOptions", thirds);
  $("bankThirdOptions").addEventListener("change", updateBankCaption);
  $("bankThirdReset").addEventListener("click", () => {
    setBankFilters({currency: $("bankCurrency").value, thirds: []});
    $("bankThirdCaption").focus();
  });
  $("bankThirdPicker").addEventListener("keydown", event => {
    if (event.key === "Escape" && $("bankThirdPicker").open) {
      $("bankThirdPicker").open = false;
      $("bankThirdCaption").focus();
    }
  });
}

function showOrigin(note, fields = [], rules = []) {
  $("financeSourceNote").textContent = note;
  $("filterContext").replaceChildren(...fields.map(([label, value]) => {
    const chip = el("div");
    chip.append(el("dt", label), el("dd", value));
    return chip;
  }));
  $("nativeRules").replaceChildren(...rules.map(rule => el("li", rule)));
}

function headerCells(labels) {
  const row = el("tr");
  for (const label of labels) {
    const cell = el("th", label);
    cell.scope = "col";
    row.append(cell);
  }
  return row;
}

function visibleValue(value) {
  const cell = el("td", value === null || value === "" ? "—" : value, "finance-value");
  if (value && (value.startsWith("-") || value.startsWith("($"))) cell.classList.add("finance-negative");
  return cell;
}

function amount(value) {
  if (value === null) return "Sin dato";
  const negative = value.startsWith("-");
  const [integer, decimal] = (negative ? value.slice(1) : value).split(".");
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (negative ? "-$ " : "$ ") + grouped + (decimal ? "," + decimal : "");
}

function drawProfitChart({points, reference}, year, periodLabel, context) {
  chartResize?.abort();
  const chart = $("profitChart");
  chart.replaceChildren();
  $("profitContext").textContent = context || (year === HISTORY ? "Por mes del año · Todo el histórico" : periodLabel);
  if (!points.length) {
    chart.append(el("p", "Sin meses en este corte.", "muted"));
    return;
  }
  if (points.every(point => point.accumulated === null)) {
    $("profitContext").textContent += " · Acumulado sin dato en este corte";
  }
  chartResize = new AbortController();
  const series = [
    {key: "net", label: "U NETA", color: "var(--navy)", format: amount},
    {key: "accumulated", label: "U NETA ACUMULADA", color: "var(--orange)", format: amount}
  ];
  const shortMonth = new Intl.DateTimeFormat("es-CO", {month: "short", timeZone: "UTC"});
  const rows = points.map(point => ({...point, axisName: shortMonth.format(new Date(Date.UTC(2000, Number(point.month) - 1, 1)))}));
  chart.append(window.pacificSalesSummaryVisuals.columns(rows, {series, reference, amountLabel: "$",
    className: "finance-profit-chart", region: "Utilidad neta por mes del año", plotLabel: "Utilidad neta y acumulada",
    categoryWidth: 44, resizeSignal: chartResize.signal, scrollNote: "Desplaza el gráfico para ver todos los meses."}));
}

function appendColumnGroups(row, columns, group, text, measureCount) {
  let previous, cell;
  for (const column of columns) {
    const key = group(column);
    if (cell && previous === key) {
      cell.colSpan += measureCount;
      continue;
    }
    cell = el("th", text(column), "er-column-group");
    cell.scope = "colgroup";
    cell.colSpan = measureCount;
    row.append(cell);
    previous = key;
  }
}

function erMatrixHeaders({dimensions, columns, measures, flatHeader, quarterHeader, dayHeader}) {
  if (flatHeader) {
    const header = headerCells([...dimensions, ...columns.map(column => column.label)]);
    for (const heading of [...header.cells].slice(0, dimensions.length)) heading.classList.add("er-dimension");
    return [header];
  }
  const yearRow = el("tr");
  for (const dimension of dimensions) {
    const cell = el("th", dimension, "er-dimension");
    cell.scope = "col";
    cell.rowSpan = 2 + Number(quarterHeader) + Number(dayHeader) + Number(measures.length > 1);
    yearRow.append(cell);
  }
  const monthRow = el("tr");
  appendColumnGroups(yearRow, columns, column => column.year || column.id, column => column.year || column.label, measures.length);
  const headers = [yearRow];
  if (quarterHeader) {
    const quarterRow = el("tr");
    appendColumnGroups(quarterRow, columns, column => column.quarter ? column.year + column.quarter : column.id,
      column => column.quarter ? `Trimestre ${column.quarter}` : "", measures.length);
    headers.push(quarterRow);
  }
  appendColumnGroups(monthRow, columns, column => column.month || column.id,
    column => column.year ? column.label + (column.calendarOnly && !dayHeader ? " · Fuera del corte actual" : "") : "", measures.length);
  headers.push(monthRow);
  if (dayHeader) {
    const dayRow = el("tr");
    appendColumnGroups(dayRow, columns, column => column.id, column =>
      column.kind === "day" ? `${column.day}${column.calendarOnly ? " · Fuera del corte actual" : ""}` : "Total del mes", measures.length);
    headers.push(dayRow);
  }
  if (measures.length > 1) headers.push(headerCells(columns.flatMap(() => measures)));
  return headers;
}

function drawErMatrix(matrix, range) {
  const {context, columns, rows, measures, dayHeader} = matrix;
  $("matrixHeader").replaceChildren(...erMatrixHeaders(matrix));
  const measure = measures.length === 1 ? measures[0] : null;
  $("matrixRange").textContent = [measure, context, range].filter(Boolean).join(" · ");
  $("matrixBody").replaceChildren(...rows.map(row => {
    const tr = el("tr", null, `finance-row-${row.kind}`);
    tr.dataset.nativeRow = row.index;
    row.labels.forEach((label, index) => {
      const cell = el(index === row.labels.length - 1 ? "th" : "td", label, "er-dimension");
      if (cell.tagName === "TH") cell.scope = "row";
      tr.append(cell);
    });
    row.values.forEach((pair, index) => {
      const cells = pair.map(visibleValue);
      if (!["month", "day", "unit"].includes(columns[index].kind) || (dayHeader && columns[index].kind === "month")) {
        cells.forEach(cell => cell.classList.add("er-period-total"));
      }
      tr.append(...cells);
    });
    return tr;
  }));
}

function drawErIndicators({indicatorLabels, indicatorYears, indicators}, label) {
  $("indicatorsMonth").textContent = label;
  const years = el("tr");
  const month = el("th", "Mes");
  month.scope = "col";
  month.rowSpan = 2;
  years.append(month);
  for (const year of indicatorYears) {
    const heading = el("th", year, "er-column-group");
    heading.colSpan = indicatorLabels.length;
    heading.scope = "colgroup";
    years.append(heading);
  }
  $("indicatorsHeader").replaceChildren(years, headerCells(indicatorYears.flatMap(() => indicatorLabels)));
  $("indicatorsBody").replaceChildren(...indicators.map(record => {
    const row = el("tr", null, record.outside.every(Boolean) ? "er-calendar-only" : null);
    row.dataset.month = record.month;
    const heading = el("th", record.label, "finance-indicator-month");
    heading.scope = "row";
    if (record.outside.every(Boolean)) heading.append(el("small", "Fuera del corte"));
    row.append(heading, ...record.values.map(visibleValue));
    return row;
  }));
}

function drawCut(payload) {
  const page = payload.page;
  const through = payload.partialThrough?.slice(-2);
  const period = payload.period.id;
  const periodLabel = through ? `${payload.period.label} · corte al día ${through}` : payload.period.label;
  $("matrixMonth").textContent = periodLabel;
  const range = payload.matrixRange;
  drawErMatrix(page.matrix, range
    ? `${range.partial ? "Período parcial" : "Fechas del corte"} · ${displayDate(range.from)} a ${displayDate(range.through)}`
    : "");
  $("erSupportingVisuals").hidden = !page.chart;
  if (page.chart) {
    drawErIndicators(page, period.length === 4 ? page.year : periodLabel);
    drawProfitChart(page.chart, page.year, periodLabel, page.chartContext);
  }
  const toggle = $("erAccountToggle");
  toggle.hidden = !page.detailAvailable;
  toggle.textContent = page.detail ? "Ver resumen" : "Ver cuentas";
  toggle.setAttribute("aria-pressed", String(page.detail));
  const days = $("erDayToggle");
  days.hidden = !page.daysAvailable;
  days.textContent = page.days ? "Ver mes" : "Ver días";
  days.setAttribute("aria-pressed", String(Boolean(page.days)));
  $("erCaptureFilters").hidden = false;
  $("erCaptureNote").hidden = false;
  $("erCaptureNote").textContent = currentView.id === ER_UDN ?
    "Fecha, gerencia, gasto y centros muestran el contexto de la captura." :
    "Las fechas y dimensiones muestran los filtros de la captura de Power BI.";
  $("erDateFrom").value = displayDate(page.bounds[0]);
  $("erDateTo").value = displayDate(page.bounds[1]);
  const context = Object.fromEntries(payload.filters.visible);
  $("erManagement").value = context.SegmentacionGerencia1;
  $("erPyg").value = context["GastoPyG / GrupoPyG"];
  $("erBusinessUnit").value = context["Unidad de negocio"];
  $("erCostCenter").value = context["Centro de costo"];
  $("erOperationCenter").value = context["Centro de operación"];
  if (payload.source.kind === "demo") {
    $("erCaptureFilters").hidden = true;
    $("erCaptureNote").hidden = !payload.comparisonNote;
    $("erCaptureNote").textContent = payload.comparisonNote || "";
    $("dwhErFilters").hidden = false;
    setDwhFilters(payload.selection);
  }
  const friendlyFilters = {
    "Años en Power BI": "Años capturados", "Fecha (segmentador)": "Fechas del informe",
    SegmentacionGerencia1: "Segmentación de gerencia", "GastoPyG / GrupoPyG": "Gastos y grupos de resultados"
  };
  showOrigin(`${payload.source.report} · ${payload.source.company}. ${page.matrix.context}.`,
    payload.filters.visible.map(([label, value]) => [friendlyFilters[label] || label, value]),
    [...payload.filters.page, ...payload.filters.report, ...payload.filters.main_visual]);
  if (payload.source.kind === "demo") {
    $("financeSourceNote").textContent = `${payload.source.report} · ${payload.source.company} · ${payload.source.currency}. ` +
      `Preparado el ${new Date(payload.source.readAtUtc).toLocaleString("es-CO", {timeZone: "America/Bogota"})}. ` +
      "Los filtros recalculan sobre esa lectura; no hay actualización automática.";
  }
  $("financeAnnounce").textContent = `${periodLabel}. ${page.matrix.rows.length} filas en ER.`;
}

function drawUtilityMatrix(matrix) {
  const groups = el("tr");
  const pyg = el("th", "PyG");
  pyg.rowSpan = 2;
  pyg.scope = "col";
  groups.append(pyg);
  for (const group of matrix.groups) {
    const heading = el("th", group.label, "er-column-group");
    heading.colSpan = matrix.measures.length;
    heading.scope = "colgroup";
    groups.append(heading);
  }
  $("utilityMatrixHead").replaceChildren(groups, headerCells(matrix.groups.flatMap(() => matrix.measures)));
  $("utilityMatrixBody").replaceChildren(...matrix.rows.map(record => {
    const row = el("tr", null, record.label === "Total" ? "finance-row-total" : null);
    const label = el("th", record.label);
    label.scope = "row";
    row.append(label, ...record.values.flatMap(measures => measures.map(visibleValue)));
    return row;
  }));
}

function drawUtility(payload) {
  chartResize?.abort();
  chartResize = new AbortController();
  drawUtilityMatrix(payload.matrix);
  $("utilityMatrixContext").textContent = payload.matrix.context;
  $("utilityChartPeriod").textContent =
    `${payload.period.label} · ${displayDate(payload.range.from)} a ${displayDate(payload.range.through)}`;
  const percentage = digits => {
    const format = new Intl.NumberFormat("es-CO", {style:"percent", minimumFractionDigits:digits, maximumFractionDigits:digits});
    return value => value === null ? "Sin dato" : format.format(Number(value));
  };
  const series = [
    {key:"gross", label:"U. BRUTA", color:"var(--navy)", format:amount},
    {key:"operating", label:"U. OPERACIONAL", color:"var(--orange)", format:amount},
    {key:"net", label:"U. NETA", color:"var(--teal)", format:amount},
    {key:"grossMargin", label:"% U. Bruta", color:"var(--navy)", format:percentage(1), line:true},
    {key:"netMargin", label:"%U. Neta", color:"var(--teal)", format:percentage(2), line:true},
    {key:"operatingMargin", label:"%U. Operacional", color:"var(--orange)", format:percentage(2), line:true},
  ];
  const shortMonth = new Intl.DateTimeFormat("es-CO", {month:"short", timeZone:"UTC"});
  const points = payload.chart.map(point => {
    const date = new Date(Date.UTC(2000, Number(point.month) - 1, 1));
    const year = point.id.slice(0, 4);
    return {...point, name:`${monthName.format(date)} de ${year}`,
      axisName:payload.period.id === HISTORY ? `${shortMonth.format(date)} ${year.slice(2)}` : shortMonth.format(date)};
  });
  $("utilityChart").replaceChildren(window.pacificSalesSummaryVisuals.columns(points, {
    series, amountLabel:"$", className:"finance-utility-chart", region:"Utilidades por mes",
    plotLabel:"Utilidades y porcentajes por mes", categoryWidth:70, resizeSignal:chartResize.signal,
    scrollNote:"Desplaza el gráfico para ver todos los meses.",
  }));
  $("utilityDataHead").replaceChildren(headerCells(["Mes", ...series.map(entry => entry.label)]));
  $("utilityDataBody").replaceChildren(...points.map(point => {
    const row = el("tr");
    const label = el("th", point.name);
    label.scope = "row";
    row.append(label, ...series.map(entry => visibleValue(point[entry.key] === null ? null : entry.format(point[entry.key]))));
    return row;
  }));
  const fields = [["Fecha desde", displayDate(payload.bounds[0])], ["Hasta (inclusive)", displayDate(payload.bounds[1])],
    ...payload.filters];
  drawRetainedFilters("utilityCaptureFilters", "utilityCaptured", fields);
  $("erCaptureNote").hidden = false;
  $("erCaptureNote").textContent = "Las fechas y dimensiones muestran los filtros de la captura de Power BI.";
  showOrigin(`${payload.source.report} · ${payload.source.company}`, fields, payload.rules);
  const live = payload.source.kind === "demo";
  $("utilityMonthToggle").hidden = !live;
  $("utilityMonthToggle").textContent = payload.matrix.detail ? "Ver totales" : "Ver meses";
  $("utilityMonthToggle").setAttribute("aria-pressed", String(Boolean(payload.matrix.detail)));
  if (live) {
    $("utilityCaptureFilters").hidden = true;
    $("erCaptureNote").hidden = !payload.comparisonNote;
    $("erCaptureNote").textContent = payload.comparisonNote || "";
    $("dwhErFilters").hidden = false;
    setDwhFilters(payload.selection);
    $("financeSourceNote").textContent = `${payload.source.report} · ${payload.source.company} · ${payload.source.currency}. ` +
      `Preparado el ${new Date(payload.source.readAtUtc).toLocaleString("es-CO", {timeZone: "America/Bogota"})}. ` +
      "Los filtros recalculan sobre esa lectura; no hay actualización automática.";
  }
  $("financeAnnounce").textContent = `${payload.period.label}. ${points.length} meses de Utilidades.`;
}

function drawRetainedFilters(target, prefix, fields) {
  const captureFilters = $(target);
  captureFilters.replaceChildren(...fields.map(([name,value], i) => {
    const field = el("div", null, "sales-inline-filter finance-filter-field");
    const input = el("input");
    input.id = prefix + i;
    input.readOnly = true;
    input.value = value;
    const label = el("label", name);
    label.htmlFor = input.id;
    field.append(label, input);
    return field;
  }));
  captureFilters.hidden = false;
}

function balanceRange(period) {
  return `${period.label} · ${displayDate(period.from)} a ${displayDate(period.through)}`;
}

function drawBalanceAccounts(groups, measures) {
  const rows = [];
  function hideBranch(branch) {
    branch.row.hidden = true;
    if (branch.toggle) {
      branch.toggle.setAttribute("aria-expanded", "false");
      branch.toggle.firstElementChild.textContent = "+";
    }
    branch.children.forEach(hideBranch);
  }
  function appendBranch(item, year, depth) {
    const row = el("tr", null, item.kind === "detail" ? null : "finance-row-" + item.kind);
    row.dataset.year = year;
    row.hidden = depth > 0;
    const label = el("th", null, "finance-account-level");
    label.scope = "row";
    label.dataset.level = depth;
    const branch = {row, toggle: null, children: []};
    if (item.children.length > 0) {
      const button = el("button", null, "finance-account-toggle");
      button.type = "button";
      button.setAttribute("aria-expanded", "false");
      const icon = el("span", "+");
      icon.setAttribute("aria-hidden", "true");
      button.append(icon, document.createTextNode(item.label));
      label.append(button);
      branch.toggle = button;
      button.addEventListener("click", () => {
        const open = button.getAttribute("aria-expanded") === "false";
        button.setAttribute("aria-expanded", String(open));
        icon.textContent = open ? "−" : "+";
        if (open) branch.children.forEach(child => { child.row.hidden = false; });
        else branch.children.forEach(hideBranch);
      });
    } else {
      label.textContent = item.label;
    }
    row.append(el("td", year), label, ...item.values.map(visibleValue));
    rows.push(row);
    branch.children = item.children.map(child => appendBranch(child, year, depth + 1));
    return branch;
  }
  for (const group of groups) {
    for (const item of group.rows) appendBranch(item, group.year, 0);
  }
  $("balanceAccountHead").replaceChildren(headerCells(["Año", "Mayor, Grupo y Cuenta", ...measures]));
  $("balanceAccountBody").replaceChildren(...rows);
}

function drawBalanceThird(payload) {
  const measures = payload.measures.map(name => balanceLabels[name]);
  const dimensions = ["Tercero", "Cuenta contable"];
  if (payload.years.length > 1) {
    const years = headerCells(dimensions);
    for (const cell of years.cells) cell.rowSpan = 2;
    for (const year of payload.years) {
      const cell = el("th", year, "er-column-group");
      cell.scope = "colgroup";
      cell.colSpan = measures.length;
      years.append(cell);
    }
    $("balanceThirdHead").replaceChildren(years, headerCells(payload.years.flatMap(() => measures)));
  } else {
    $("balanceThirdHead").replaceChildren(headerCells([...dimensions, ...measures]));
  }
  $("balanceThirdBody").replaceChildren(...payload.rows.map(item => {
    const row = el("tr", null, item.kind === "subtotal" ? "finance-row-subtotal" : null);
    const third = el("th", item.third || "—", "finance-third-name");
    third.scope = "row";
    row.append(third, el("td", item.account), ...item.values.map(visibleValue));
    return row;
  }));
  const total = el("tr", null, "finance-row-total");
  const label = el("th", "Total del corte");
  label.scope = "row";
  label.colSpan = 2;
  total.append(label, ...payload.totals.map(visibleValue));
  $("balanceThirdTotal").replaceChildren(total);
  $("balanceThirdScroll").scrollTop = 0;
  const n = new Intl.NumberFormat("es-CO");
  $("balanceThirdCount").textContent = payload.count
    ? `${n.format(payload.count)} filas · Página ${n.format(payload.page)} de ${n.format(payload.pages)}`
    : "Sin filas para esta búsqueda";
  $("balanceThirdPrevious").disabled = payload.page <= 1;
  $("balanceThirdNext").disabled = payload.page >= payload.pages;
}

async function showThirdPage(page) {
  const state = balanceThirdState;
  if (!state || currentView.id !== BALANCE) return;
  const ticket = ++balanceThirdRequest;
  const container = $("balanceThird");
  const error = $("balanceThirdError");
  container.setAttribute("aria-busy", "true");
  error.hidden = true;
  try {
    const query = new URLSearchParams({period: state.key, pagina: page, buscar: state.query});
    if (state.selection) addDwhParams(query, state.selection);
    const data = await getJson("/api/finance/v1/balance-terceros?" + query);
    if (ticket !== balanceThirdRequest || currentView.id !== BALANCE) return;
    if (data.period.id !== state.key || state.readAtUtc && data.readAtUtc !== state.readAtUtc) {
      throw new Error("período u origen");
    }
    state.page = data.page;
    drawBalanceThird(data);
  } catch {
    if (ticket === balanceThirdRequest && currentView.id === BALANCE) {
      error.textContent = "No se pudo consultar el balance por tercero.";
      error.hidden = false;
    }
  } finally {
    if (ticket === balanceThirdRequest) container.setAttribute("aria-busy", "false");
  }
}

function drawBalance(payload) {
  const measures = payload.measures.map(name => balanceLabels[name]);
  $("balanceMonthHead").replaceChildren(headerCells(["Trimestre", "Mes", ...measures]));
  $("balanceMonthBody").replaceChildren(...payload.months.map(item => {
    const row = el("tr");
    row.dataset.month = item.id;
    const label = item.partial ? item.label + " · al " + displayDate(item.through) : item.label;
    const th = el("th", label);
    th.scope = "row";
    const quarter = Math.ceil(Number(item.id.slice(-2)) / 3);
    row.append(el("td", String(quarter)), th, ...item.values.map(visibleValue));
    return row;
  }));
  $("balanceMonthContext").textContent = balanceRange(payload.period);
  drawBalanceAccounts(payload.accounts, measures);
  $("balanceAccountContext").textContent = payload.accounts.length === 1
    ? balanceRange(payload.accounts[0].range) : balanceRange(payload.period) + " · Por año";
  $("balanceThirdContext").textContent = balanceRange(payload.third.period);
  for (const id of ["balanceThirdHead", "balanceThirdBody", "balanceThirdTotal", "balanceThirdCount"]) $(id).replaceChildren();
  $("balanceThirdPrevious").disabled = true;
  $("balanceThirdNext").disabled = true;
  $("balanceThirdSearch").value = "";
  const live = payload.source.kind === "demo";
  balanceThirdState = {key: payload.third.period.id, page: 1, query: "",
    selection: live ? payload.selection : null, readAtUtc: live ? payload.source.readAtUtc : null};
  showThirdPage(1);

  const [first, last] = payload.source.dateBounds;
  const fields = live
    ? [["Fecha desde", displayDate(payload.period.from)], ["Hasta (inclusive)", displayDate(payload.period.through)],
      ...payload.liveFilters]
    : [["Fecha desde", displayDate(first)], ["Hasta (inclusive)", displayDate(last)],
      ...payload.fixedFilters.map(([name, value]) => [balanceFilterLabels[name], value])];
  $("balanceFixedFilters").hidden = live;
  $("erCaptureNote").hidden = live;
  if (!live) {
    drawRetainedFilters("balanceFixedFilters", "balanceCaptured", fields);
    $("erCaptureNote").textContent = "Fecha, NIT, tercero, cuenta y centro de costo muestran los filtros de la captura.";
  }
  showOrigin(`${payload.source.report} · ${payload.source.company}`, fields, payload.reportFilters);
  $("financeAnnounce").textContent = payload.period.label + ". " + payload.months.length + " meses de balance.";
}

const bankInteger = new Intl.NumberFormat("es-CO", {maximumFractionDigits: 0});
const bankShares = new Intl.NumberFormat("es-CO", {style: "percent", maximumFractionDigits: 2});

function bankAmount(value) {
  if (value === null) return "—";
  const number = Number(value);
  const formatted = "$" + bankInteger.format(Math.abs(number));
  return number < 0 ? "(" + formatted + ")" : formatted;
}

function drawBankCharts({currency, third, closing}, through) {
  const figures = window.pacificSalesSummaryVisuals;
  const context = "Saldo al " + displayDate(through);
  $("bankCurrencyContext").textContent = context + " · Moneda del auxiliar";
  $("bankShareContext").textContent = context;
  chartResize?.abort();
  chartResize = new AbortController();
  const empty = () => el("p", "Sin saldos para la selección.", "muted finance-bank-empty");
  $("bankCurrencyChart").replaceChildren(currency.length ? figures.columns(currency, {
    series: [{key: "balance", label: "Saldo final", color: "var(--navy)", format: bankAmount}],
    amountLabel: "$", className: "bank-currency-plot", region: "Saldo final por moneda",
    plotLabel: "Columnas de saldos por moneda", categoryWidth: 90, resizeSignal: chartResize.signal
  }) : empty());
  $("bankShareChart").replaceChildren(third.length ? figures.bankDebt(third, closing, bankAmount,
    value => bankShares.format(Number(value))) : empty());
}

function drawBankMatrix(matrix, period) {
  const measures = matrix.measures.map(name => balanceLabels[name]);
  const header = headerCells(["Detalle"]);
  if (matrix.years.length === 1) {
    $("bankMatrixHead").replaceChildren(headerCells(["Detalle", ...measures]));
  } else {
    header.cells[0].rowSpan = 2;
    for (const year of matrix.years) {
      const column = el("th", year, "er-column-group");
      column.scope = "colgroup";
      column.colSpan = measures.length;
      header.append(column);
    }
    $("bankMatrixHead").replaceChildren(header, headerCells(matrix.years.flatMap(() => measures)));
  }
  $("bankMatrixContext").textContent = balanceRange(period);
  const body = $("bankMatrixBody");
  body.replaceChildren();
  const addNode = (node, level, before) => {
    const row = el("tr");
    row.dataset.level = String(level);
    const heading = el("th", null, "finance-bank-label");
    heading.scope = "row";
    heading.style.setProperty("--bank-level", level);
    let children = [];
    const branch = {remove() {
      children.forEach(child => child.remove());
      row.remove();
    }};
    const label = node.label || "(En blanco)";
    if (node.children.length) {
      const toggle = el("button", null, "finance-account-toggle");
      const icon = el("span", "+");
      icon.setAttribute("aria-hidden", "true");
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", "false");
      toggle.append(icon, document.createTextNode(label));
      toggle.title = matrix.levels[level] + " · " + label;
      branch.expand = () => {
        const next = row.nextSibling;
        children = node.children.map(child => addNode(child, level + 1, next));
        toggle.setAttribute("aria-expanded", "true");
        icon.textContent = "−";
        return children;
      };
      toggle.addEventListener("click", () => {
        if (!children.length) branch.expand();
        else {
          children.forEach(child => child.remove());
          children = [];
          toggle.setAttribute("aria-expanded", "false");
          icon.textContent = "+";
        }
      });
      heading.append(toggle);
    } else {
      heading.textContent = label;
      heading.title = matrix.levels[level];
    }
    row.append(heading, ...node.values.map(visibleValue));
    body.insertBefore(row, before);
    return branch;
  };
  const branches = matrix.rows.map(row => addNode(row, 0, null));
  if (branches.length === 1) {
    for (const third of branches[0].expand?.() || []) third.expand?.();
  }
  if (!branches.length) {
    const empty = el("tr");
    const cell = el("td", "Sin movimientos ni saldos para la selección.", "muted");
    cell.colSpan = 1 + matrix.years.length * measures.length;
    empty.append(cell);
    body.append(empty);
  }
  const footer = $("bankMatrixTotal");
  footer.replaceChildren();
  if (matrix.total) {
    const row = el("tr", null, "finance-row-total");
    const label = el("th", "Total");
    label.scope = "row";
    row.append(label, ...matrix.total.map(visibleValue));
    footer.append(row);
  }
}

function drawBank(payload) {
  drawBankCharts(payload.charts, payload.period.through);
  drawBankMatrix(payload.matrix, payload.period);
  const live = isBankDwh();
  const [first, last] = live ? [payload.period.from, payload.period.through] : payload.source.dateBounds;
  const fields = [["Fecha desde", displayDate(first)], ["Hasta (inclusive)", displayDate(last)], ...payload.fixedFilters];
  drawRetainedFilters("bankFixedFilters", "bankCaptured", live ? payload.fixedFilters : fields);
  $("bankFilters").hidden = false;
  $("erCaptureNote").hidden = live;
  if (!live) $("erCaptureNote").textContent = "Fecha, centro de costo, cuenta y unidad muestran el contexto de la captura.";
  const selection = payload.selection;
  showOrigin(payload.source.report + " · " + payload.source.company,
    [...fields, ["Moneda", selection.currency || "Todas"], ["Tercero", selection.thirds.join(", ") || "Todos"]], payload.rules);
  $("financeAnnounce").textContent = payload.period.label + ". " + payload.matrix.nativeRows + " filas en Bancos.";
}

async function showPeriod(period, units = appliedUnits, bank = appliedBank,
    expenses = appliedExpenses.get(currentView.id) || [], dwh = appliedDwh) {
  const request = ++requestNumber;
  const view = currentView.id;
  const retainedUnitView = isRetainedUnitView();
  const content = $(periodConfig.content);
  if (view === BALANCE) {
    balanceThirdRequest++;
    balanceThirdState = null;
  }
  content.setAttribute("aria-busy", "true");
  message();
  if (!periodConfig.items.some(option => option.id === period)) {
    content.setAttribute("aria-busy", "false");
    message("Ese período no tiene un corte en la copia. Elige uno de los períodos del selector.");
    return;
  }
  try {
    const query = new URLSearchParams({period});
    if (view === ER) query.set("visuales", "true");
    if (erPages.has(view)) {
      if (accountContexts.get(view) === yearContext(period)) query.set("cuentas", "true");
    }
    if (view === ER_LY && comparisonDayPeriod === period) query.set("dias", "true");
    if (retainedUnitView) {
      for (const unit of units) query.append("unidad", unit);
    }
    if (view === BANK_DEBT) {
      if (bank.currency) query.set("moneda", bank.currency);
      for (const third of bank.thirds) query.append("tercero", third);
    }
    if (periodConfig.expenses) {
      for (const expense of expenses) query.append("gasto", expense);
    }
    if (isDwhView()) {
      addDwhParams(query, dwh);
      if (view === UTILITY && utilityDetails.get(view)) query.set("desplegar", "true");
    }
    const payload = await getJson(`/api/finance/v1/${periodConfig.route}?${query}`);
    if (request !== requestNumber) return;
    const live = payload.source.kind === "demo";
    if (payload.period.id !== period || payload.source.kind !== (isDwhView() ? "demo" : "power_bi_retained")) throw new Error("origen");
    periodConfig.render(payload);
    content.hidden = false;
    $("financeCutStatus").textContent = live
      ? `Datos de demostración · ${payload.source.currency} · ${payload.period.label} · ${payload.sourceRows.toLocaleString("es-CO")} registros de origen`
      : "Captura de Power BI · " + payload.period.label;
    $("financeSourceText").textContent = live ? "DATOS DE DEMOSTRACIÓN" : "CAPTURA DE POWER BI";
    $("financeCompany").textContent = live ? payload.source.company : "Compañía del informe";
    if (live) {
      appliedDwh = payload.selection;
      dwhSelections.set(view, payload.selection);
    }
    $("financeCutStatus").hidden = false;
    appliedPeriods.set(view, period);
    if (retainedUnitView) {
      appliedUnits = units;
      setUnitPicker(units);
    }
    if (view === BANK_DEBT) {
      appliedBank = payload.selection;
      setBankFilters(appliedBank);
    }
    if (periodConfig.expenses) {
      appliedExpenses.set(view, payload.selection.expenses);
      setExpensePicker(payload.selection.expenses);
    }
    syncLink();
  } catch {
    if (request === requestNumber) {
      content.hidden = true;
      message(isDwhView() ? "No se pudo calcular la selección. Revisa las fechas y los filtros de la demostración."
        : "No se pudo leer el corte local de Power BI.");
    }
  } finally {
    if (request === requestNumber) content.setAttribute("aria-busy", "false");
  }
}

function showView(view) {
  if (view.id === "RPT08-P01") { location.assign("/pacific-web-demo/finanzas/?vista=RPT08-P01"); return; }
  if (view.id === "RPT08-P03") { location.assign("/pacific-web-demo/finanzas/?vista=RPT08-P03"); return; }
  if (view.id === "RPT08-P02") { location.assign("/pacific-web-demo/finanzas/?vista=RPT08-P02"); return; }
  if ((view.report === "RPT07") !== true) {
    location.assign("/pacific-web-demo/finanzas/?vista=" + encodeURIComponent(view.id));
    return;
  }
  requestNumber++;
  balanceThirdRequest++;
  balanceThirdState = null;
  chartResize?.abort();
  currentView = view;
  appliedDwh = dwhSelections.get(view.id) || {};
  if (isSalesDetailDwh() && !appliedDwh.detalle_calendario) {
    appliedDwh = {...appliedDwh, ...defaultSalesDetailSelection()};
  }
  if (isLedgerDetailDwh() && !appliedDwh.contable_calendario) {
    appliedDwh = {...appliedDwh, ...defaultLedgerSelection()};
  }
  if (isPositionDwh() && !appliedDwh.situacion_anio) appliedDwh = {...catalog.positionFilters.defaults};
  if (isDwhView()) {
    setDwhFilters(appliedDwh);
    if (catalog.liveFilters) {
      for (const [key] of dwhDimensions) $("dwhField-" + key).hidden = !dwhKeysForView().includes(key);
    }
  }
  reportSelections.set(view.report, view);
  for (const tab of reportButtons) {
    const active = tab.dataset.report === view.report;
    tab.setAttribute("aria-pressed", String(active));
  }
  $("viewTitle").textContent = view.name;
  const source = $("powerBiLink");
  source.href = view.powerBiUrl;
  source.textContent = view.powerBiPageKnown ? "Ver vista en Power BI" : "Ver informe en Power BI";
  source.hidden = true;
  message();
  showOrigin(catalog.reports.find(report => report.id === view.report).name);
  $("retainedView").hidden = !erPages.has(view.id);
  $("periodContent").hidden = true;
  $("utilityContent").hidden = true;
  $("balanceContent").hidden = true;
  $("bankContent").hidden = true;
  $("costContent").hidden = true;
  $("comerContent").hidden = true;
  $("salesDetailContent").hidden = true;
  $("ledgerDetailContent").hidden = true;
  $("positionContent").hidden = true;
  $("cxpContent").hidden = true;
  $("cxpBankContent").hidden = true;
  $("exchangeContent").hidden = true;
  $("expenseBudgetContent").hidden = true;
  $("directionContent").hidden = $("balanceDirectionContent").hidden = true;
  $("centerBudgetContent").hidden = true;
  $("payrollBudgetContent").hidden = true;
  $("executionExpenseContent").hidden = true;
  $("financeCutStatus").hidden = true;
  $("erCaptureFilters").hidden = true;
  $("dwhErFilters").hidden = !isDwhView();
  $("balanceDimensionFilters").hidden = !isBalanceDwh();
  $("bankDimensionFilters").hidden = !isBankDwh();
  $("costDimensionFilters").hidden = !isCostDwh();
  $("comerDimensionFilters").hidden = !isComerDwh();
  $("salesDetailDimensions").hidden = !isSalesDetailDwh();
  $("ledgerDetailDimensions").hidden = !isLedgerDetailDwh();
  $("positionDimensions").hidden = !isPositionDwh();
  $("cxpDimensions").hidden = $("cxpCurrencyField").hidden = !isCxpDwh();
  const showBankLoans = isCxpBankDwh();
  const showExchange = isExchangeDwh();
  const showExpenseBudget = isExpenseBudgetDwh();
  const showBalanceDirection = isBalanceDirection();
  const showDirection = isDirectionDwh() || showBalanceDirection;
  $("balanceDirectionFilters").hidden = $("balanceDirectionColumns").hidden = !showBalanceDirection;
  $("bl_columnas").disabled = !showBalanceDirection;
  $("directionFilters").hidden = !isDirectionDwh();
  $("directionColumns").hidden = !isDirectionDwh() || directionBudgetView();
  $("di_columnas").disabled = $("directionColumns").hidden;
  const showCenterBudget = isCenterBudgetDwh();
  $("centerBudgetFilters").hidden = !showCenterBudget;
  const showPayrollBudget = isPayrollBudgetDwh();
  $("payrollBudgetFilters").hidden = !showPayrollBudget;
  const showExpenseExecution = isExecutionExpenseDwh();
  $("executionExpenseFilters").hidden = $("executionExpenseLimit").hidden = !showExpenseExecution;
  $("gx_hasta").disabled = !showExpenseExecution;
  $("exchangeFilters").hidden = !showExchange;
  $("expenseBudgetFilters").hidden = !showExpenseBudget;
  $("cxpBankFilters").hidden = !showBankLoans;
  for (const id of cxpBankDates) $(id).disabled = !showBankLoans;
  for (const id of ["dwhDateFrom", "dwhDateTo"]) {
    $(id).disabled = showBankLoans;
    $(id).closest(".finance-filter-field").hidden = showBankLoans;
  }
  document.querySelector('label[for="dwhDateFrom"]').textContent = isCxpDwh() ? "Vencimiento desde" : "Fecha desde";
  document.querySelector('label[for="dwhDateTo"]').textContent = isCxpDwh() ? "Vencimiento hasta" : "Hasta (inclusive)";
  $("financeYear").closest(".finance-filter-field").hidden = isSalesDetailDwh() || isLedgerDetailDwh() || isPositionDwh() || isCxpDwh() || showBankLoans || showExchange || showExpenseBudget || showExpenseExecution || showPayrollBudget || showCenterBudget || showDirection;
  $("financeMonth").closest(".finance-filter-field").hidden = isSalesDetailDwh() || isLedgerDetailDwh() || isPositionDwh() || isCxpDwh() || showBankLoans || showExchange || showExpenseBudget || showExpenseExecution || showPayrollBudget || showCenterBudget || showDirection;
  if (isCostDwh()) {
    for (const [key] of costDimensions) $("costField-" + key).hidden = !dwhKeysForView().includes(key);
  }
  $("dwhDimensionFilters").hidden = isBalanceDwh() || isBankDwh() || isCostDwh() || isComerDwh() || isSalesDetailDwh() || isLedgerDetailDwh() || isPositionDwh() || isCxpDwh() || showBankLoans || showExchange || showExpenseBudget || showExpenseExecution || showPayrollBudget || showCenterBudget || showDirection;
  for (const id of ["dwhDateFrom", "dwhDateTo"]) {
    $(id).disabled = !isDwhView() || isPositionDwh() || showExchange || showExpenseBudget || showExpenseExecution || showPayrollBudget || showCenterBudget || showDirection;
    $(id).closest(".finance-filter-field").hidden = isPositionDwh() || showExchange || showExpenseBudget || showExpenseExecution || showPayrollBudget || showCenterBudget || showDirection;
  }
  $("financeSourceText").textContent = "Cargando origen";
  $("utilityCaptureFilters").hidden = true;
  $("balanceFixedFilters").hidden = true;
  $("bankFilters").hidden = true;
  $("bankFixedFilters").hidden = true;
  $("costFixedFilters").hidden = true;
  $("erCaptureNote").hidden = true;
  $("erUnitPicker").hidden = !isRetainedUnitView();
  $("erBusinessUnit").hidden = view.id === ER_UDN;
  if (isRetainedUnitView()) setUnitPicker(appliedUnits);
  if (view.id === BANK_DEBT) setBankFilters(appliedBank);
  periodConfig = filtersFor(view);
  $("auxExpenseField").hidden = !periodConfig?.expenses;
  if (periodConfig?.expenses) {
    setCheckboxChoices("auxExpenseOptions", periodConfig.expenses);
    setExpensePicker(appliedExpenses.get(view.id) || []);
  }
  $("financeFilters").hidden = !periodConfig;
  $("pendingView").hidden = Boolean(periodConfig);
  if (periodConfig) {
    const period = appliedPeriods.get(view.id) || periodConfig.initial;
    buildPeriodControls(period);
    showPeriod(period);
  } else {
    $("pendingHelp").textContent = pendingLabels[view.state];
    $("pendingPowerBi").href = view.powerBiUrl;
    syncLink();
  }
}

$("financeYear").addEventListener("change", () => buildMonthAndQuarter());
$("financeMonth").addEventListener("change", () => {
  if ($("financeMonth").value) $("financeQuarter").value = "";
});
$("financeQuarter").addEventListener("change", () => {
  if ($("financeQuarter").value) $("financeMonth").value = "";
});
$("financeFilters").addEventListener("submit", event => {
  event.preventDefault();
  const bank = currentView.id === BANK_DEBT
    ? {currency: $("bankCurrency").value, thirds: checkedValues("bankThirdOptions")} : appliedBank;
  const expenses = periodConfig.expenses ? checkedValues("auxExpenseOptions") : [];
  showPeriod(selectedPeriod(), isRetainedUnitView() ? pickedUnits() : appliedUnits, bank, expenses,
    isDwhView() ? readDwhFilters() : appliedDwh);
});
$("balanceThirdForm").addEventListener("submit", event => {
  event.preventDefault();
  if (!balanceThirdState) return;
  balanceThirdState.query = $("balanceThirdSearch").value.trim();
  showThirdPage(1);
});
$("balanceThirdPrevious").addEventListener("click", () => {
  if (balanceThirdState) showThirdPage(balanceThirdState.page - 1);
});
$("balanceThirdNext").addEventListener("click", () => {
  if (balanceThirdState) showThirdPage(balanceThirdState.page + 1);
});
$("clearFinanceFilters").addEventListener("click", () => {
  if (isDwhView()) { appliedDwh = {}; dwhSelections.delete(currentView.id); }
  buildPeriodControls(periodConfig.initial);
  if (isRetainedUnitView()) setUnitPicker([]);
  const bank = currentView.id === BANK_DEBT ? {currency: "", thirds: []} : appliedBank;
  if (currentView.id === BANK_DEBT) setBankFilters(bank);
  if (periodConfig.expenses) setExpensePicker([]);
  const selection = isSalesDetailDwh() ? defaultSalesDetailSelection() :
    isLedgerDetailDwh() ? defaultLedgerSelection() : isPositionDwh() ? catalog.positionFilters.defaults :
    isCxpDwh() ? catalog.cxpFilters.defaults : isCxpBankDwh() ? catalog.cxpBankFilters.defaults :
    isExchangeDwh() ? catalog.exchangeFilters.defaults :
    isExpenseBudgetDwh() ? catalog.auxiliaryBudgetFilters.defaults :
    isBalanceDirection() ? catalog.balanceDirectionFilters.defaults :
    isDirectionDwh() ? directionFilterDefaults() :
    isCenterBudgetDwh() ? catalog.centerBudgetFilters.defaults :
    isPayrollBudgetDwh() ? catalog.payrollBudgetFilters.defaults :
    isExecutionExpenseDwh() ? catalog.expenseExecutionFilters.defaults : {};
  if (isPositionDwh()) $("positionColumnLevel").value = "anio";
  if (isDwhView()) setDwhFilters(selection);
  showPeriod(periodConfig.initial, [], bank, [], selection);
});
$("erAccountToggle").addEventListener("click", () => {
  const view = currentView.id;
  const period = appliedPeriods.get(view);
  const expanded = $("erAccountToggle").getAttribute("aria-pressed") === "true";
  if (expanded) accountContexts.delete(view);
  else accountContexts.set(view, yearContext(period));
  showPeriod(period);
});
$("erDayToggle").addEventListener("click", () => {
  const period = appliedPeriods.get(ER_LY);
  comparisonDayPeriod = comparisonDayPeriod === period ? undefined : period;
  showPeriod(period);
});
$("utilityMonthToggle").addEventListener("click", () => {
  const view = currentView.id;
  utilityDetails.set(view, !utilityDetails.get(view));
  showPeriod(appliedPeriods.get(view) || periodConfig.initial);
});
$("financeOriginToggle").addEventListener("click", () => {
  $("financeOrigin").hidden = !$("financeOrigin").hidden;
  $("financeOriginToggle").setAttribute("aria-expanded", String(!$("financeOrigin").hidden));
});

function mobileMenu(open) {
  $("financeSidebar").classList.toggle("open", open);
  $("financeNavToggle").setAttribute("aria-expanded", String(open));
  $("financeNavBackdrop").hidden = !open;
  $("financeNavBackdrop").classList.toggle("open", open);
}
$("financeNavToggle").addEventListener("click", () => mobileMenu($("financeNavToggle").getAttribute("aria-expanded") !== "true"));
$("financeNavBackdrop").addEventListener("click", () => mobileMenu(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && $("financeNavToggle").getAttribute("aria-expanded") === "true") {
    mobileMenu(false);
    $("financeNavToggle").focus();
  }
});

async function init() {
  try {
    catalog = await getJson("/api/finance/v1/catalog");
    setupDwhFilters();
    if (catalog.balanceFilters) {
      setupLookupFilters("balanceDimensionFilters", balanceDimensions, balancePickers, "balance", "balance-options");
    }
    if (catalog.costFilters) {
      setupLookupFilters("costDimensionFilters", costDimensions, costPickers, "cost", "variacion-centro-costo/opciones");
    }
    if (!catalog.dwhViews?.includes(ER_UDN)) setupUnitPicker(catalog.erUnits);
    setupBankFilters(catalog.bankCurrencies, catalog.bankThirds);
    setupExpensePicker();
    const byReport = catalog.reports.map(report => catalog.views.filter(view => view.report === report.id));
    for (const [index, report] of catalog.reports.entries()) {
      const button = el("button", report.label, "sales-report-button");
      button.type = "button";
      button.dataset.report = report.id;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        const group = byReport[index];
        const view = reportSelections.get(report.id) || group.find(item => item.state === "observed") || group[0];
        if (view !== currentView) showView(view);
      });
      reportButtons.push(button);
    }
    $("financeReportTabs").replaceChildren(...reportButtons);
    if (!$("showCatalog").hidden) window.pacificSalesViewCatalog.create({
      trigger: $("showCatalog"), moduleName: "Finanzas", pickerId: "financeCatalog",
      searchId: "financeCatalogSearch", searchPlaceholder: "Ej. balance, cartera o presupuesto",
      shortNames: ["Todos", "Financiero", "Gastos", "Presupuesto", "Razones financieras"],
      reports: catalog.reports.map((report, i) => ({name: report.label,
        views: byReport[i].map(view => [view.name, view.state === "observed" ? "retained" : null])})),
      activeReport: () => Math.max(0, catalog.reports.findIndex(report => report.id === currentView?.report)),
      current: (i, position) => byReport[i][position] === currentView,
      onSelect: (i, position) => showView(byReport[i][position]),
      describe: (i, position) => {
        const view = byReport[i][position];
        if ((view.report === "RPT07") !== true && isDwhView(view)) {
          return {mode: "dwh", shape: "table", legend: view.name, description: view.group};
        }
        if (view.id === ER) return {description: "Revisa movimientos, márgenes, EBITDA y utilidad neta.",
          shape: "trend", legend: "Utilidad neta",
          previewCaption: "Datos de demostración"};
        if (view.id === UTILITY) return {description: "Consulta PyG y compara la utilidad bruta, operacional y neta por mes.",
          shape: "trend", legend: "Utilidades"};
        if (view.id === ER_MONTH) return {description: "Consulta ER por mes y cuenta, márgenes, EBITDA y utilidad neta.",
          shape: "table", legend: "ER por mes"};
        if (view.id === ER_LY) return {description: "Compara el actual con el año anterior y consulta la variación por mes y día.",
          shape: "table", legend: "ER · Comparación anual"};
        if (view.id === ER_UDN) return {description: "Consulta Movimiento por unidad de negocio y desglosa el ER por cuenta.",
          shape: "table", legend: "ER por unidad"};
        if (view.id === BALANCE) return {description: "Consulta saldos, débitos y créditos por mes, cuenta y tercero.",
          shape: "table", legend: "Saldos · Mayor"};
        if (view.id === BANK_DEBT) return {description: "Consulta el saldo por moneda y banco y los asientos con sus notas.",
          shape: "trend", legend: "Saldos bancarios"};
        if (view.id === AUXILIARY_VARIATION) return {description: "Consulta los gastos por cuenta, tercero y unidad de negocio.",
          shape: "table", legend: "Gastos Pacific"};
        if (view.id === GROUP_VARIATION) return {description: "Consulta los gastos por área, concepto, cuenta contable y tercero.",
          shape: "table", legend: "Gastos Pacific por área"};
        if (isBalanceDirection(view)) return {mode: "dwh", shape: "table", legend: view.name,
          description: "Balance e indicadores de Dirección."};
        if (isDirectionDwh(view)) return {mode: "dwh", shape: "table", legend: view.name,
          description: directionBudgetView(view) ? "Presupuesto, ejecución e indicadores de Dirección."
            : "Estado de resultados, indicadores y ajustes de Dirección."};
        if (isCenterBudgetDwh(view)) return {mode: "dwh", shape: "table", legend: view.name,
          description: centerViewDescription(view)};
        if (isPayrollBudgetDwh(view)) return {mode: "dwh", shape: "table", legend: "Ppto Concepto Nómina",
          description: "Presupuesto mensual, cantidades y cuentas de gastos de personal."};
        if (isExecutionExpenseDwh(view)) return {mode: "dwh", shape: "table", legend: "Ejecución Gastos",
          description: "Datos de demostración · Movimiento y variación mensual."};
        if (isExpenseBudgetDwh(view)) return {mode: "dwh", shape: "table", legend: "Presupuesto y ejecución",
          description: "Datos de demostración · Variaciones por auxiliar."};
        if (isExchangeDwh(view)) return {mode: "dwh", shape: "table", legend: "Diferencia en cambio",
          description: "Datos de demostración · Movimiento de diferencia en cambio y acumulado anual."};
        if (isCxpBankDwh(view)) return {mode: "dwh", shape: "table", legend: "CxP Bancos",
          description: "Datos de demostración · Obligaciones y saldos contables de bancos."};
        if (isCxpDwh(view)) return {mode: "dwh", shape: "table", legend: "Cuentas por pagar",
          description: "Datos de demostración · Saldos por proveedor, vencimiento y moneda."};
        return {description: view.group, shape: "table", legend: view.group};
      }
    });
    if (catalog.comerFinFilters) {
      setupLookupFilters("comerDimensionFilters", comerDimensions, comerPickers, "comer", "comer-fin-opciones");
    }
    if (catalog.salesDetailFilters) {
      setupLookupFilters("salesDetailDimensions", salesDetailDimensions, salesDetailPickers, "detalle", "detalle-ventas-opciones");
      $("salesDetailPrevious").addEventListener("click", () => moveSalesDetail(-1));
      $("salesDetailNext").addEventListener("click", () => moveSalesDetail(1));
    }
    if (catalog.ledgerDetailFilters) {
      setupLookupFilters("ledgerDetailDimensions", ledgerDimensions, ledgerPickers, "contable", "detalle-contable-opciones");
      $("ledgerDetailPrevious").addEventListener("click", () => moveLedgerDetail(-1));
      $("ledgerDetailNext").addEventListener("click", () => moveLedgerDetail(1));
    }
    if (catalog.positionFilters) {
      setupLookupFilters("positionDimensions", positionDimensions, positionPickers, "situacion", "estado-situacion-opciones");
      $("positionColumnLevel").addEventListener("change", () => showPeriod(HISTORY));
    }
    if (catalog.cxpFilters) {
      setupDropdownFilters("cxpDimensions", cxpDimensions, cxpPickers, "cxp", "cuentas-por-pagar-opciones");
    }
    if (catalog.cxpBankFilters) {
      setupDropdownFilters("cxpBankDimensions", cxpBankDimensions, cxpBankPickers, "cxpb",
        "cuentas-por-pagar-bancos-opciones");
    }
    if (catalog.exchangeFilters) {
      setupDropdownFilters("exchangeFilters", exchangeDimensions, exchangePickers, "fx", "diferencia-cambio-opciones");
      $("exchangeColumnLevel").addEventListener("change", event => {
        appliedDwh = {...appliedDwh, fx_columnas: event.currentTarget.value};
        showPeriod(HISTORY);
      });
    }
    if (catalog.auxiliaryBudgetFilters) setupExpenseBudget();
    if (catalog.directionFilters) setupDirection();
    if (catalog.balanceDirectionFilters) setupBalanceDirection();
    if (catalog.centerBudgetFilters) setupCenterBudget();
    if (catalog.payrollBudgetFilters) setupPayrollBudget();
    if (catalog.expenseExecutionFilters) setupExecutionExpense();
    $("showCatalog").disabled = $("showCatalog").hidden;
    const params = new URL(location.href).searchParams;
    const id = params.get("vista") || catalog.defaultView;
    const view = catalog.views.find(item => item.id === id);
    if (view) {
      const filters = filtersFor(view);
      if (params.has("period") && filters) appliedPeriods.set(id, params.get("period"));
      if (catalog.dwhViews?.includes(id)) {
        appliedDwh = Object.fromEntries(dwhDimensions.map(([key]) => [key, [...new Set(params.getAll(key))]]));
        if (params.has("desde")) appliedDwh.desde = params.get("desde");
        if (params.has("hasta")) appliedDwh.hasta = params.get("hasta");
        if (params.has("mes")) appliedDwh.mes = params.get("mes");
        if (params.has("trimestre")) appliedDwh.trimestre = params.get("trimestre");
        dwhSelections.set(id, appliedDwh);
      }
      if (isPositionDwh(view)) {
        const selection = {};
        for (const [key] of positionDimensions) {
          const ids = params.getAll(key).map(Number).filter(Number.isSafeInteger);
          if (ids.length) selection[key] = key === "situacion_anio" && ids[0] === 0 ? [] : ids;
        }
        dwhSelections.set(id, {...catalog.positionFilters.defaults, ...selection});
        const level = params.get("nivel");
        if (["anio", "trimestre", "mes"].includes(level)) $("positionColumnLevel").value = level;
      }
      if (isCxpDwh(view)) dwhSelections.set(id, readCxpLink(params));
      if (isCxpBankDwh(view)) dwhSelections.set(id, readCxpBankLink(params));
      if (isExchangeDwh(view)) dwhSelections.set(id, readExchangeLink(params));
      if (isExpenseBudgetDwh(view)) dwhSelections.set(id, readExpenseBudgetLink(params));
      if (isBalanceDirection(view)) dwhSelections.set(id, readBalanceDirectionLink(params));
      if (isDirectionDwh(view)) dwhSelections.set(id, readDirectionLink(params, view));
      if (isCenterBudgetDwh(view)) dwhSelections.set(id, readCenterBudgetLink(params, view));
      if (isPayrollBudgetDwh(view)) dwhSelections.set(id, readPayrollBudgetLink(params));
      if (isExecutionExpenseDwh(view)) dwhSelections.set(id, readExecutionExpenseLink(params));
      if (isRetainedUnitView(view)) appliedUnits = [...new Set(params.getAll("unidad"))];
      if (filters?.expenses) appliedExpenses.set(id, filters.expenses.filter(expense => params.getAll("gasto").includes(expense)));
      if (id === BANK_DEBT) {
        appliedBank = {currency: catalog.bankCurrencies.includes(params.get("moneda")) ? params.get("moneda") : "",
          thirds: [...new Set(params.getAll("tercero"))].filter(name => catalog.bankThirds.includes(name))};
      }
      showView(view);
    }
    else {
      $("viewTitle").textContent = "Vista no encontrada";
      message("El enlace no corresponde a una vista del catálogo. Usa Cambiar vista para abrir una disponible.");
    }
  } catch {
    message("No se pudo leer el catálogo local de Finanzas.");
  }
}

init();
