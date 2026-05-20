import { useEffect, useMemo, useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  FiActivity,
  FiAlertTriangle,
  FiBarChart2,
  FiCalendar,
  FiDollarSign,
  FiDownload,
  FiMoon,
  FiPrinter,
  FiRefreshCw,
  FiShoppingBag,
  FiSun,
  FiTarget,
  FiTrendingUp,
  FiUsers,
} from 'react-icons/fi';
import logo from '../assets/logo/logo.png';
import { exportDashboardFinanceiro, fetchDashboardFinanceiro } from '../services/api';
import styles from './AdminDashboard.module.css';

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip
);

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const chartPalette = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#7c3aed', '#0891b2', '#db2777', '#475569'];

function formatMoney(value) {
  return currency.format(Number(value || 0));
}

function formatPercent(value) {
  const number = Number(value || 0);
  return `${number > 0 ? '+' : ''}${number.toFixed(2)}%`;
}

function formatDate(value) {
  if (!value) return '--';
  const normalized = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T00:00:00`
    : value;
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(new Date(normalized));
}

function buildDefaultFilters() {
  const today = new Date();
  return {
    periodo: 'mes',
    mes: String(today.getMonth() + 1).padStart(2, '0'),
    ano: String(today.getFullYear()),
    inicio: '',
    fim: '',
  };
}

function KpiCard({ icon: Icon, label, value, detail, tone = 'blue' }) {
  return (
    <article className={`${styles.kpiCard} ${styles[tone]}`}>
      <span className={styles.kpiIcon}><Icon /></span>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        {detail && <small>{detail}</small>}
      </div>
    </article>
  );
}

function SkeletonDashboard() {
  return (
    <div className={styles.skeletonGrid}>
      {Array.from({ length: 10 }).map((_, index) => (
        <span key={index} className={styles.skeleton} />
      ))}
    </div>
  );
}

function AdminDashboard() {
  const [filters, setFilters] = useState(buildDefaultFilters);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [darkMode, setDarkMode] = useState(false);

  const requestFilters = useMemo(() => {
    if (filters.periodo === 'personalizado') {
      return {
        periodo: filters.periodo,
        inicio: filters.inicio,
        fim: filters.fim,
      };
    }

    return {
      periodo: filters.periodo,
      mes: filters.mes,
      ano: filters.ano,
    };
  }, [filters]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setLoading(true);
        setError('');
        const data = await fetchDashboardFinanceiro(requestFilters);
        if (active) {
          setDashboard(data);
        }
      } catch (loadError) {
        if (active) {
          setError(loadError.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    const interval = setInterval(load, 60000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [requestFilters]);

  const chartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { intersect: false, mode: 'index' },
    plugins: {
      legend: {
        labels: {
          color: darkMode ? '#d6deea' : '#475569',
          boxWidth: 12,
          font: { size: 11 },
        },
      },
      tooltip: {
        callbacks: {
          label: (context) => `${context.dataset.label}: ${formatMoney(context.raw)}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: darkMode ? '#b7c4d6' : '#64748b' },
      },
      y: {
        beginAtZero: true,
        grid: { color: darkMode ? 'rgba(214, 222, 234, 0.08)' : 'rgba(15, 23, 42, 0.08)' },
        ticks: {
          color: darkMode ? '#b7c4d6' : '#64748b',
          callback: (value) => formatMoney(value),
        },
      },
    },
  }), [darkMode]);

  const dailyRevenueData = useMemo(() => {
    const rows = dashboard?.graficos?.faturamento_diario || [];
    return {
      labels: rows.map((row) => formatDate(row.data)),
      datasets: [
        {
          label: 'Faturamento diario',
          data: rows.map((row) => Number(row.faturamento || 0)),
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37, 99, 235, 0.14)',
          pointRadius: 3,
          tension: 0.35,
          fill: true,
        },
      ],
    };
  }, [dashboard]);

  const monthlyComparisonData = useMemo(() => {
    const rows = dashboard?.graficos?.comparacao_mensal || [];
    return {
      labels: rows.map((row) => monthNames[Number(row.mes) - 1] || row.mes),
      datasets: [
        {
          label: 'Faturamento por mes',
          data: rows.map((row) => Number(row.faturamento || 0)),
          backgroundColor: 'rgba(22, 163, 74, 0.76)',
          borderRadius: 6,
        },
      ],
    };
  }, [dashboard]);

  const categoryData = useMemo(() => {
    const rows = dashboard?.graficos?.categorias || [];
    return {
      labels: rows.map((row) => row.nome),
      datasets: [
        {
          label: 'Categorias',
          data: rows.map((row) => Number(row.faturamento || 0)),
          backgroundColor: rows.map((_, index) => chartPalette[index % chartPalette.length]),
          borderColor: '#ffffff',
          borderWidth: 2,
        },
      ],
    };
  }, [dashboard]);

  const paymentData = useMemo(() => {
    const rows = dashboard?.graficos?.formas_pagamento || [];
    return {
      labels: rows.map((row) => row.label),
      datasets: [
        {
          label: 'Pagamentos',
          data: rows.map((row) => Number(row.valor || 0)),
          backgroundColor: rows.map((_, index) => chartPalette[index % chartPalette.length]),
          borderColor: '#ffffff',
          borderWidth: 2,
        },
      ],
    };
  }, [dashboard]);

  const productData = useMemo(() => {
    const rows = dashboard?.graficos?.produtos_mais_vendidos || [];
    return {
      labels: rows.map((row) => row.nome),
      datasets: [
        {
          label: 'Produtos mais vendidos',
          data: rows.map((row) => Number(row.faturamento || 0)),
          backgroundColor: 'rgba(245, 158, 11, 0.76)',
          borderRadius: 6,
        },
      ],
    };
  }, [dashboard]);

  const goalData = useMemo(() => {
    const rows = dashboard?.graficos?.metas || [];
    return {
      labels: rows.map((row) => row.label),
      datasets: [
        {
          label: 'Metas financeiras',
          data: rows.map((row) => Number(row.valor || 0)),
          backgroundColor: ['rgba(37, 99, 235, 0.8)', 'rgba(124, 58, 237, 0.7)'],
          borderRadius: 6,
        },
      ],
    };
  }, [dashboard]);

  async function handleExport(formato) {
    try {
      setExporting(true);

      if (formato === 'pdf') {
        window.print();
        return;
      }

      await exportDashboardFinanceiro(requestFilters, formato);
    } catch (exportError) {
      setError(exportError.message);
    } finally {
      setExporting(false);
    }
  }

  const resumo = dashboard?.resumo;
  const produtos = dashboard?.tabelas?.produtos_mais_vendidos || [];
  const pedidos = dashboard?.tabelas?.pedidos_recentes || [];
  const clientes = dashboard?.tabelas?.ranking_clientes || [];

  return (
    <main className={`${styles.page} ${darkMode ? styles.dark : ''}`}>
      <aside className={styles.sidebar}>
        <img src={logo} alt="Tres Pescadores Store" />
        <nav>
          <a className={styles.activeNav} href="/admin"><FiBarChart2 /> Financeiro</a>
          <a href="/estoque"><FiShoppingBag /> Estoque</a>
          <a href="/"><FiActivity /> Loja</a>
        </nav>
      </aside>

      <section className={styles.content}>
        <header className={styles.topbar}>
          <div>
            <span className={styles.eyebrow}>Dashboard de faturamento mensal</span>
            <h1>Visao financeira da loja</h1>
            <p>Metricas em tempo real baseadas em pedidos pagos, ignorando cancelamentos.</p>
          </div>
          <div className={styles.actions}>
            <button type="button" onClick={() => setDarkMode((value) => !value)} title="Alternar tema">
              {darkMode ? <FiSun /> : <FiMoon />}
            </button>
            <button type="button" onClick={() => handleExport('csv')} disabled={exporting} title="Exportar Excel">
              <FiDownload /> Excel
            </button>
            <button type="button" onClick={() => handleExport('pdf')} disabled={exporting} title="Exportar PDF">
              <FiPrinter /> PDF
            </button>
          </div>
        </header>

        <section className={styles.filters} aria-label="Filtros financeiros">
          <label>
            Periodo
            <select value={filters.periodo} onChange={(event) => setFilters({ ...filters, periodo: event.target.value })}>
              <option value="dia">Dia</option>
              <option value="semana">Semana</option>
              <option value="mes">Mes</option>
              <option value="ano">Ano</option>
              <option value="personalizado">Personalizado</option>
            </select>
          </label>
          {filters.periodo !== 'personalizado' ? (
            <>
              <label>
                Mes
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={filters.mes}
                  onChange={(event) => setFilters({ ...filters, mes: event.target.value })}
                />
              </label>
              <label>
                Ano
                <input
                  type="number"
                  min="2024"
                  value={filters.ano}
                  onChange={(event) => setFilters({ ...filters, ano: event.target.value })}
                />
              </label>
            </>
          ) : (
            <>
              <label>
                Inicio
                <input type="date" value={filters.inicio} onChange={(event) => setFilters({ ...filters, inicio: event.target.value })} />
              </label>
              <label>
                Fim
                <input type="date" value={filters.fim} onChange={(event) => setFilters({ ...filters, fim: event.target.value })} />
              </label>
            </>
          )}
          <span className={styles.liveBadge}><FiRefreshCw className={loading ? styles.spin : ''} /> Atualiza a cada 60s</span>
        </section>

        {error && (
          <div className={styles.errorBox}>
            <FiAlertTriangle />
            <span>{error}</span>
          </div>
        )}

        {loading && !dashboard ? (
          <SkeletonDashboard />
        ) : (
          <>
            <section className={styles.kpiGrid} aria-label="Indicadores financeiros">
              <KpiCard icon={FiDollarSign} label="Faturamento do mes" value={formatMoney(resumo?.faturamento_total_mes)} detail={`Ano: ${formatMoney(resumo?.faturamento_anual)}`} />
              <KpiCard icon={FiCalendar} label="Faturamento diario" value={formatMoney(dashboard?.previsao_ia?.media_diaria)} detail="Media movel simples" tone="green" />
              <KpiCard icon={FiShoppingBag} label="Vendas pagas" value={resumo?.quantidade_vendas || 0} detail={`Ticket medio ${formatMoney(resumo?.ticket_medio)}`} tone="amber" />
              <KpiCard icon={FiTrendingUp} label="Crescimento" value={formatPercent(resumo?.crescimento_percentual)} detail={`Mes anterior ${formatMoney(resumo?.faturamento_mes_anterior)}`} tone="violet" />
              <KpiCard icon={FiTarget} label="Meta mensal" value={`${Number(resumo?.meta_financeira?.percentual_atingido || 0).toFixed(1)}%`} detail={`${formatMoney(resumo?.meta_financeira?.restante)} restantes`} tone="cyan" />
              <KpiCard icon={FiActivity} label="Lucro estimado" value={formatMoney(resumo?.lucro_estimado)} detail={`${resumo?.margem_lucro_estimada_percentual || 0}% de margem`} tone="slate" />
            </section>

            <section className={styles.statusStrip}>
              <span><b>{resumo?.pedidos?.pendentes || 0}</b> pendentes</span>
              <span><b>{resumo?.pedidos?.pagos || 0}</b> pagos</span>
              <span><b>{resumo?.pedidos?.cancelados || 0}</b> cancelados</span>
              <span><b>{formatMoney(dashboard?.previsao_ia?.faturamento_previsto)}</b> previsao IA</span>
            </section>

            {dashboard?.alertas?.length > 0 && (
              <section className={styles.alerts}>
                {dashboard.alertas.map((alerta) => (
                  <article key={alerta.titulo}>
                    <FiAlertTriangle />
                    <div>
                      <strong>{alerta.titulo}</strong>
                      <p>{alerta.mensagem}</p>
                    </div>
                  </article>
                ))}
              </section>
            )}

            <section className={styles.chartGrid}>
              <article className={`${styles.panel} ${styles.wide}`}>
                <h2>Evolucao do faturamento por dia</h2>
                <div className={styles.chartCanvas}><Line data={dailyRevenueData} options={chartOptions} /></div>
              </article>
              <article className={styles.panel}>
                <h2>Vendas por categoria</h2>
                <div className={styles.chartCanvas}><Doughnut data={categoryData} options={{ ...chartOptions, scales: undefined }} /></div>
              </article>
              <article className={styles.panel}>
                <h2>Comparacao entre meses</h2>
                <div className={styles.chartCanvas}><Bar data={monthlyComparisonData} options={chartOptions} /></div>
              </article>
              <article className={styles.panel}>
                <h2>Formas de pagamento</h2>
                <div className={styles.chartCanvas}><Doughnut data={paymentData} options={{ ...chartOptions, scales: undefined }} /></div>
              </article>
              <article className={styles.panel}>
                <h2>Produtos mais vendidos</h2>
                <div className={styles.chartCanvas}><Bar data={productData} options={chartOptions} /></div>
              </article>
              <article className={styles.panel}>
                <h2>Metas financeiras</h2>
                <div className={styles.chartCanvas}><Bar data={goalData} options={chartOptions} /></div>
              </article>
            </section>

            <section className={styles.tablesGrid}>
              <article className={styles.panel}>
                <h2>Pedidos recentes</h2>
                <div className={styles.tableWrap}>
                  <table>
                    <thead><tr><th>Pedido</th><th>Cliente</th><th>Status</th><th>Total</th></tr></thead>
                    <tbody>
                      {pedidos.map((pedido) => (
                        <tr key={pedido.id}>
                          <td>{pedido.numero}</td>
                          <td>{pedido.cliente}</td>
                          <td><span className={styles.status}>{pedido.status}</span></td>
                          <td>{formatMoney(pedido.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>

              <article className={styles.panel}>
                <h2>Produtos mais vendidos</h2>
                <div className={styles.tableWrap}>
                  <table>
                    <thead><tr><th>Produto</th><th>Qtd.</th><th>Faturamento</th><th>Lucro</th></tr></thead>
                    <tbody>
                      {produtos.map((produto) => (
                        <tr key={produto.id}>
                          <td>{produto.nome}</td>
                          <td>{produto.quantidade}</td>
                          <td>{formatMoney(produto.faturamento)}</td>
                          <td>{formatMoney(produto.lucro_estimado)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>

              <article className={`${styles.panel} ${styles.clientsPanel}`}>
                <h2><FiUsers /> Clientes que mais compram</h2>
                <div className={styles.clientList}>
                  {clientes.map((cliente, index) => (
                    <span key={`${cliente.id}-${index}`}>
                      <b>{index + 1}. {cliente.nome}</b>
                      <small>{cliente.pedidos} pedidos · {formatMoney(cliente.faturamento)}</small>
                    </span>
                  ))}
                </div>
              </article>
            </section>
          </>
        )}
      </section>
    </main>
  );
}

export default AdminDashboard;
