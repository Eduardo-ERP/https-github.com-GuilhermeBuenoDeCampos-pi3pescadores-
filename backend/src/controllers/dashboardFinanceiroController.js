const asyncHandler = require('../utils/asyncHandler');
const dashboardFinanceiroService = require('../services/dashboardFinanceiroService');

exports.dashboardFinanceiro = asyncHandler(async (req, res) => {
  const data = await dashboardFinanceiroService.obterDashboardFinanceiro(req.query);
  res.json({ data });
});

exports.faturamentoMensal = asyncHandler(async (req, res) => {
  const data = await dashboardFinanceiroService.obterFaturamentoMensal(req.query);
  res.json({ data });
});

exports.produtosMaisVendidos = asyncHandler(async (req, res) => {
  const data = await dashboardFinanceiroService.obterProdutosMaisVendidos(req.query);
  res.json({ data });
});

exports.categorias = asyncHandler(async (req, res) => {
  const data = await dashboardFinanceiroService.obterCategorias(req.query);
  res.json({ data });
});

exports.vendasPorPeriodo = asyncHandler(async (req, res) => {
  const data = await dashboardFinanceiroService.obterVendasPorPeriodo(req.query);
  res.json({ data });
});

exports.exportar = asyncHandler(async (req, res) => {
  const file = await dashboardFinanceiroService.exportarDashboard(req.query);

  res.setHeader('Content-Type', file.contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
  res.send(file.body);
});
