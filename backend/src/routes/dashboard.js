const { Router } = require('express');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const dashboardFinanceiroController = require('../controllers/dashboardFinanceiroController');

const router = Router();
const onlyManagers = [authenticate, authorize(['admin', 'funcionario'])];

router.get('/financeiro', onlyManagers, dashboardFinanceiroController.dashboardFinanceiro);
router.get('/faturamento-mensal', onlyManagers, dashboardFinanceiroController.faturamentoMensal);
router.get('/produtos-mais-vendidos', onlyManagers, dashboardFinanceiroController.produtosMaisVendidos);
router.get('/categorias', onlyManagers, dashboardFinanceiroController.categorias);
router.get('/vendas-por-periodo', onlyManagers, dashboardFinanceiroController.vendasPorPeriodo);
router.get('/financeiro/exportar', onlyManagers, dashboardFinanceiroController.exportar);

module.exports = router;
