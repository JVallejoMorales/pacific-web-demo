(() => {
  "use strict";

  const reports = [
    ["RPT06", "Financiero", "02. Pacific Financiero", [
      "ER General Piloto", "ER General", "ER_2 x Utilidad", "ER_3 x Mes", "ER_4 & LY", "ER_5 x UDN",
      "Balance de Comprobación", "Deudas Bancarias", "VAR. Concepto x C.Costo", "VAR. Concepto x Desc.Auxiliar",
      "VAR. Concepto x Grupo x Tercero", "COMER vs FIN", "Info para validación detalle ventas",
      "Info para validación Contabilidad", "Estado de situación financiera", "CxP", "CxP Bancos", "Diferencia en cambio"]],
    ["RPT05", "Ejecución Gastos Dirección", "02. Pacific Ejecución Gastos Dirección", [
      "Variaciones (CCdesc) - Ppto vs. Ejecución", "Ejecución Gastos", "Ppto Concepto Nómina", "Ppto CC"]],
    ["RPT07", "Presupuestado vs Ejecución", "02. Pacific Presupuestado vs Ejecución", [
      "ER - Ejecución Dirección (Mill)", "ER - Ppto vs. Ejecución Dirección (Mill)", "BL Dirección (Mill)",
      "BL Dirección", "Ppto Concepto", "Ppto Concepto Nómina", "Ppto UN", "Ppto CC",
      "Variaciones (Auxiliar) - Ppto vs. Ejecución", "Variaciones (Auxiliar2) - Ppto vs. Ejecución",
      "Variaciones (CC) - Ppto vs. Ejecución", "Variaciones (CCdesc) - Ppto vs. Ejecución",
      "Variaciones (UN) - Ppto vs. Ejecución", "ER - Ppto vs. Ejecución", "ER - Ppto vs. Ejecución - UN",
      "ER - Ppto vs. Ejecución*"]],
    ["RPT08", "Razones Financieras", "02. Pacific Razones Financieras", ["Cartera", "Cartera Vendedor Cuenta", "Ventas - CxC"]],
  ];

  const routeIds = {
    "RPT06-P02": "er-general", "RPT06-P03": "er-utilidad", "RPT06-P04": "er-mes", "RPT06-P05": "er-ly",
    "RPT06-P06": "er-udn", "RPT06-P07": "balance", "RPT06-P08": "deudas-bancarias",
    "RPT06-P09": "variacion-centro-costo", "RPT06-P10": "variacion-desc-auxiliar", "RPT06-P11": "variacion-grupo-tercero",
    "RPT06-P12": "comer-fin", "RPT06-P13": "detalle-ventas", "RPT06-P14": "detalle-contable",
    "RPT06-P15": "estado-situacion", "RPT06-P16": "cuentas-por-pagar", "RPT06-P17": "cuentas-por-pagar-bancos",
    "RPT06-P18": "diferencia-cambio", "RPT05-P01": "variaciones-gastos-direccion", "RPT05-P02": "ejecucion-gastos",
    "RPT05-P03": "presupuesto-nomina", "RPT05-P04": "ppto-cc", "RPT07-P01": "er-direccion", "RPT07-P02": "er-ppto-direccion",
    "RPT07-P03": "bl-direccion", "RPT07-P04": "bl-direccion-pesos", "RPT07-P05": "ppto-concepto",
    "RPT07-P06": "presupuesto-nomina-direccion", "RPT07-P07": "ppto-un", "RPT07-P08": "ppto-cc-direccion",
    "RPT07-P09": "variaciones-auxiliar-direccion", "RPT07-P10": "variaciones-auxiliar2-direccion",
    "RPT07-P11": "variaciones-cc-direccion", "RPT07-P12": "variaciones-ccdesc-direccion", "RPT07-P13": "variaciones-un-direccion",
    "RPT07-P14": "er-presupuesto-direccion", "RPT07-P15": "er-presupuesto-un-direccion",
    "RPT07-P16": "er-presupuesto-mensual-direccion", "RPT08-P01": "cartera", "RPT08-P02": "cartera-vendedor", "RPT08-P03": "ventas-cxc",
  };

  const months = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const years = [2025, 2026];
  const units = ["Canal Mayorista Demo", "Canal Retail Demo", "Servicios Demo"];
  const centers = ["Administración Demo", "Logística Demo", "Comercial Demo"];
  const branches = ["Centro Demo Norte", "Centro Demo Sur"];
  const parties = ["Cliente Ejemplo Alfa", "Cliente Ejemplo Beta", "Cliente Ejemplo Gamma"];
  const suppliers = ["Proveedor Ejemplo Delta", "Proveedor Ejemplo Epsilon", "Proveedor Ejemplo Zeta"];
  const banks = ["Banco Ejemplo Azul", "Banco Ejemplo Verde"];
  const sellers = ["Vendedor Demo A", "Vendedor Demo B"];
  const movements = [
    {account: "410500", group: "Ingresos operacionales", expense: "Ventas", label: "Ventas de demostración", base: [84_000_000, 56_000_000, 29_000_000]},
    {account: "610500", group: "Costo de ventas", expense: "Costos directos", label: "Costo de productos demo", base: [-44_000_000, -32_000_000, -14_000_000]},
    {account: "510500", group: "Gastos administrativos", expense: "Nómina y personal", label: "Nómina de demostración", base: [-9_200_000, -6_000_000, -5_200_000]},
    {account: "520500", group: "Gastos comerciales", expense: "Servicios", label: "Transporte y servicios demo", base: [-5_100_000, -3_350_000, -2_750_000]},
    {account: "530500", group: "Gastos financieros", expense: "Intereses", label: "Intereses de demostración", base: [-2_120_000, -1_150_000, -820_000]},
    {account: "540500", group: "Impuestos", expense: "Impuestos", label: "Impuesto de demostración", base: [-4_100_000, -3_450_000, -1_610_000]},
  ];
  const label = "Datos de demostración";
  const bounds = ["2025-01-01", "2026-12-31"];
  const source = {
    kind: "demo", mode: "demo", label, company: "Compañía 1 · Demostración", currency: "COP",
    report: "Finanzas", object: "Libro contable ficticio", instance: "finanzas-demo-1",
    table: "Movimientos ficticios", dimension: "Catálogo de demostración", budgetTable: "Presupuesto ficticio",
    readAtUtc: "2026-11-30T00:00:00Z", dateBounds: bounds, through: bounds[1], dwhThrough: bounds[1],
    nativeThrough: bounds[1], databaseConnected: false, nativeVisibleUpdate: label, nativePartition: label,
    comparisonNote: "Datos ficticios preparados para recorrer las vistas de Finanzas.",
  };

  const monthId = (year, month) => year + "-" + String(month).padStart(2, "0");
  const monthPeriods = years.flatMap(year => months.map((_, index) => monthId(year, index + 1)));
  const periodName = id => id === "historico" ? "Todo el histórico de demostración"
    : id === "calendario" ? "Calendario" : id.includes("-Q") ? "Trimestre " + id.slice(-1) + " de " + id.slice(0, 4)
    : id.length < 7 ? id : months[Number(id.slice(5)) - 1] + " de " + id.slice(0, 4);
  const periodDef = id => ({id, label: periodName(id)});
  const periods = [...monthPeriods, ...years.flatMap(year => [1, 2, 3, 4].map(q => year + "-Q" + q)),
    ...years.map(String), "historico"].map(periodDef);
  const periodMonths = id => id === "historico" || id === "calendario" || !id ? monthPeriods
    : id.includes("-Q") ? monthPeriods.filter(month => month.startsWith(id.slice(0, 4)) && Math.ceil(Number(month.slice(5)) / 3) === Number(id.slice(-1)))
    : monthPeriods.filter(month => month.startsWith(id));
  const monthWeights = [0.94, 0.89, 0.97, 1.06, 0.98, 1.1, 1.02, 1.13, 1.07, 1.08, 1.18, 1.25];
  const ledger = monthPeriods.flatMap(period => {
    const month = Number(period.slice(-2));
    const year = Number(period.slice(0, 4));
    return units.flatMap((unit, u) => movements.map((entry, e) => {
      const value = Math.round(entry.base[u] * monthWeights[month - 1] * (year === 2025 ? 0.87 : 1) * (1 + ((month + e + 2 * u) % 7 - 3) / 120));
      return {...entry, id: period + "-" + u + "-" + e, period, year, month, unit, u, e,
        date: period + "-" + String(8 + 4 * u + e).padStart(2, "0"), center: centers[(e + u) % centers.length],
        branch: branches[u % branches.length], party: e === 0 ? parties[u] : suppliers[u],
        value, budget: Math.round(value * (0.93 + ((e + month) % 5) / 32))};
    }));
  });

  const unique = rows => [...new Set(rows)];
  const sum = (rows, field = "value") => rows.reduce((total, row) => total + row[field], 0);
  const signed = value => String(Math.round(value));
  const numeric = new Intl.NumberFormat("es-CO", {maximumFractionDigits: 0});
  const pct = new Intl.NumberFormat("es-CO", {style: "percent", maximumFractionDigits: 1});
  const formatted = value => "$ " + numeric.format(value);
  const withIds = (items, start = 1) => items.map((text, i) => ({id: start + i, label: text}));
  const periodIds = monthPeriods.map(id => ({id: Number(id.replace("-", "")), label: periodName(id)}));
  const supplied = {
    gerencia: ["Operación Demo", "Administración Demo"], gasto: movements.map(x => x.expense),
    grupo: movements.map(x => x.group), unidad: units, centro: centers, operacion: branches, tercero: [...parties, ...suppliers, ...banks],
    nit: ["DEMO-001", "DEMO-002", "DEMO-003"], balance_tercero: [...parties, ...suppliers],
    balance_descripcion: movements.map(x => x.label), balance_cuenta: movements.map(x => x.account), balance_centro: centers,
    deuda_cuenta: ["210500", "210510"], deuda_descripcion: ["Obligaciones demo COP", "Obligaciones demo USD"], deuda_centro: centers,
    costo_gasto: movements.slice(2).map(x => x.expense), costo_auxiliar: movements.map(x => x.account),
    costo_cuenta: movements.map(x => x.account), costo_razon: suppliers, costo_centro: centers, costo_operacion: branches,
    costo_unidad: units, costo_tipo: ["Operacional", "No operacional"], costo_concepto: movements.slice(2).map(x => x.label),
    comer_cuenta: movements.map(x => x.account), comer_centro: branches, comer_unidad: units, comer_cliente: parties,
    comer_estado: ["Contabilizado", "Pendiente"], detalle_calendario: monthPeriods, detalle_cliente: parties,
    detalle_centro: branches, detalle_unidad: units, detalle_tipo: ["Factura Demo"], detalle_vendedor: sellers,
    contable_calendario: monthPeriods, contable_asiento: ["AS-DEMO-001", "AS-DEMO-002", "AS-DEMO-003"],
    contable_unidad: units, contable_costo: centers, contable_operacion: branches, contable_cuenta: movements.map(x => x.account),
    contable_estado: ["Contabilizado"], situacion_anio: years.map(String), situacion_grupo: ["Activo", "Pasivo", "Patrimonio"], situacion_cuenta: movements.map(x => x.account),
  };
  const optionsFor = Object.fromEntries(Object.entries(supplied).map(([key, choices]) => [key, withIds(choices)]));
  for (const key of ["di_periodo", "bl_periodo", "eg_periodo", "gx_periodo", "fx_periodo"]) optionsFor[key] = periodIds;
  for (const key of ["pc_anio", "nm_anio", "fx_anio"]) optionsFor[key] = years.map(year => ({id: year, label: String(year)}));
  for (const key of ["di_udn", "eg_udn", "gx_udn", "pc_udn", "nm_udn"]) optionsFor[key] = withIds(units);
  for (const key of ["di_costo", "eg_centro", "gx_centro", "pc_centro", "nm_centro", "cxp_centro", "cxpb_centro"]) optionsFor[key] = withIds(centers);
  for (const key of ["di_pyg", "eg_cuenta", "gx_cuenta", "fx_cuenta", "pc_concepto", "nm_concepto"]) optionsFor[key] = withIds(movements.map(x => x.group));
  for (const key of ["eg_tipo", "gx_tipo", "pc_tipo", "nm_tipo", "pc_clase", "nm_clase"]) optionsFor[key] = withIds(["Operacional", "No operacional"]);
  for (const key of ["cxp_tercero", "cxpb_tercero", "fx_tercero"]) optionsFor[key] = withIds(key === "cxpb_tercero" ? banks : suppliers);
  optionsFor.cxp_moneda = optionsFor.cxpb_moneda = withIds(["COP", "USD"]);

  const fieldKeys = prefix => Object.keys(optionsFor).filter(key => key.startsWith(prefix + "_"));
  const fields = {
    "RPT06-P07": ["nit", ...fieldKeys("balance")], "RPT06-P08": fieldKeys("deuda"),
    "RPT06-P09": fieldKeys("costo"), "RPT06-P10": fieldKeys("costo").filter(key => key !== "costo_tipo"),
    "RPT06-P11": fieldKeys("costo").filter(key => key !== "costo_tipo"), "RPT06-P12": fieldKeys("comer"),
    "RPT06-P13": fieldKeys("detalle"), "RPT06-P14": fieldKeys("contable"), "RPT06-P15": fieldKeys("situacion"),
  };
  const dimensions = ["gerencia", "gasto", "grupo", "unidad", "centro", "operacion", "tercero"];
  for (const id of ["RPT06-P02", "RPT06-P03", "RPT06-P04", "RPT06-P05", "RPT06-P06"]) fields[id] = dimensions;
  const filterSet = defaults => ({bounds, defaults, labels: Object.fromEntries(Object.entries(optionsFor).map(([key, options]) =>
    [key, Object.fromEntries(options.map(item => [item.id, item.label]))]))});
  const dateFilter = filterSet({desde: bounds[0], hasta: bounds[1]});
  const options = {bounds, defaults: {}, labels: dateFilter.labels};
  const defaultYear = "2026";
  const defaultPeriod = defaultYear;
  const direction = filterSet({di_periodo: [202608, 202609, 202610], di_columnas: "mes"});
  const expense = filterSet({eg_periodo: [202608, 202609, 202610], eg_columnas_tipo: "mes", eg_columnas_clase: "mes"});
  const payroll = filterSet({nm_anio: [2026]});
  const centerBudget = filterSet({pc_anio: [2026]});
  const assets = filterSet({bl_periodo: [202608, 202609, 202610], bl_columnas: "mes"});
  const catalog = {
    reports: reports.map(([id, caption, name, views]) => ({id, label: caption, name, count: views.length})),
    views: reports.flatMap(([report, caption, _, views]) => views.map((name, i) => {
      const id = report + "-P" + String(i + 1).padStart(2, "0");
      const state = id === "RPT06-P01" ? "inventory" : "observed";
      return {id, report, name, state, group: caption, powerBiPageKnown: false};
    })),
    defaultView: "RPT07-P01",
    dwhViews: [], dwhFilterKeys: fields,
    defaultPeriod, availablePeriods: periods, utilityPeriods: periods, utilityDefaultPeriod: defaultPeriod,
    erComparisonPeriods: periods, erComparisonDefaultPeriod: defaultPeriod, erUnitPeriods: periods, erUnitDefaultPeriod: defaultPeriod,
    erUnits: units, balanceFilters: options, balancePeriods: periods, balanceDefaultPeriod: defaultPeriod,
    bankPeriods: periods, bankDefaultPeriod: defaultPeriod, bankCurrencies: ["COP", "USD"], bankThirds: banks,
    bankFilters: {...options, ...Object.fromEntries(fieldKeys("deuda").map(key => [key, supplied[key]]))},
    costFilters: options, costPeriods: periods, costDefaultPeriod: defaultPeriod,
    auxiliaryPeriods: periods, auxiliaryDefaultPeriod: defaultPeriod, auxiliaryExpenses: supplied.costo_gasto,
    groupPeriods: periods, groupDefaultPeriod: defaultPeriod, groupExpenses: supplied.costo_gasto,
    comerFinFilters: options, comerFinPeriods: [...periods, periodDef("calendario")], comerFinDefaultPeriod: defaultPeriod,
    salesDetailFilters: options, salesDetailPeriods: periods, salesDetailDefaultPeriod: defaultPeriod,
    ledgerDetailPeriods: periods, ledgerDetailFilters: options,
    positionFilters: filterSet({situacion_anio: [2]}), positionPeriods: periods, cxpPeriods: periods, cxpBankPeriods: periods,
    cxpFilters: filterSet({...dateFilter.defaults}), cxpBankFilters: filterSet({...dateFilter.defaults}),
    directionFilters: direction, directionBudgetFilters: direction, directionStatementFilters: direction,
    directionUnitFilters: filterSet({...direction.defaults, di_columnas: "unidad"}), directionMonthlyStatementFilters: direction,
    balanceDirectionFilters: assets, centerBudgetFilters: centerBudget, expenseCenterBudgetFilters: centerBudget,
    payrollBudgetFilters: payroll, expensePayrollBudgetFilters: payroll,
    expenseBudgetFilters: expense, auxiliaryBudgetFilters: expense,
    expenseExecutionFilters: {...filterSet({gx_periodo: [202608, 202609, 202610], gx_hasta: bounds[1]}), dateBounds: bounds},
    exchangeFilters: {...filterSet({fx_anio: years.map(String), fx_columnas: "mes"}), years: years.map(String)},
    liveFilters: {...options, options: supplied},
  };

  const routeSelection = (params, defaults = {}, activeFields = []) => {
    const selected = {...defaults};
    for (const field of activeFields) {
      const requested = params.getAll(field).filter(id => id !== "0");
      selected[field] = params.has(field) ? requested.map(id => /^\d+$/.test(id) && optionsFor[field] ? Number(id) : id) : (selected[field] || []);
    }
    for (const [key, value] of params) if (!activeFields.includes(key)) selected[key] = value;
    return selected;
  };
  function resolveSelection(params, fields, defaults) {
    const selected = routeSelection(params, defaults, fields);
    return {...selected, desde: selected.desde || bounds[0], hasta: selected.hasta || bounds[1]};
  }
  function tagFor(field, row) {
    if (field.endsWith("_periodo") || field === "gx_fecha") return Number(row.period.replace("-", ""));
    if (field.endsWith("_mes")) return row.month;
    if (field.endsWith("_dia")) return Number(row.date.slice(-2));
    if (field === "gx_gasto" || field === "situacion_gasto") return row.expense;
    if (field === "gx_concepto") return row.label;
    if (field === "situacion_razon" || field === "balance_tercero") return row.party;
    if (field === "nit") return supplied.nit[row.u];
    if (field === "contable_asiento") return supplied.contable_asiento[row.u];
    if (field === "detalle_tipo") return supplied.detalle_tipo[0];
    if (field.endsWith("_calendario")) return row.period;
    if (field.endsWith("_anio")) return row.year;
    if (field.endsWith("_udn") || field.endsWith("_unidad") || field === "unidad") return row.unit;
    if (field.endsWith("_centro") && /^(detalle|comer)_/.test(field) || field === "operacion" || field.endsWith("_operacion")) return row.branch;
    if (field.endsWith("_centro") || field.endsWith("_costo") || field === "centro") return row.center;
    if (field.endsWith("_tercero") || field === "tercero") return row.party;
    if (field.endsWith("_cliente")) return parties[row.u];
    if (field === "gerencia") return supplied.gerencia[Number(row.e > 1)];
    if (field === "gasto" || field === "costo_gasto") return row.expense;
    if (field === "costo_concepto" || field === "balance_descripcion") return row.label;
    if (field === "grupo" || field === "di_pyg" || /^(eg|gx|fx)_cuenta$/.test(field) || /^(pc|nm)_concepto$/.test(field)) return row.group;
    if (field.endsWith("_cuenta") || field.endsWith("_auxiliar")) return row.account;
    if (field === "costo_razon") return suppliers[row.u];
    if (field.endsWith("_vendedor")) return sellers[row.u % 2];
    if (field.endsWith("_estado")) return "Contabilizado";
    if (/^(pc|nm|eg|gx)_/.test(field) || field === "costo_tipo") return supplied.costo_tipo[Number(row.e > 3)];
    return undefined;
  }
  function includesOption(field, ids, row) {
    if (!ids?.length) return true;
    const actual = tagFor(field, row);
    if (actual === undefined) return true;
    return ids.some(id => String(actual) === String(id) || String(actual) === optionsFor[field]?.find(option => option.id === id)?.label);
  }
  function slice(params, selection, keys) {
    const matching = periodMonths(selection.period);
    return ledger.filter(row => matching.includes(row.period) && row.date >= selection.desde && row.date <= (selection.gx_hasta || selection.hasta)
      && keys.every(key => includesOption(key, selection[key], row)));
  }
  const result = (params, selection, rows, body) => ({period: periodDef(params.get("period") || "historico"), selection,
    source: {...source}, sourceRows: rows.length, ...body});
  const monthColumns = rows => unique(rows.map(row => row.period)).map(id => ({
    id, year: Number(id.slice(0, 4)), month: Number(id.slice(5)), quarter: Math.ceil(Number(id.slice(5)) / 3),
    choice: Number(id.replace("-", "")), label: periodName(id).split(" de ")[0], kind: "month", total: false,
    matches: row => row.period === id,
  }));
  function columnsFor(rows, mode) {
    if (mode === "unidad") return units.map((unit, i) => ({id: i + 1, label: unit, headings: [unit], year: "", kind: "unit",
      matches: row => row.unit === unit}));
    if (!["anio", "trimestre"].includes(mode)) return monthColumns(rows);
    const ids = unique(rows.map(row => mode === "anio" ? String(row.year) : row.year + "-Q" + Math.ceil(row.month / 3)));
    return ids.map(id => ({id, label: periodName(id), year: Number(id.slice(0, 4)), month: 0,
      kind: mode === "anio" ? "year" : "quarter", choice: Number(id.replace("-Q", "0")), matches: row => periodMonths(id).includes(row.period)}));
  }
  const totalColumn = {id: "total", label: "Total", year: null, month: 0, choice: 0, total: true, kind: "total", matches: () => true};
  const stableId = (namespace, key) => Array.from(namespace + key, char => char.charCodeAt(0).toString(16)).join("").slice(0, 64).padEnd(64, "0");
  const buckets = (rows, cols, calculator) => cols.flatMap(col => calculator(rows.filter(col.matches)));
  function tree(rows, levels, cols, calculator, namespace = "", depth = 0) {
    if (!levels.length) return [];
    const key = levels[0];
    return unique(rows.map(row => row[key])).map(value => {
      const entries = rows.filter(row => row[key] === value);
      const id = stableId(namespace, String(value));
      return {id, label: value, code: key === "account" ? value : undefined,
        values: buckets(entries, cols, calculator), children: tree(entries, levels.slice(1), cols, calculator, id.slice(0, 18), depth + 1)};
    });
  }
  const ratio = (a, b) => b ? (a / b).toFixed(5) : null;
  const metrics = rows => {
    const sales = sum(rows.filter(row => row.e === 0));
    const gross = sum(rows.filter(row => row.e < 2));
    const operating = sum(rows.filter(row => row.e < 4));
    const net = sum(rows);
    const ebitda = operating + Math.round(sales * 0.018);
    return {sales, gross, operating, net, ebitda};
  };
  const indicators = (rows, compact = false) => {
    const activeYears = unique(rows.map(row => row.year));
    const values = part => {
      const {sales, gross, operating, net, ebitda} = metrics(part);
      return compact ? [ratio(gross, sales), ratio(operating, sales), ratio(net, sales), String(ebitda / 1_000_000), ratio(ebitda, sales)]
        : [ratio(gross, sales), signed(operating), ratio(operating, sales), String(ebitda / 1_000_000), ratio(ebitda, sales), ratio(net, sales), ratio(sales, sales) && "0.089"];
    };
    return {years: activeYears, labels: ["Margen Bruto", "Margen Operacional", "Margen Neto", "EBITDA", "Margen EBITDA"],
      rows: unique(rows.map(row => row.month)).map(month => ({month, label: months[month - 1],
        values: activeYears.map(year => values(rows.filter(row => row.year === year && row.month === month)))})),
      totals: activeYears.map(year => values(rows.filter(row => row.year === year)))};
  };

  function directionReport(route, params) {
    const isBalance = route.startsWith("bl-");
    const paired = route === "er-ppto-direccion";
    const statement = route.startsWith("er-presupuesto");
    const byUnit = route === "er-presupuesto-un-direccion";
    const set = isBalance ? assets : byUnit ? catalog.directionUnitFilters : direction;
    const keys = fieldKeys(isBalance ? "bl" : "di").filter(key => optionsFor[key]);
    const selection = resolveSelection(params, keys, set.defaults);
    let rows = slice(params, selection, keys);
    const mode = selection.bl_columnas || selection.di_columnas;
    const cols = columnsFor(rows, mode);
    const scale = route === "bl-direccion-pesos" || statement ? 1 : 1_000_000;
    const cutToken = selection.di_cruce || selection.bl_cruce;
    if (cutToken) {
      const parts = cutToken.split(".");
      rows = rows.filter(row => [stableId("", row.group), stableId("", row.expense), stableId(stableId("", row.group).slice(0,18), row.label)]
        .includes(parts[1]) || parts[0] === "indicadores");
      const picked = parts.at(-1);
      if (picked && picked !== "fila") rows = rows.filter(row => row.period.endsWith(picked) || row.period === picked || String(Number(row.period.replace("-", ""))) === picked);
    }
    const calc = entries => entries.length ? [String(sum(entries) / scale)] : [null];
    const calcPair = entries => entries.length ? [String(sum(entries, "budget") / scale), String(sum(entries) / scale)] : [null, null];
    const partyChart = indicators(rows, statement);
    if (isBalance) {
      const balanceRows = rows.map(row => ({...row, group: row.e < 2 ? "Activo de demostración" : row.e < 4 ? "Pasivo de demostración" : "Patrimonio de demostración", value: row.e < 2 ? Math.abs(row.value) : -Math.abs(row.value)}));
      const balance = {rows: tree(balanceRows, ["group", "label"], cols, calc), totals: buckets(balanceRows, cols, calc)};
      partyChart.rows.forEach(row => { row.values = row.values.map(set => [set[1], "0.041", "0.123"]); });
      return result(params, selection, rows, {balance, columns: cols, indicators: partyChart});
    }
    if (statement) {
      const share = Math.max(1, metrics(rows).sales);
      const calcStatement = entries => entries.length ? [signed(sum(entries, "budget")), signed(sum(entries)),
        ratio(sum(entries), sum(entries, "budget")), ratio(sum(entries), share)] : [null, null, null, null];
      const model = {columns: cols, rows: tree(rows, ["group", "label"], cols, calcStatement), totals: buckets(rows, cols, calcStatement)};
      if (byUnit && mode === "unidad") {
        const chunk = values => cols.map((_, index) => values.slice(index * 4, index * 4 + 4));
        const decorate = nodes => nodes.map(item => ({...item, values: chunk(item.values), children: decorate(item.children)}));
        model.axis = "unit";
        model.measures = ["Presupuestado", "Ejecutado", "Cump", "Part"];
        model.rows = decorate(model.rows);
        model.totals = chunk(model.totals);
      }
      return result(params, selection, rows, {statement: model, indicators: partyChart});
    }
    const adjustments = rows.filter(row => row.e === 4 || row.e === 5);
    const adjustmentCalculator = entries => entries.length ? (paired ? [signed(sum(entries, "budget")), signed(sum(entries))] : [signed(sum(entries))])
      : (paired ? [null, null] : [null]);
    return result(params, selection, rows, {columns: cols, comparison: paired,
      er: {rows: tree(rows, ["group", "label"], cols, paired ? calcPair : calc), totals: buckets(rows, cols, paired ? calcPair : calc)},
      adjustments: {columns: cols, rows: tree(adjustments, ["expense", "label"], cols, adjustmentCalculator),
        totals: buckets(adjustments, cols, adjustmentCalculator)}, indicators: partyChart});
  }

  function accountingReport(route, params) {
    const keys = dimensions;
    const s = resolveSelection(params, keys);
    const rows = slice(params, s, keys);
    const days = route === "er-ly" && params.get("dias") === "true";
    const cols = route === "er-udn" ? columnsFor(rows, "unidad") : days ?
      unique(rows.map(row => row.date)).sort().map(date => ({
        id: date, label: periodName(date.slice(0, 7)).split(" de ")[0], year: Number(date.slice(0, 4)),
        month: Number(date.slice(5, 7)), quarter: Math.ceil(Number(date.slice(5, 7)) / 3),
        day: Number(date.slice(8)), kind: "day", matches: row => row.date === date,
      })) : monthColumns(rows);
    const range = {from: rows[0]?.date || s.desde, through: rows.at(-1)?.date || s.hasta, partial: false};
    const fiscal = metrics(rows);
    const utility = route === "er-utilidad";
    const detail = params.get("cuentas") === "true";
    const measure = route === "er-ly" ? ["Actual", "Año anterior", "Var. %"] : ["Movimiento", "MoM %"];
    let cumulative = 0;
    const points = monthColumns(rows).map(col => {
      const metricsMonth = metrics(rows.filter(col.matches));
      const {sales, gross, operating, net} = metricsMonth;
      cumulative += net;
      return {id: col.id, month: col.month, name: periodName(col.id), net: signed(net), accumulated: signed(cumulative),
        gross: signed(gross), operating: signed(operating), grossMargin: ratio(gross, sales),
        netMargin: ratio(net, sales), operatingMargin: ratio(operating, sales)};
    });
    if (utility) {
      const groups = params.get("desplegar") === "true" ? cols : [{label: "Total", matches: () => true}];
      return result(params, s, rows, {range, bounds, filters: [], rules: [], chart: points, comparisonNote: source.comparisonNote,
        matrix: {context: label, detail: groups.length > 1, groups, measures: ["Movimiento", "Participación"],
          rows: [...unique(rows.map(row => row.group)), "Total"].map(label => ({label, values: groups.map(col => {
            const value = sum(rows.filter(row => col.matches(row) && (label === "Total" || label === row.group)));
            return [formatted(value), pct.format(value / (fiscal.sales || 1))];
          })}))}});
    }
    const indicatorsBlock = indicators(rows, true);
    const chart = route === "er-general" ? {points, reference: null} : null;
    const names = detail ? ["Utilidad", "Grupo PyG", "Cuenta", "Descripción"] : ["Utilidad", "Grupo PyG", "Clase", "Subgrupo"];
    const matrixRows = movements.map((entry, index) => ({
      kind: "detail", index, labels: [index < 2 ? "Utilidad bruta" : "Utilidad neta", entry.group,
        detail ? entry.account : entry.expense, entry.label],
      values: cols.map(col => {
        const total = sum(rows.filter(row => row.e === index && col.matches(row)));
        const previous = new Date(Date.UTC(col.year, col.month - 2, 1));
        const prior = sum(ledger.filter(row => row.e === index
          && keys.every(key => includesOption(key, s[key], row))
          && (route === "er-ly" ? row.year === col.year - 1 && row.month === col.month && (!days || Number(row.date.slice(-2)) === col.day)
            : row.year === previous.getUTCFullYear() && row.month === previous.getUTCMonth() + 1)));
        const variation = prior ? pct.format(total / prior - 1) : null;
        return route === "er-ly" ? [formatted(total), formatted(prior), variation] : [formatted(total), variation];
      }),
    }));
    matrixRows.push({kind: "total", index: "total", labels: ["", "", "", "Total general"],
      values: cols.map(col => route === "er-ly" ? [formatted(sum(rows.filter(col.matches))), null, null] : [formatted(sum(rows.filter(col.matches))), null])});
    return result(params, s, rows, {matrixRange: range, comparisonNote: source.comparisonNote,
      filters: {visible: [], page: [], report: [], main_visual: []},
      page: {bounds, detail, detailAvailable: true, daysAvailable: route === "er-ly" && s.period?.length === 7,
        days: params.get("dias") === "true", chart, year: s.period?.slice(0, 4) || defaultYear,
        matrix: {context: label, dimensions: names, columns: cols, measures: measure, rows: matrixRows,
          flatHeader: false, quarterHeader: true, dayHeader: days},
        indicatorLabels: indicatorsBlock.labels, indicatorYears: indicatorsBlock.years,
        indicators: indicatorsBlock.rows.map(row => ({...row, outside: indicatorsBlock.years.map(() => false),
          values: row.values.flatMap(group => group.map((value, i) => value === null ? null : i === 3 ? formatted(Number(value) * 1_000_000) : pct.format(Number(value))))})),
      },
    });
  }


  function budgetReport(route, params) {
    const payrollView = route.startsWith("presupuesto-nomina");
    const byUnit = route === "ppto-un";
    const prefix = payrollView ? "nm" : "pc";
    const keys = fieldKeys(prefix);
    const selection = resolveSelection(params, keys, payrollView ? payroll.defaults : centerBudget.defaults);
    let rows = slice(params, selection, keys).filter(row => payrollView ? row.e === 2 : row.e > 1);
    const token = selection[prefix + "_cruce"];
    const unitColumns = unit => years.flatMap(year => (unit ? units : [null]).map((business, i) => ({
      id: business ? year + "." + (i + 1) : year, year, label: business, business,
      matches: row => row.year === year && (!business || row.unit === business),
    }))).filter(block => rows.some(block.matches));
    const buildValues = (entries, columns) => {
      const yearly = columns.map(column => {
        const part = entries.filter(column.matches);
        const values = months.map((_, index) => part.filter(row => row.month === index + 1));
        return {year: column.year, months: values.map(subset => subset.length ? signed(Math.abs(sum(subset, "budget"))) : null),
          quantities: values.map(subset => subset.length ? String(subset.length * 2) : null),
          total: part.length ? signed(Math.abs(sum(part, "budget"))) : null, quantity: String(part.length * 2)};
      });
      if (!byUnit || !columns.some(column => column.business)) return {years: yearly, total: signed(Math.abs(sum(entries, "budget")))};
      return {blocks: Object.fromEntries(columns.map((column, i) => [column.id, [...yearly[i].months, yearly[i].total]]))};
    };
    const buildTable = (levels, columns, part = rows, namespace = "") => {
      function compose(entries, index, parentId) {
        if (index === levels.length) return [];
        const key = levels[index];
        return unique(entries.map(row => row[key])).map(value => {
          const chosen = entries.filter(row => row[key] === value);
          const id = stableId(parentId + "|", value);
          return {id, label: value, code: key === "account" ? value : undefined, children: compose(chosen, index + 1, id.slice(0, 16)),
            values: buildValues(chosen, columns)};
        });
      }
      return {years: unique(columns.map(column => column.year)), columns, totals: buildValues(part, columns), rows: compose(part, 0, namespace)};
    };
    rows = rows.map(row => ({...row, budgetType: row.e === 2 ? "01. Personal" : "02. Operación", budgetClass: row.account.slice(0, 2)}));
    const columns = unitColumns(false);
    const detailColumns = unitColumns(byUnit);
    const hierarchy = ["budgetType", route === "ppto-cc-direccion" || route === "ppto-cc" ? "center" : "expense", "label"];
    const classHierarchy = ["budgetClass", "label", "account"];
    const picked = token && ["budgetType", "expense", "center", "label", "budgetClass", "account"].find(field =>
      rows.some(row => token.startsWith(stableId("|", row[field]))));
    const crossed = picked ? rows.filter(row => token.startsWith(stableId("|", row[picked]))) : rows;
    const table1 = buildTable(payrollView ? ["unit", "label"] : hierarchy, payrollView ? columns : detailColumns);
    const table2 = buildTable(classHierarchy, columns, crossed);
    if (payrollView) {
      const decorate = values => ({...values, years: values.years.map(year => ({
        ...year, months: year.months.flatMap((money, index) => [year.quantities[index], money]),
      }))});
      const tree = rows => rows.map(row => ({...row, values: decorate(row.values), children: tree(row.children)}));
      table1.rows = tree(table1.rows);
      table1.totals = decorate(table1.totals);
    }
    const data = payrollView ? {mensual: table1, cuenta: table2} : {tipo: table1, clase: table2};
    return result(params, selection, rows, {tables: data, years: table2.years});
  }

  function variationBudgetReport(route, params) {
    const keys = fieldKeys("eg");
    const selection = resolveSelection(params, keys, expense.defaults);
    const entire = slice(params, selection, keys).filter(row => row.e > 1).map(row => ({...row, type: row.e === 2 ? "01. Administración" : "02. Operación",
      clase: row.account.slice(0, 2)}));
    const withLastYear = route === "variaciones-auxiliar2-direccion";
    const model = (group, layout, rows) => {
      const byType = group === "tipo";
      const columns = columnsFor(rows, layout);
      const periods = [...columns, totalColumn];
      const entriesFor = entries => periods.map(column => {
        const part = entries.filter(column.matches);
        const budget = Math.abs(sum(part, "budget"));
        const actual = Math.abs(sum(part));
        const base = [signed(budget), signed(actual), signed(budget - actual)];
        return withLastYear && byType ? [signed(actual * 0.84), ...base] : base;
      });
      const tag = byType ? "type" : "clase";
      const level = byType ? (route.includes("cc") ? "center" : route.includes("-un-") ? "unit" : "expense") : "label";
      const parent = params.get("padre");
      const grouped = parent ? rows.filter(row => stableId(group, row[tag]) === parent) : rows;
      const values = unique(grouped.map(row => row[parent ? level : tag])).map(value => {
        const key = parent ? level : tag;
        const id = stableId(group, value);
        return {id, label: value, values: entriesFor(grouped.filter(row => row[key] === value)), expandable: !parent,
          cross: !parent ? id : null};
      });
      return {columns: periods, rows: values, totals: entriesFor(rows)};
    };
    const matchesType = row => !selection.eg_cruce_tipo || selection.eg_cruce_tipo === stableId("tipo", row.type);
    const matchesClass = row => !selection.eg_cruce_clase || selection.eg_cruce_clase === stableId("clase", row.clase);
    const tipo = model("tipo", selection.eg_columnas_tipo, entire.filter(matchesClass));
    const clase = model("clase", selection.eg_columnas_clase, entire.filter(matchesType));
    const months = monthColumns(entire).map(column => ({id: column.id, label: periodName(column.id)}));
    if (params.has("padre")) return result(params, selection, entire, {rows: (params.get("matriz") === "clase" ? clase : tipo).rows});
    return result(params, selection, entire, {tables: {tipo, clase}, months});
  }

  function transactionReport(route, params) {
    const sales = route === "detalle-ventas";
    const s = resolveSelection(params, fields[sales ? "RPT06-P13" : "RPT06-P14"]);
    const rows = slice(params, s, fields[sales ? "RPT06-P13" : "RPT06-P14"]).filter(record => !sales || record.e === 0);
    const page = Math.max(1, Number(params.get("pagina") || 1));
    const pageSize = 25;
    const visible = rows.slice((page - 1) * pageSize, page * pageSize);
    const salesTotal = sum(rows);
    const columns = sales ? ["Tipo Doc", "Consecutivo", "Fecha", "Cliente", "Unidad", "C.O.", "Artículo", "Cantidad", "UM",
      "Precio", "Descuento", "Neto", "Costo unitario", "Costo", "Margen", "Vendedor"] :
      ["ASIENTO", "Fecha", "C. OPERACIÓN", "CUENTA", "DÉBITO", "CRÉDITO", "MOVIMIENTO", "TERCERO"];
    const matrix = visible.map((entry, index) => sales ? ["Factura Demo", 1000 + index, entry.date, entry.party, entry.unit, String(entry.u + 1),
      "Producto de demostración " + (entry.u + 1), "40.00", "UN", signed(entry.value / 40), "0", signed(entry.value),
      signed(entry.value / 65), signed(entry.value * 0.62), "38.00", sellers[entry.u % 2]] :
      ["AS-DEMO-" + String(entry.u + 1).padStart(3, "0"), entry.date, entry.branch, entry.account + " · " + entry.label,
        signed(Math.max(entry.value, 0)), signed(Math.max(-entry.value, 0)), signed(entry.value), entry.party]);
    const totals = sales ? [signed(rows.length * 40), null, "0", signed(salesTotal), null, signed(salesTotal * 0.62), "38"] :
      [signed(sum(rows.filter(row => row.value > 0))), signed(-sum(rows.filter(row => row.value < 0))), signed(salesTotal)];
    return result(params, s, rows, {page, pageSize, totalRows: rows.length, columns, rows: matrix, totals,
      dates: [rows[0]?.date || null, rows.at(-1)?.date || null]});
  }

  function ratioReport(route, params) {
    const thirds = parties.map((label, i) => ({id: String(i + 1), label, seller: String(i % 2 + 1)}));
    const vendors = sellers.map((label, i) => ({id: String(i + 1), label}));
    const defaultMonth = "2026-10";
    const range = params.get("periodo") || defaultMonth;
    if (route.endsWith("-opciones")) return {
      periods: route === "cartera-vendedor-opciones" ? monthPeriods : [...periods.filter(p => p.id !== "historico")],
      annual: "2026", default: defaultMonth, defaultPeriod: defaultMonth, defaultUnits: [], units: units.map((label, i) => ({id: String(i + 1), label})), thirds,
      sellers: vendors, through: bounds[1],
    };
    const rowSet = ledger.filter(row => row.e === 0 && periodMonths(range).includes(row.period)
      && row.date >= (params.get("desde") || bounds[0]) && row.date <= (params.get("hasta") || bounds[1])
      && (!params.has("tercero") || params.get("tercero") === String(row.u + 1))
      && (!params.has("vendedor") || params.get("vendedor") === String(row.u % 2 + 1))
      && (!params.has("unidad") || params.getAll("unidad").includes("todas") || params.getAll("unidad").includes(String(row.u + 1))));
    const days = periodMonths(range).length * 30;
    const calc = rows => {
      const sales = sum(rows);
      const opening = Math.round(sales * 0.31);
      const closing = Math.round(sales * 0.36);
      const average = (opening + closing) / 2;
      const turnover = sales && average ? sales / average : null;
      return {days, sales, opening, closing, average, turnover, indicator: turnover ? days / turnover : null};
    };
    const selected = unique(rowSet.map(row => row.period));
    const valuesFor = entries => selected.map(period => calc(entries.filter(row => row.period === period)));
    if (route === "cartera-vendedor") return {source: {...source}, periods: selected, metrics: calc(rowSet), matrix: {
      rows: vendors.map(vendor => {
        const subset = rowSet.filter(row => String(row.u % 2 + 1) === vendor.id);
        return {seller: vendor.label, values: valuesFor(subset).map(value => Math.round(value.indicator ?? 0)),
          thirds: thirds.filter(third => third.seller === vendor.id).map(third => ({third: third.label,
            values: valuesFor(subset.filter(row => row.party === third.label)).map(value => Math.round(value.indicator ?? 0))}))};
      }).filter(row => row.values.some(Boolean)), total: valuesFor(rowSet).map(value => Math.round(value.indicator ?? 0)),
    }};
    if (route.endsWith("-asientos")) return {rows: rowSet.map(row => ({label: "AS-DEMO-" + row.id, values: valuesFor([row])}))};
    const cartera = route === "cartera";
    const model = (id, title, measures) => ({id, title, rowLabel: "Tercero", columns: selected.map(id => ({
      id, year: id.slice(0, 4), label: periodName(id)})), measures,
      rows: thirds.map(third => ({...third, values: valuesFor(rowSet.filter(row => row.party === third.label)), expandable: cartera}))
        .filter(row => row.values.some(value => value.sales)),
      total: valuesFor(rowSet),
    });
    return {view: cartera ? "RPT08-P01" : "RPT08-P03", source: {...source}, metrics: calc(rowSet),
      matrices: [model("saldos", cartera ? "Asientos de cartera" : "Ventas y cuentas por cobrar", [
        {key: "sales", label: "Ventas", format: "cop"}, {key: "opening", label: "Saldo inicial", format: "cop"},
        {key: "closing", label: "Saldo final", format: "cop"}]),
      model("indicadores", "Indicadores de cartera", [{key: "turnover", label: "Rotación", format: "decimal"},
        {key: "indicator", label: "Días de cartera", format: "decimal"}])]};
  }


  function datedPeriod(id, selection, rows) {
    const dates = rows.map(row => row.date).sort();
    return {...periodDef(id), from: dates[0] || selection.desde, through: dates.at(-1) || selection.hasta};
  }

  const balanceMeasures = ["SI", "DB", "CR", "SF", "MV"];
  const accountValues = part => {
    const net = sum(part);
    const opening = Math.round(net * 0.32);
    return [opening, sum(part.filter(row => row.value > 0)), -sum(part.filter(row => row.value < 0)), opening + net, net].map(formatted);
  };
  function balanceReport(route, params) {
    const keys = fields["RPT06-P07"];
    const s = resolveSelection(params, keys);
    const rows = slice(params, s, keys);
    const id = s.period || defaultPeriod;
    const coverage = datedPeriod(id, s, rows);
    const presentYears = unique(rows.map(row => row.year));
    const accounts = presentYears.map(year => {
      const part = rows.filter(row => row.year === year);
      return {year, range: datedPeriod(String(year), s, part),
        rows: tree(part, ["group", "account", "label"], [totalColumn], accountValues).map(node => ({...node, kind: "subtotal"}))};
    });
    if (route === "balance-terceros") {
      const page = Number(params.get("pagina") || 1);
      const q = (params.get("buscar") || "").toLocaleLowerCase("es-CO");
      const perParty = unique(rows.map(row => row.party)).filter(name => name.toLowerCase().includes(q));
      const table = perParty.flatMap(third => {
        const part = rows.filter(row => row.party === third);
        const view = amounts => presentYears.flatMap(year => accountValues(amounts.filter(row => row.year === year)));
        return [{third, account: "Subtotal", kind: "subtotal", values: view(part)}, ...unique(part.map(row => row.account)).map(account => ({
          third, account, kind: "detail", values: view(part.filter(row => row.account === account)),
        }))];
      });
      const pageSize = 20;
      return {period: coverage, source: {...source}, years: presentYears, measures: balanceMeasures, page,
        pages: Math.max(1, Math.ceil(table.length / pageSize)), total: table.length, count: table.length, readAtUtc: source.readAtUtc, through: coverage.through,
        rows: table.slice((page - 1) * pageSize, page * pageSize), pageSize,
        totals: presentYears.flatMap(year => accountValues(rows.filter(row => row.year === year)))};
    }
    return result(params, s, rows, {period: coverage, measures: balanceMeasures, months: monthColumns(rows).map(col => ({
      ...col, label: periodName(col.id), values: accountValues(rows.filter(col.matches)),
    })), accounts, third: {period: coverage}, liveFilters: [], reportFilters: []});
  }

  function bankDebt(params) {
    const keys = fields["RPT06-P08"];
    const s = resolveSelection(params, keys);
    s.currency = params.get("moneda") || "";
    s.thirds = params.getAll("tercero");
    const rows = slice(params, s, keys).filter(row => row.e === 4).map(row => ({
      ...row, bank: banks[row.u % 2], currency: row.u % 2 ? "USD" : "COP", loan: "OB-DEMO-" + (row.u + 1), value: Math.abs(row.value),
    })).filter(row => (!s.currency || row.currency === s.currency) && (!s.thirds.length || s.thirds.includes(row.bank)));
    const years = unique(rows.map(row => row.year));
    const cols = years.map(year => ({matches: row => row.year === year}));
    const closing = sum(rows);
    return result(params, s, rows, {period: datedPeriod(s.period || defaultPeriod, s, rows), fixedFilters: [], rules: [],
      charts: {currency: unique(rows.map(row => row.currency)).map(name => ({name, balance: signed(sum(rows.filter(row => row.currency === name)))})),
        third: unique(rows.map(row => row.bank)).map(name => {
          const balance = sum(rows.filter(row => row.bank === name));
          return {name, balance: signed(balance), share: ratio(balance, closing)};
        }), closing: signed(closing)},
      matrix: {years, measures: balanceMeasures, levels: ["Moneda", "Tercero", "Asiento demo"], nativeRows: rows.length,
        rows: tree(rows, ["currency", "bank", "loan"], cols, accountValues), total: rows.length ? buckets(rows, cols, accountValues) : null}});
  }

  function positionReport(params) {
    const keys = fieldKeys("situacion");
    const s = resolveSelection(params, keys, catalog.positionFilters.defaults);
    const rows = slice(params, s, keys).map((row, index) => ({...row,
      section: supplied.situacion_grupo[row.e % 3],
      category: row.e % 3 === 0 ? "Disponible" : row.e % 3 === 1 ? "Saldo de proveedores" : "Capital de demostración",
      value: row.e % 3 === 0 ? Math.abs(row.value) : -Math.abs(row.value)}));
    const level = s.nivel === "mes" ? "mes" : "anio";
    const cols = columnsFor(rows, level);
    const calc = part => [part.length ? formatted(sum(part)) : null, pct.format(0.082)];
    const pathNodes = (nodes, parents = []) => nodes.map(node => {
      const path = [...parents, node.id.slice(-16) === "0".repeat(16) ? node.id.slice(0, 28) : node.id.slice(-16)];
      return {...node, path, hasDetails: false, children: pathNodes(node.children, path)};
    });
    return result(params, s, rows, {columns: cols,
      rows: pathNodes(tree(rows, ["section", "category", "label", "party"], cols, calc)), totals: buckets(rows, cols, calc)});
  }

  function payableReport(route, params) {
    const bank = route.endsWith("-bancos");
    const keys = fieldKeys(bank ? "cxpb" : "cxp");
    const s = resolveSelection(params, keys, bank ? catalog.cxpBankFilters.defaults : dateFilter.defaults);
    s.currency = params.get("cxp_moneda") || "COP";
    const rows = ledger.filter(row => (bank ? row.e === 4 : row.e === 3)
      && row.date >= (s.cxpb_fecha_desde || s.desde) && row.date <= (s.cxpb_fecha_hasta || s.hasta))
      .map(row => ({...row, accountParty: bank ? banks[row.u % 2] : suppliers[row.u],
        currency: row.u === 1 ? "USD" : "COP", value: Math.abs(row.value)}))
      .filter(row => (bank || row.currency === s.currency)
        && (!s.cxpb_proveedor?.length || s.cxpb_proveedor.includes(banks.indexOf(row.accountParty) + 1))
        && (!s.cxp_proveedor?.length || s.cxp_proveedor.includes(suppliers.indexOf(row.accountParty) + 1))
        && (!s.cxpb_moneda?.length || s.cxpb_moneda.includes(row.currency === "COP" ? 1 : 2)));
    const parentId = params.get("fila") || params.get("padre");
    const cut = rows.filter(row => !parentId || stableId("cxp", row.accountParty) === parentId);
    const parties = unique(cut.map(row => row.accountParty));
    const money = value => ({display: formatted(value), decimal: signed(value)});
    const advertised = {...source, currency: s.currency, evaluationDate: bounds[1],
      readAtBogota: "30/11/2026", cxpAtBogota: "30/11/2026", bankAtBogota: "30/11/2026",
      comparison: {powerBiCut: "corte de ejemplo", note: source.comparisonNote}};
    if (bank) {
      return result(params, s, cut, {source: advertised,
        loans: {rows: parties.map((party, i) => {
          const value = sum(cut.filter(row => row.accountParty === party));
          return {labels: [party, "Obligación demo", "210500", "OB-DEMO-" + (i + 1), "2026-04-15", "2026-12-20", 12, 7, 5],
            values: [value, value / 4000, value * 0.44, value * 0.44 / 4000].map(money)};
        })},
        bank: {rows: parties.map((party, i) => {
          const balance = sum(cut.filter(row => row.accountParty === party));
          return {id: stableId("cxp", party) + (parentId ? "-entry" : ""), labels: parentId ? [party, "Obligación demo", "Asiento ejemplo", "AS-DEMO-" + (i + 1), 2026, 4, "octubre", "2026-10-10", "Ejemplo"]
            : [party, "Obligación demo", "Financiación de demostración"],
            expandable: !parentId, values: [balance * .18, balance * .13, balance * .06, balance * .82, balance].map(money)};
        })},
      });
    }
    const labels = ["Al día", "1 a 30", "31 a 60", "61 a 90", "Más de 90"];
    const grouped = part => [0.42, 0.3, 0.18, 0.07, 0.03].map(rate => money(sum(part) * rate));
    return result(params, s, cut, {source: advertised, columns: labels,
      rows: parties.map(party => {
        const subset = cut.filter(row => row.accountParty === party);
        return {id: stableId("cxp", party) + (parentId ? "-doc" : ""), depth: parentId ? 1 : 0,
          label: parentId ? "Factura DEMO" : party, expandable: !parentId, values: grouped(subset), total: money(sum(subset))};
      }), totals: grouped(cut), total: cut.length ? money(sum(cut)) : null});
  }

  function monthlyVariation(rows, cols, metric) {
    return cols.map((column, index) => {
      const amount = sum(rows.filter(column.matches));
      const previous = index ? sum(rows.filter(cols[index - 1].matches)) : null;
      return metric(amount, previous);
    });
  }
  function costReport(route, params) {
    const keys = fieldKeys("costo");
    const s = resolveSelection(params, keys);
    s.expenses = params.getAll("gasto");
    let rows = slice(params, s, keys).filter(row => row.e > 1
      && (!s.expenses.length || s.expenses.includes(row.expense))
      && (!s.concepto || s.concepto === row.expense));
    const id = params.get("period") || defaultPeriod;
    const cols = monthColumns(rows);
    const covered = datedPeriod(id, s, rows);
    const values = part => buckets(part, cols, entries => [entries.length ? signed(sum(entries)) : null]);
    const groups = unique(rows.map(row => row.expense));
    const roots = groups.map(expense => ({
      id: stableId("costo", expense), label: expense, hasChildren: true,
      values: values(rows.filter(row => row.expense === expense)),
    }));
    const matrix = {period: id, columns: cols, measures: ["Movimiento"], levels: ["Gastos Pacific", "Descripción de cuenta"],
      rows: roots, grandTotal: values(rows), crossByConcept: !route.includes("grupo-tercero")};
    const costs = rows.map(row => ({...row, amount: Math.abs(row.value)}));
    if (route.endsWith("/detalle")) {
      const parent = params.get("fila") || params.get("padre");
      const chosen = rows.filter(row => stableId("costo", row.expense) === parent);
      return {parent, period: id, page: Number(params.get("pagina") || 1), hasNext: false,
        rows: unique(chosen.map(row => row.label)).map(label => ({label, hasChildren: false, values: values(chosen.filter(row => row.label === label))}))};
    }
    if (route.endsWith("/matriz")) return matrix;
    if (route.endsWith("/concepto")) return {period: id, concept: s.concepto, page: Number(params.get("pagina") || 1), hasNext: false,
      fields: ["Concepto", "Cuenta", "Movimiento"], rows: rows.map(row => [row.expense, row.account, formatted(row.value)]),
      total: rows.length, pageSize: 100};
    const narrow = unique(rows.map(row => row.label));
    const line = {months: cols.map(col => col.id), series: narrow.map(name => ({
      name, values: monthlyVariation(rows.filter(row => row.label === name), cols,
        (amount, prev) => prev ? ratio(amount - prev, prev) : null),
    }))};
    const bar = groups.map(name => ({name, label: name, value: signed(sum(costs.filter(row => row.expense === name), "amount"))}));
    const conceptAccounts = Object.fromEntries(groups.map(name => [name, unique(rows.filter(row => row.expense === name).map(row => row.label))]));
    return result(params, s, rows, {period: covered, matrix, charts: {line, bar, conceptAccounts}, fixedFilters: [], rules: []});
  }

  function executionExpenses(params) {
    const keys = fieldKeys("gx");
    const s = resolveSelection(params, keys, catalog.expenseExecutionFilters.defaults);
    const rows = slice(params, s, keys).filter(row => row.e > 1 && (!s.gx_cruce || Number(s.gx_cruce) === row.e + 1));
    const cols = monthColumns(rows);
    const path = params.getAll("rama").concat(params.getAll("barra"));
    const grouped = path.length ? rows.filter(row => path[0] === String(row.e + 1)) : rows;
    const bars = unique(grouped.map(row => row.expense)).map(label => {
      const entries = grouped.filter(row => row.expense === label);
      return {id: entries[0].e + 1, label, amount: signed(sum(entries)), expandable: !path.length};
    });
    const values = entries => [...monthlyVariation(entries, cols, (value, prior) => [signed(value), prior ? ratio(value - prior, prior) : null]), [signed(sum(entries)), null]];
    const matrix = {columns: [...cols.map(col => periodName(col.id)), "Total"], rows: bars.map(item => ({
      ...item, path: [item.id], values: values(grouped.filter(row => row.e + 1 === item.id)),
    })), totals: values(grouped), page: 1, hasNext: false};
    const series = bars.map(item => ({id: item.id, label: item.label, ratios: values(grouped.filter(row => row.e + 1 === item.id)).slice(0, -1).map(pair => pair[1])}));
    return result(params, s, rows, {matrix, bars, charts: {bars, series}});
  }

  function exchange(params) {
    const keys = ["fx_anio", "fx_mes"];
    const s = resolveSelection(params, keys, catalog.exchangeFilters.defaults);
    const rows = slice(params, s, keys).filter(row => row.e === 4).map(row => ({
      ...row, fx: Math.round(row.value * (row.month % 2 ? 0.26 : -0.34)), label: "Diferencia en cambio de demostración",
    }));
    const yearIds = unique(rows.map(row => row.year));
    const columns = columnsFor(rows, s.fx_columnas || "mes").map(col => ({...col, key: col.id, label: periodName(col.id)}));
    const third = unique(rows.map(row => row.unit));
    const byGroup = {columns, rows: third.map(unit => ({
      id: stableId("fx", unit), label: unit, expandable: !params.has("padre"),
      values: buckets(rows.filter(row => row.unit === unit), columns, part => [signed(sum(part, "fx"))]),
    })), totals: buckets(rows, columns, part => [signed(sum(part, "fx"))])};
    const columnsByMonth = months.map((label, i) => ({label, key: String(i + 1)}));
    const movement = (part, month) => sum(part.filter(row => row.month === month), "fx");
    const periodMatrix = {columns: columnsByMonth,
      rows: yearIds.map(year => {
        const part = rows.filter(row => row.year === year);
        return {id: String(year), label: String(year), expandable: false,
          values: columnsByMonth.map((_, i) => signed(movement(part, i + 1))), total: signed(sum(part, "fx"))};
      }),
      totals: columnsByMonth.map((_, i) => signed(movement(rows, i + 1))), total: signed(sum(rows, "fx"))};
    const chart = (month, accumulated) => Object.fromEntries(yearIds.map(year => [year, signed(sum(rows.filter(row =>
      row.year === year && (accumulated ? row.month <= month : row.month === month)), "fx"))]));
    return result(params, s, rows, {tables: {clasificacion: byGroup, periodo: periodMatrix}, rows: byGroup.rows,
      charts: {years: yearIds.map(String), monthly: months.map((label, i) => ({label, ...chart(i + 1, false)})),
        accumulated: months.map((label, i) => ({label, ...chart(i + 1, true)}))}});
  }

  function commercial(params) {
    const keys = fieldKeys("comer");
    const s = resolveSelection(params, keys);
    const rows = slice(params, s, keys).filter(row => row.e === 0);
    const date = datedPeriod(s.period || defaultPeriod, s, rows);
    const by = (visual, factor) => {
      const parent = params.get("fila");
      const group = parent ? "party" : "unit";
      const matched = rows.filter(row => !parent || stableId(visual, row.unit) === parent);
      return {visual, period: date.id, labels: ["UdeN", "Cliente"], measureLabels: ["Movimiento (COP)", "Costo (COP)"],
        rows: unique(matched.map(row => row[group])).map(label => {
          const subtotal = sum(matched.filter(row => row[group] === label));
          return {id: stableId(visual, label), label, hasChildren: !parent,
            values: [signed(subtotal * factor), signed(subtotal * 0.62)]};
        }),
        total: [signed(sum(rows) * factor), signed(sum(rows) * 0.62)]};
    };
    const tables = {sales: by("sales", 1), entries: by("entries", 0.97)};
    if (params.has("visual")) {
      const chosen = tables[s.visual] || tables.sales;
      return {...chosen, parent: s.fila, page: Number(s.pagina || 1), hasNext: false};
    }
    return result(params, s, rows, {tables, dates: [date.from, date.through],
      source: {...source, entriesDateBounds: bounds, objects: {sales: "Ventas ficticias", entries: "Asientos ficticios"}}});
  }

  for (const key of ["situacion_mes", "fx_mes"]) optionsFor[key] = withIds(months);
  optionsFor.situacion_dia = withIds(Array.from({length: 31}, (_, i) => String(i + 1)));
  optionsFor.situacion_gasto = withIds(movements.map(row => row.expense));
  optionsFor.situacion_auxiliar = withIds(movements.map(row => row.account));
  optionsFor.situacion_razon = withIds([...parties, ...suppliers]);
  optionsFor.situacion_unidad = withIds(units);
  optionsFor.situacion_operacion = withIds(branches);
  optionsFor.situacion_costo = withIds(centers);
  optionsFor.gx_fecha = periodIds;
  optionsFor.gx_unidad = withIds(units);
  optionsFor.gx_gasto = withIds(movements.map(row => row.expense));
  optionsFor.gx_concepto = withIds(movements.map(row => row.label));
  optionsFor.gx_tercero = withIds(suppliers);
  optionsFor.gx_operacion = withIds(branches);
  optionsFor.cxp_proveedor = withIds(suppliers);
  optionsFor.cxpb_proveedor = withIds(banks);
  optionsFor.cxpb_auxiliar = withIds(["210500", "210510"]);
  optionsFor.cxpb_clase = withIds(["Obligación demo"]);
  optionsFor.cxpb_contable = periodIds;
  optionsFor.cxpb_vencido = withIds(["Al día", "Vencido"]);
  for (const key of ["cxp_auxiliar", "cxp_clase", "cxp_vencido"]) optionsFor[key] = optionsFor[key.replace("cxp", "cxpb")];
  catalog.expenseExecutionFilters.defaults.gx_fecha = catalog.expenseExecutionFilters.defaults.gx_periodo;
  catalog.cxpBankFilters.bounds = {fecha: bounds, vcto: bounds};
  Object.assign(catalog.cxpBankFilters.defaults, {cxpb_fecha_desde: bounds[0], cxpb_fecha_hasta: bounds[1],
    cxpb_vcto_desde: bounds[0], cxpb_vcto_hasta: bounds[1]});
  Object.assign(catalog.cxpFilters.defaults, {moneda: "COP"});
  catalog.dwhViews = Object.keys(routeIds);

  function filterOptions(params) {
    const field = params.get("filtro");
    const q = (params.get("buscar") || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const values = (optionsFor[field] || []).filter(item => item.label.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(q));
    const page = Math.max(1, Number(params.get("pagina") || 1));
    const size = 20;
    return {period: params.get("period") || defaultPeriod, filter: field, options: values.slice((page - 1) * size, page * size),
      page, pages: Math.max(1, Math.ceil(values.length / size)), total: values.length};
  }

  window.pacificDemo.register("finanzas", (path, params) => {
    const prefix = "/api/finance/v1/";
    if (!path.startsWith(prefix)) return;
    const route = path.slice(prefix.length);
    if (route === "catalog") return catalog;
    if (route.startsWith("cartera") || route.startsWith("ventas-cxc")) return ratioReport(route, params);
    if (route.endsWith("opciones")) return filterOptions(params);
    if (route.startsWith("bl-direccion") || route.startsWith("er-presupuesto") || ["er-direccion", "er-ppto-direccion"].includes(route)) {
      return directionReport(route, params);
    }
    if (route.startsWith("er-")) return accountingReport(route, params);
    if (route.startsWith("ppto-") || route.startsWith("presupuesto-nomina")) return budgetReport(route, params);
    if (route.startsWith("variaciones-")) return variationBudgetReport(route, params);
    if (route.startsWith("balance")) return balanceReport(route, params);
    if (route === "deudas-bancarias") return bankDebt(params);
    if (route === "estado-situacion") return positionReport(params);
    if (route.startsWith("cuentas-por-pagar")) return payableReport(route, params);
    if (route.startsWith("variacion-")) return costReport(route, params);
    if (route.startsWith("detalle-")) return transactionReport(route, params);
    if (route === "ejecucion-gastos") return executionExpenses(params);
    if (route === "diferencia-cambio") return exchange(params);
    if (route.startsWith("comer-fin")) return commercial(params);
  });
})();

