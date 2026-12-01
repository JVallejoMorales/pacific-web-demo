(() => {
  const script = document.currentScript;
  const section = script.dataset.financeShell;
  const current = new URL(location.href);
  const view = current.searchParams.get("vista") || "RPT07-P01";
  const reasons = {"RPT08-P01": "cartera", "RPT08-P02": "cartera-vendedor", "RPT08-P03": "ventas-cxc"};
  const wanted = reasons[view] || (view.startsWith("RPT07-") ? "direccion" : "financiero");
  if (section === wanted) return;
  const base = new URL("../", script.src);
  const target = wanted === "direccion" ? base : new URL(wanted + "/", base);
  target.search = current.search;
  target.hash = current.hash;
  location.replace(target);
})();
