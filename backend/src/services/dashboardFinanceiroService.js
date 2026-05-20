const { QueryTypes } = require('sequelize');
const db = require('../database/models');
const AppError = require('../middlewares/appError');
const cache = require('../utils/cache');

const CACHE_PREFIX = 'dashboard-financeiro:';
const CACHE_TTL_SECONDS = Number(process.env.DASHBOARD_CACHE_TTL_SECONDS || 45);
const PAYMENT_LABELS = {
  pix: 'Pix',
  cartao_credito: 'Cartao de credito',
  cartao_debito: 'Cartao de debito',
  boleto: 'Boleto',
  dinheiro: 'Dinheiro',
};

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toCurrency(value) {
  return Number(toNumber(value).toFixed(2));
}

function startOfDay(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function addMonths(date, months) {
  const copy = new Date(date);
  copy.setMonth(copy.getMonth() + months);
  return copy;
}

function parseDate(value, fieldName) {
  if (!value) {
    return null;
  }

  const parsed = new Date(`${value}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(400, `${fieldName} must be a valid date in YYYY-MM-DD format`);
  }

  return parsed;
}

function buildPeriod(query = {}) {
  const now = new Date();
  const tipo = String(query.periodo || query.tipo || 'mes').toLowerCase();
  const ano = Number(query.ano || now.getFullYear());
  const mes = Number(query.mes || now.getMonth() + 1);

  let inicio;
  let fim;

  if (tipo === 'dia') {
    inicio = parseDate(query.data, 'data') || startOfDay(now);
    fim = addDays(inicio, 1);
  } else if (tipo === 'semana') {
    inicio = parseDate(query.inicio, 'inicio') || addDays(startOfDay(now), -6);
    fim = query.fim ? addDays(parseDate(query.fim, 'fim'), 1) : addDays(startOfDay(now), 1);
  } else if (tipo === 'ano') {
    if (!Number.isInteger(ano)) {
      throw new AppError(400, 'ano must be valid');
    }
    inicio = new Date(ano, 0, 1);
    fim = new Date(ano + 1, 0, 1);
  } else if (tipo === 'personalizado') {
    inicio = parseDate(query.inicio, 'inicio');
    fim = parseDate(query.fim, 'fim');

    if (!inicio || !fim) {
      throw new AppError(400, 'inicio and fim are required for custom period');
    }

    fim = addDays(fim, 1);
  } else {
    if (!Number.isInteger(ano) || !Number.isInteger(mes) || mes < 1 || mes > 12) {
      throw new AppError(400, 'ano and mes must be valid');
    }
    inicio = new Date(ano, mes - 1, 1);
    fim = new Date(ano, mes, 1);
  }

  if (inicio >= fim) {
    throw new AppError(400, 'inicio must be before fim');
  }

  const durationMs = fim.getTime() - inicio.getTime();
  const comparativoInicio = new Date(inicio.getTime() - durationMs);
  const comparativoFim = new Date(fim.getTime() - durationMs);

  return {
    tipo,
    inicio,
    fim,
    comparativoInicio,
    comparativoFim,
    ano: inicio.getFullYear(),
    mes: inicio.getMonth() + 1,
  };
}

function buildWhere(period, lojaId, alias = 'p') {
  const replacements = {
    inicio: period.inicio,
    fim: period.fim,
  };

  const clauses = [
    `${alias}.status = 'pago'`,
    `${alias}.pago_em >= :inicio`,
    `${alias}.pago_em < :fim`,
  ];

  if (lojaId) {
    replacements.idLoja = lojaId;
    clauses.push(`${alias}.id_loja = :idLoja`);
  }

  return {
    sql: clauses.join(' AND '),
    replacements,
  };
}

function buildCacheKey(name, query) {
  return `${CACHE_PREFIX}${name}:${JSON.stringify(query || {})}`;
}

async function cached(name, query, loader) {
  const key = buildCacheKey(name, query);
  const cachedValue = await cache.get(key);

  if (cachedValue) {
    return cachedValue;
  }

  const value = await loader();
  await cache.set(key, value, CACHE_TTL_SECONDS);
  return value;
}

function parseLojaId(query) {
  if (!query.id_loja && !query.loja_id) {
    return null;
  }

  const lojaId = Number(query.id_loja || query.loja_id);

  if (!Number.isInteger(lojaId) || lojaId <= 0) {
    throw new AppError(400, 'id_loja must be a valid integer');
  }

  return lojaId;
}

async function queryOne(sql, replacements) {
  const rows = await db.sequelize.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
  });

  return rows[0] || {};
}

async function queryAll(sql, replacements) {
  return db.sequelize.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
  });
}

async function getResumo(period, lojaId) {
  const currentWhere = buildWhere(period, lojaId);
  const previousWhere = buildWhere(
    { ...period, inicio: period.comparativoInicio, fim: period.comparativoFim },
    lojaId
  );
  const yearWhere = buildWhere(
    { ...period, inicio: new Date(period.ano, 0, 1), fim: new Date(period.ano + 1, 0, 1) },
    lojaId
  );

  const [current, previous, year, status, meta] = await Promise.all([
    queryOne(
      `SELECT
        COALESCE(SUM(p.total), 0) AS faturamento,
        COUNT(*)::int AS quantidade_vendas,
        COALESCE(AVG(p.total), 0) AS ticket_medio
      FROM pedidos p
      WHERE ${currentWhere.sql}`,
      currentWhere.replacements
    ),
    queryOne(
      `SELECT COALESCE(SUM(p.total), 0) AS faturamento
      FROM pedidos p
      WHERE ${previousWhere.sql}`,
      previousWhere.replacements
    ),
    queryOne(
      `SELECT COALESCE(SUM(p.total), 0) AS faturamento_anual
      FROM pedidos p
      WHERE ${yearWhere.sql}`,
      yearWhere.replacements
    ),
    queryOne(
      `SELECT
        COUNT(*) FILTER (WHERE status = 'pendente')::int AS pendentes,
        COUNT(*) FILTER (WHERE status = 'pago')::int AS pagos,
        COUNT(*) FILTER (WHERE status = 'cancelado')::int AS cancelados
      FROM pedidos
      WHERE criado_em >= :inicio AND criado_em < :fim ${lojaId ? 'AND id_loja = :idLoja' : ''}`,
      { inicio: period.inicio, fim: period.fim, idLoja: lojaId }
    ),
    queryOne(
      `SELECT COALESCE(SUM(valor_meta), 0) AS valor_meta
      FROM metas_financeiras
      WHERE ano = :ano AND mes = :mes ${lojaId ? 'AND id_loja = :idLoja' : ''}`,
      { ano: period.ano, mes: period.mes, idLoja: lojaId }
    ),
  ]);

  const faturamento = toCurrency(current.faturamento);
  const faturamentoAnterior = toCurrency(previous.faturamento);
  const crescimentoPercentual = faturamentoAnterior > 0
    ? ((faturamento - faturamentoAnterior) / faturamentoAnterior) * 100
    : (faturamento > 0 ? 100 : 0);
  const margemEstimada = 0.32;
  const valorMeta = toCurrency(meta.valor_meta);

  return {
    faturamento_total_mes: faturamento,
    faturamento_anual: toCurrency(year.faturamento_anual),
    ticket_medio: toCurrency(current.ticket_medio),
    quantidade_vendas: Number(current.quantidade_vendas || 0),
    faturamento_mes_anterior: faturamentoAnterior,
    crescimento_percentual: Number(crescimentoPercentual.toFixed(2)),
    lucro_estimado: toCurrency(faturamento * margemEstimada),
    margem_lucro_estimada_percentual: margemEstimada * 100,
    pedidos: {
      pendentes: Number(status.pendentes || 0),
      pagos: Number(status.pagos || 0),
      cancelados: Number(status.cancelados || 0),
    },
    meta_financeira: {
      valor: valorMeta,
      percentual_atingido: valorMeta > 0 ? Number(((faturamento / valorMeta) * 100).toFixed(2)) : 0,
      restante: toCurrency(Math.max(valorMeta - faturamento, 0)),
    },
  };
}

async function getFaturamentoDiario(period, lojaId) {
  const where = buildWhere(period, lojaId);
  return queryAll(
    `SELECT
      DATE(p.pago_em) AS data,
      COALESCE(SUM(p.total), 0) AS faturamento,
      COUNT(*)::int AS vendas
    FROM pedidos p
    WHERE ${where.sql}
    GROUP BY DATE(p.pago_em)
    ORDER BY DATE(p.pago_em) ASC`,
    where.replacements
  );
}

async function getComparacaoMensal(period, lojaId) {
  const inicio = new Date(period.ano, 0, 1);
  const fim = new Date(period.ano + 1, 0, 1);
  const where = buildWhere({ ...period, inicio, fim }, lojaId);

  return queryAll(
    `SELECT
      EXTRACT(MONTH FROM p.pago_em)::int AS mes,
      COALESCE(SUM(p.total), 0) AS faturamento,
      COUNT(*)::int AS vendas
    FROM pedidos p
    WHERE ${where.sql}
    GROUP BY EXTRACT(MONTH FROM p.pago_em)
    ORDER BY mes ASC`,
    where.replacements
  );
}

async function getProdutosMaisVendidos(period, lojaId, limit = 8) {
  const where = buildWhere(period, lojaId);
  return queryAll(
    `SELECT
      pr.id,
      pr.nome,
      COALESCE(c.nome, 'Sem categoria') AS categoria,
      SUM(pi.quantidade)::int AS quantidade,
      COALESCE(SUM(pi.total), 0) AS faturamento,
      COALESCE(SUM((pi.preco_unitario - pi.custo_unitario) * pi.quantidade), 0) AS lucro_estimado
    FROM pedido_itens pi
    INNER JOIN pedidos p ON p.id = pi.id_pedido
    INNER JOIN produto pr ON pr.id = pi.id_produto
    LEFT JOIN categoria c ON c.id = pr.id_categoria
    WHERE ${where.sql}
    GROUP BY pr.id, pr.nome, c.nome
    ORDER BY quantidade DESC, faturamento DESC
    LIMIT :limit`,
    { ...where.replacements, limit }
  );
}

async function getCategorias(period, lojaId) {
  const where = buildWhere(period, lojaId);
  return queryAll(
    `SELECT
      COALESCE(c.id, 0) AS id,
      COALESCE(c.nome, 'Sem categoria') AS nome,
      SUM(pi.quantidade)::int AS quantidade,
      COALESCE(SUM(pi.total), 0) AS faturamento,
      COALESCE(SUM((pi.preco_unitario - pi.custo_unitario) * pi.quantidade), 0) AS lucro_estimado
    FROM pedido_itens pi
    INNER JOIN pedidos p ON p.id = pi.id_pedido
    INNER JOIN produto pr ON pr.id = pi.id_produto
    LEFT JOIN categoria c ON c.id = pr.id_categoria
    WHERE ${where.sql}
    GROUP BY c.id, c.nome
    ORDER BY faturamento DESC`,
    where.replacements
  );
}

async function getPagamentos(period, lojaId) {
  const where = buildWhere(period, lojaId);
  const rows = await queryAll(
    `SELECT
      pg.metodo,
      COUNT(*)::int AS quantidade,
      COALESCE(SUM(pg.valor), 0) AS valor
    FROM pagamentos pg
    INNER JOIN pedidos p ON p.id = pg.id_pedido
    WHERE ${where.sql} AND pg.status = 'pago'
    GROUP BY pg.metodo
    ORDER BY valor DESC`,
    where.replacements
  );

  return rows.map((row) => ({
    ...row,
    label: PAYMENT_LABELS[row.metodo] || row.metodo,
  }));
}

async function getPedidosRecentes(period, lojaId) {
  const where = buildWhere(period, lojaId);
  return queryAll(
    `SELECT
      p.id,
      p.numero,
      p.status,
      p.total,
      p.criado_em,
      p.pago_em,
      COALESCE(u.nome, 'Cliente nao identificado') AS cliente
    FROM pedidos p
    LEFT JOIN usuarios u ON u.id = p.id_usuario
    WHERE ${where.sql}
    ORDER BY p.criado_em DESC
    LIMIT 10`,
    where.replacements
  );
}

async function getRankingClientes(period, lojaId) {
  const where = buildWhere(period, lojaId);
  return queryAll(
    `SELECT
      COALESCE(u.id::text, 'sem-cadastro') AS id,
      COALESCE(u.nome, 'Cliente nao identificado') AS nome,
      COUNT(p.id)::int AS pedidos,
      COALESCE(SUM(p.total), 0) AS faturamento
    FROM pedidos p
    LEFT JOIN usuarios u ON u.id = p.id_usuario
    WHERE ${where.sql}
    GROUP BY u.id, u.nome
    ORDER BY faturamento DESC
    LIMIT 8`,
    where.replacements
  );
}

function calcularPrevisao(faturamentoDiario, period) {
  const hoje = startOfDay(new Date());
  const total = faturamentoDiario.reduce((sum, item) => sum + toNumber(item.faturamento), 0);
  const diasComVenda = Math.max(faturamentoDiario.length, 1);
  const mediaDiaria = total / diasComVenda;
  const fimPeriodo = period.fim < hoje ? period.fim : period.fim;
  const diasRestantes = Math.max(Math.ceil((fimPeriodo - hoje) / 86400000), 0);

  return {
    metodo: 'media_movel_simples',
    faturamento_previsto: toCurrency(total + mediaDiaria * diasRestantes),
    media_diaria: toCurrency(mediaDiaria),
    dias_restantes: diasRestantes,
  };
}

function buildAlertas(resumo, faturamentoDiario) {
  const alertas = [];
  const ultimosSete = faturamentoDiario.slice(-7).reduce((sum, item) => sum + toNumber(item.faturamento), 0);
  const seteAnteriores = faturamentoDiario.slice(-14, -7).reduce((sum, item) => sum + toNumber(item.faturamento), 0);

  if (seteAnteriores > 0 && ultimosSete < seteAnteriores * 0.85) {
    alertas.push({
      tipo: 'queda_vendas',
      severidade: 'alta',
      titulo: 'Queda de vendas detectada',
      mensagem: 'O faturamento dos ultimos 7 dias caiu mais de 15% contra a semana anterior.',
    });
  }

  if (resumo.meta_financeira.valor > 0 && resumo.meta_financeira.percentual_atingido < 60) {
    alertas.push({
      tipo: 'meta',
      severidade: 'media',
      titulo: 'Meta mensal abaixo do ritmo',
      mensagem: 'A meta financeira ainda esta abaixo de 60% no periodo selecionado.',
    });
  }

  return alertas;
}

function normalizeMoneyRows(rows, fields = ['faturamento', 'valor', 'lucro_estimado', 'total']) {
  return rows.map((row) => {
    const normalized = { ...row };
    fields.forEach((field) => {
      if (field in normalized) {
        normalized[field] = toCurrency(normalized[field]);
      }
    });
    return normalized;
  });
}

exports.obterDashboardFinanceiro = async (query = {}) => cached('overview', query, async () => {
  const period = buildPeriod(query);
  const lojaId = parseLojaId(query);
  const [resumo, faturamentoDiario, comparacaoMensal, produtos, categorias, pagamentos, pedidos, clientes] = await Promise.all([
    getResumo(period, lojaId),
    getFaturamentoDiario(period, lojaId),
    getComparacaoMensal(period, lojaId),
    getProdutosMaisVendidos(period, lojaId),
    getCategorias(period, lojaId),
    getPagamentos(period, lojaId),
    getPedidosRecentes(period, lojaId),
    getRankingClientes(period, lojaId),
  ]);

  const diario = normalizeMoneyRows(faturamentoDiario);

  return {
    periodo: {
      tipo: period.tipo,
      inicio: period.inicio.toISOString(),
      fim: addDays(period.fim, -1).toISOString(),
    },
    resumo,
    graficos: {
      faturamento_diario: diario,
      comparacao_mensal: normalizeMoneyRows(comparacaoMensal),
      produtos_mais_vendidos: normalizeMoneyRows(produtos),
      categorias: normalizeMoneyRows(categorias),
      formas_pagamento: normalizeMoneyRows(pagamentos),
      metas: [
        { label: 'Realizado', valor: resumo.faturamento_total_mes },
        { label: 'Meta', valor: resumo.meta_financeira.valor },
      ],
    },
    tabelas: {
      pedidos_recentes: normalizeMoneyRows(pedidos),
      produtos_mais_vendidos: normalizeMoneyRows(produtos),
      ranking_clientes: normalizeMoneyRows(clientes),
    },
    previsao_ia: calcularPrevisao(diario, period),
    alertas: buildAlertas(resumo, diario),
  };
});

exports.obterFaturamentoMensal = async (query = {}) => cached('monthly', query, async () => {
  const period = buildPeriod({ ...query, periodo: query.periodo || 'ano' });
  const lojaId = parseLojaId(query);
  return normalizeMoneyRows(await getComparacaoMensal(period, lojaId));
});

exports.obterProdutosMaisVendidos = async (query = {}) => cached('products', query, async () => {
  const period = buildPeriod(query);
  const lojaId = parseLojaId(query);
  const limit = Math.min(Math.max(Number(query.limit || 10), 1), 50);
  return normalizeMoneyRows(await getProdutosMaisVendidos(period, lojaId, limit));
});

exports.obterCategorias = async (query = {}) => cached('categories', query, async () => {
  const period = buildPeriod(query);
  const lojaId = parseLojaId(query);
  return normalizeMoneyRows(await getCategorias(period, lojaId));
});

exports.obterVendasPorPeriodo = async (query = {}) => cached('period-sales', query, async () => {
  const period = buildPeriod(query);
  const lojaId = parseLojaId(query);
  return normalizeMoneyRows(await getFaturamentoDiario(period, lojaId));
});

exports.exportarDashboard = async (query = {}) => {
  const data = await exports.obterDashboardFinanceiro(query);
  const formato = String(query.formato || 'json').toLowerCase();

  if (formato === 'csv') {
    const lines = ['data,faturamento,vendas'];
    data.graficos.faturamento_diario.forEach((row) => {
      lines.push(`${row.data},${row.faturamento},${row.vendas}`);
    });
    return {
      contentType: 'text/csv; charset=utf-8',
      filename: 'dashboard-financeiro.csv',
      body: lines.join('\n'),
    };
  }

  return {
    contentType: 'application/json; charset=utf-8',
    filename: 'dashboard-financeiro.json',
    body: JSON.stringify(data, null, 2),
  };
};
