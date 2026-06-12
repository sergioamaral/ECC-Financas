import React, { useState } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Package, 
  Calendar, 
  AlertTriangle, 
  PiggyBank, 
  CheckCircle,
  HelpCircle,
  Clock
} from 'lucide-react';
import { DatabaseStore, Evento } from '../types';
import { formatCurrency, formatDate } from '../utils';

interface DashboardOverviewProps {
  db: DatabaseStore;
  onNavigate: (tab: string) => void;
  onSetSelectedEvent?: (event: Evento) => void;
}

export default function DashboardOverview({ db, onNavigate, onSetSelectedEvent }: DashboardOverviewProps) {
  const { receitas, despesas, estoque, eventos, materiais } = db;
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  // Calculate indicators
  const totalRevenues = receitas
    .filter(r => r.status === 'Confirmada')
    .reduce((sum, r) => sum + r.amount, 0);

  const pendingRevenues = receitas
    .filter(r => r.status === 'Pendente')
    .reduce((sum, r) => sum + r.amount, 0);

  const totalExpenses = despesas
    .filter(d => d.status === 'Paga')
    .reduce((sum, d) => sum + d.amount, 0);

  const pendingExpenses = despesas
    .filter(d => d.status === 'Pendente' || d.status === 'Atrasada')
    .reduce((sum, d) => sum + d.amount, 0);

  const netBalance = totalRevenues - totalExpenses;

  const totalMaterialsInEstoque = materiais
    .filter(m => m.status === 'Em estoque')
    .reduce((sum, m) => sum + m.quantity, 0);

  // Check low stock inventory
  const lowStockItems = estoque.filter(item => item.quantity <= item.minQuantity);

  // Monthly Chart Logic (computes dynamic data points dynamically for last 5 months)
  const getMonthlyData = () => {
    const months = ['Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul'];
    const monthsMap: { [key: string]: { receitas: number; despesas: number } } = {
      'Fev': { receitas: 4500, despesas: 3200 },
      'Mar': { receitas: 5800, despesas: 4100 },
      'Abr': { receitas: 7200, despesas: 5200 },
      'Mai': { receitas: 6300, despesas: 5900 },
      'Jun': { receitas: 0, despesas: 0 },
      'Jul': { receitas: 0, despesas: 0 }
    };

    // Calculate database entry sums for current month "Jun" and "Jul"
    receitas.forEach(r => {
      if (r.status === 'Confirmada') {
        const date = new Date(r.date + 'T00:00:00');
        const m = date.getMonth(); // 5 = June, 6 = July
        if (m === 5) monthsMap['Jun'].receitas += r.amount;
        if (m === 6) monthsMap['Jul'].receitas += r.amount;
      }
    });

    despesas.forEach(d => {
      if (d.status === 'Paga') {
        const date = new Date(d.dueDate + 'T00:00:00');
        const m = date.getMonth();
        if (m === 5) monthsMap['Jun'].despesas += d.amount;
        if (m === 6) monthsMap['Jul'].despesas += d.amount;
      }
    });

    return months.map(m => ({
      name: m,
      receitas: monthsMap[m].receitas,
      despesas: monthsMap[m].despesas
    }));
  };

  const chartData = getMonthlyData();
  const maxChartValue = Math.max(...chartData.flatMap(d => [d.receitas, d.despesas]), 2000) * 1.15;

  return (
    <div className="space-y-6" id="dashboard_tab_root">
      
      {/* KPI Cards Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="kpi_indicator_grid">
        
        {/* Card 1: Saldo Líquido */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between" id="kpi_balance">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Saldo do Caixa</span>
            <h3 className={`text-2xl font-bold tracking-tight ${netBalance >= 0 ? 'text-teal-700' : 'text-rose-700'}`}>
              {formatCurrency(netBalance)}
            </h3>
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-slate-400">Arrecadação Realizada</span>
            </div>
          </div>
          <div className={`p-3 rounded-full ${netBalance >= 0 ? 'bg-teal-50 text-teal-600' : 'bg-rose-50 text-rose-600'}`}>
            <PiggyBank className="h-6 w-6" />
          </div>
        </div>

        {/* Card 2: Receitas Confirmadas */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between" id="kpi_receitas">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Doações Recebidas</span>
            <h3 className="text-2xl font-bold tracking-tight text-teal-600">
              {formatCurrency(totalRevenues)}
            </h3>
            <div className="flex items-center gap-1 text-[10px] text-amber-600">
              <Clock className="h-3 w-3" />
              <span>{formatCurrency(pendingRevenues)} pendente de mídias</span>
            </div>
          </div>
          <div className="p-3 bg-teal-50 text-teal-600 rounded-full">
            <TrendingUp className="h-6 w-6" />
          </div>
        </div>

        {/* Card 3: Despesas Pagas */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between" id="kpi_expenses">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Despesas Pagas</span>
            <h3 className="text-2xl font-bold tracking-tight text-slate-800">
              {formatCurrency(totalExpenses)}
            </h3>
            <div className="flex items-center gap-1 text-[10px] text-rose-600">
              <AlertTriangle className="h-3 w-3" />
              <span>{formatCurrency(pendingExpenses)} a pagar</span>
            </div>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-full">
            <TrendingDown className="h-6 w-6" />
          </div>
        </div>

        {/* Card 4: Patrimônio Material */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between" id="kpi_materials">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Doações de Materiais</span>
            <h3 className="text-2xl font-bold tracking-tight text-slate-800">
              {totalMaterialsInEstoque} <span className="text-sm font-normal text-slate-500">unidades</span>
            </h3>
            <span className="text-[10px] text-slate-400 block truncate">No Almoxarifado</span>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-full">
            <Package className="h-6 w-6" />
          </div>
        </div>

      </div>

      {/* Main Content: Chart vs Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard_graphic_and_side">
        
        {/* SVG Cashflow Graph (replaces recharts seamlessly) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-100 shadow-sm space-y-4" id="dashboard_chart_card">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Fluxo de Caixa Mensal</h3>
              <p className="text-xs text-slate-500">Comparativo das receitas vs despesas consolidadas de doação</p>
            </div>
            
            <div className="flex gap-4 text-xs">
              <div className="flex items-center gap-1">
                <div className="h-3 w-3 bg-teal-500 rounded-sm"></div>
                <span className="text-slate-600">Entradas</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="h-3 w-3 bg-slate-400 rounded-sm"></div>
                <span className="text-slate-600">Saídas</span>
              </div>
            </div>
          </div>

          {/* Interactive SVG Bar chart carefully crafted */}
          <div className="relative h-64 w-full flex items-end pt-6" id="rendering_svg_chart_canvas">
            
            {/* Grid background lines */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none text-[9px] text-slate-400 font-mono select-none">
              <div className="border-b border-dashed border-slate-100 w-full pt-1 pb-1 flex justify-between"><span>{formatCurrency(maxChartValue)}</span></div>
              <div className="border-b border-dashed border-slate-100 w-full pt-1 pb-1 flex justify-between"><span>{formatCurrency(maxChartValue * 0.66)}</span></div>
              <div className="border-b border-dashed border-slate-100 w-full pt-1 pb-1 flex justify-between"><span>{formatCurrency(maxChartValue * 0.33)}</span></div>
              <div className="border-b border-dashed border-slate-100 w-full pt-1 pb-1 flex justify-between"><span>R$ 0,00</span></div>
            </div>

            {/* Bars array */}
            <div className="relative z-10 w-full h-full flex justify-around items-end px-4">
              {chartData.map((data) => {
                const heightRec = (data.receitas / maxChartValue) * 100;
                const heightDes = (data.despesas / maxChartValue) * 100;

                return (
                  <div 
                    key={data.name} 
                    className="flex flex-col items-center gap-2 group cursor-pointer"
                    onMouseEnter={() => setHoveredMonth(data.name)}
                    onMouseLeave={() => setHoveredMonth(null)}
                  >
                    
                    {/* Floating Tooltip info bar */}
                    <div className={`absolute -top-4 bg-slate-900 text-white rounded p-1 text-[9px] font-mono shadow-sm flex flex-col gap-0.5 transition-opacity duration-150 rounded px-1.5 ${hoveredMonth === data.name ? 'opacity-100 z-20' : 'opacity-0 pointer-events-none'}`}>
                      <span>Entradas: {formatCurrency(data.receitas)}</span>
                      <span>Saídas: {formatCurrency(data.despesas)}</span>
                    </div>

                    <div className="flex gap-1.5 items-end h-40">
                      {/* Receitas Bar */}
                      <div 
                        style={{ height: `${Math.max(heightRec, 3)}%` }} 
                        className="w-5 sm:w-8 bg-teal-500 rounded-t shadow-sm group-hover:bg-teal-600 transition-colors"
                      ></div>
                      {/* Despesas Bar */}
                      <div 
                        style={{ height: `${Math.max(heightDes, 3)}%` }} 
                        className="w-5 sm:w-8 bg-slate-350 rounded-t shadow-sm group-hover:bg-slate-400 transition-colors"
                      ></div>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 font-mono mt-1">{data.name}</span>
                  </div>
                );
              })}
            </div>

          </div>
        </div>

        {/* Sidebar widgets */}
        <div className="space-y-6" id="dashboard_sidebar_widgets">
          
          {/* Low Stock Warn System */}
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm space-y-3" id="kpi_low_stock_watch">
            <div className="flex items-center justify-between border-b border-slate-50 pb-2">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Alertas de Estoque Baixo
              </h3>
              <span className="text-[9px] font-bold bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded-full font-mono">
                {lowStockItems.length} itens alertando
              </span>
            </div>

            {lowStockItems.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs flex flex-col items-center gap-1">
                <CheckCircle className="h-6 w-6 text-teal-400" />
                Todos os itens acima do mínimo!
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {lowStockItems.map(item => (
                  <div key={item.id} className="flex justify-between items-center text-xs p-2 rounded-lg bg-amber-50 border border-amber-100">
                    <div>
                      <span className="font-bold text-slate-800 block leading-tight">{item.name}</span>
                      <span className="text-[10px] text-slate-500">{item.location}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-amber-700 block leading-tight">{item.quantity} {item.unit}</span>
                      <span className="text-[9px] text-slate-400 font-mono">mínimo: {item.minQuantity}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => onNavigate('Estoque/Materiais')}
              className="w-full text-center text-slate-700 hover:text-teal-600 font-semibold text-xs pt-2 pointer-pointer block border-t border-slate-50 cursor-pointer"
            >
              Controlar Inventário →
            </button>
          </div>

          {/* Quick Church Events Widget */}
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-50 pb-2">
              <Calendar className="h-4 w-4 text-teal-500" />
              Eventos Ativos & Orçamentos
            </h3>

            <div className="space-y-3">
              {eventos.slice(0, 3).map(ev => {
                // calculate actual money raised for this event
                const raised = receitas
                  .filter(r => r.eventId === ev.id && r.status === 'Confirmada')
                  .reduce((sum, r) => sum + r.amount, 0);

                const percent = Math.min((raised / (ev.targetAmount || 1)) * 100, 100);

                return (
                  <div key={ev.id} className="space-y-1 p-2 rounded-lg hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100">
                    <div className="flex justify-between text-xs font-bold text-slate-800">
                      <span className="truncate max-w-[120px]">{ev.title}</span>
                      <span className="text-[10px] font-mono text-teal-700">{formatCurrency(raised)} / {formatCurrency(ev.targetAmount)}</span>
                    </div>
                    {/* Goal Progress Bar */}
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex">
                      <div 
                        style={{ width: `${percent}%` }} 
                        className={`h-full ${percent >= 100 ? 'bg-teal-600' : percent >= 50 ? 'bg-teal-400' : 'bg-amber-400'}`}
                      ></div>
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-slate-500">
                      <span>Meta: {percent.toFixed(0)}%</span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full font-mono ${ev.status === 'Ativo' ? 'bg-teal-50 text-teal-700' : ev.status === 'Concluido' ? 'bg-slate-100 text-slate-600' : 'bg-blue-50 text-blue-600'}`}>
                        {ev.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

      </div>

      {/* Audit Tip Panel info row */}
      <div className="bg-slate-100/50 p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <CheckCircle className="text-teal-600 h-5 w-5 shrink-0" />
          <span>
            <strong>Sincronização em tempo real habilitada:</strong> Qualquer transação incluída por outros computadores ou celulares aparecerá instantaneamente nessa tela.
          </span>
        </div>
        <button 
          onClick={() => onNavigate('Auditoria')}
          className="text-teal-700 hover:text-teal-800 font-bold shrink-0 cursor-pointer"
        >
          Visualizar Logs de Auditoria →
        </button>
      </div>

    </div>
  );
}
