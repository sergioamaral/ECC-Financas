import React, { useState } from 'react';
import { 
  FileText, 
  Download, 
  Printer, 
  Calendar, 
  Filter, 
  CheckCircle, 
  ArrowUpRight, 
  ArrowDownRight, 
  Scale, 
  Sparkles 
} from 'lucide-react';
import { DatabaseStore, Evento } from '../types';
import { formatCurrency, formatDate, exportToCSV, printDocument } from '../utils';

interface RelatoriosManagerProps {
  db: DatabaseStore;
}

export default function RelatoriosManager({ db }: RelatoriosManagerProps) {
  const { receitas, despesas, eventos, materiais } = db;

  // Filter conditions states
  const [selectedEventId, setSelectedEventId] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [reportType, setReportType] = useState<'DRE' | 'RECEITAS' | 'DESPESAS' | 'PATRIMONIO'>('DRE');

  // Filter financial databases based on parameters
  const getFilteredData = () => {
    let filteredRecs = receitas.filter(r => r.status === 'Confirmada');
    let filteredDesps = despesas.filter(d => d.status === 'Paga');
    let filteredMats = materiais;

    // Filter by Event
    if (selectedEventId !== 'ALL') {
      filteredRecs = filteredRecs.filter(r => r.eventId === selectedEventId);
      filteredDesps = filteredDesps.filter(d => d.eventId === selectedEventId);
      filteredMats = filteredMats.filter(m => m.eventId === selectedEventId);
    }

    // Filter by start date
    if (startDate) {
      filteredRecs = filteredRecs.filter(r => r.date >= startDate);
      filteredDesps = filteredDesps.filter(d => d.dueDate >= startDate); // or writeDate
      filteredMats = filteredMats.filter(m => m.date >= startDate);
    }

    // Filter by end date
    if (endDate) {
      filteredRecs = filteredRecs.filter(r => r.date <= endDate);
      filteredDesps = filteredDesps.filter(d => d.dueDate <= endDate);
      filteredMats = filteredMats.filter(m => m.date <= endDate);
    }

    return {
      recs: filteredRecs,
      desps: filteredDesps,
      mats: filteredMats
    };
  };

  const { recs, desps, mats } = getFilteredData();

  // Metrics sums
  const totalRevenues = recs.reduce((sum, r) => sum + r.amount, 0);
  const totalExpenses = desps.reduce((sum, d) => sum + d.amount, 0);
  const resultBalance = totalRevenues - totalExpenses;

  // Compile excel export action
  const handleExportExcel = () => {
    let headers: string[] = [];
    let rows: any[][] = [];
    let fileName = '';

    if (reportType === 'RECEITAS') {
      headers = ['ID', 'Data', 'Doador', 'Categoria', 'Método', 'Valor (R$)', 'Evento Co-relato', 'Operador'];
      rows = recs.map(r => [
        r.id.substring(0, 8),
        formatDate(r.date),
        r.donorName,
        r.category,
        r.paymentMethod,
        r.amount,
        r.eventTitle || 'Caixa Geral',
        r.recordedBy
      ]);
      fileName = 'Planilha_Receitas_Casal_Financas';
    } else if (reportType === 'DESPESAS') {
      headers = ['ID', 'Vencimento', 'Pagamento', 'Despesa / Credor', 'Categoria', 'Valor (R$)', 'Evento Associado', 'Operador'];
      rows = desps.map(d => [
        d.id.substring(0, 8),
        formatDate(d.dueDate),
        d.paymentDate ? formatDate(d.paymentDate) : 'Pendente',
        d.description,
        d.category,
        d.amount,
        d.eventTitle || 'Caixa Geral',
        d.recordedBy
      ]);
      fileName = 'Planilha_Despesas_Casal_Financas';
    } else if (reportType === 'PATRIMONIO') {
      headers = ['ID', 'Data Doação', 'Família Doadora', 'Descrição Material', 'Categoria', 'Qtd', 'Unidade', 'Armazenamento', 'Evento'];
      rows = mats.map(m => [
        m.id.substring(0, 8),
        formatDate(m.date),
        m.donorName,
        m.description,
        m.category,
        m.quantity,
        m.unit,
        m.location,
        m.eventTitle || 'Geral'
      ]);
      fileName = 'Planilha_Inventario_Bens_Eclesiasticos';
    } else {
      // DRE consolidated
      headers = ['Classificação', 'Título de Movimentação', 'Vínculo do Evento', 'Data de Execução', 'Entrada (Receita R$)', 'Saída (Despesa R$)'];
      
      const revenueRows = recs.map(r => [
        'RECEITA',
        r.description,
        r.eventTitle || 'Geral',
        formatDate(r.date),
        r.amount,
        0
      ]);

      const expenseRows = desps.map(d => [
        'DESPESA',
        d.description,
        d.eventTitle || 'Geral',
        formatDate(d.dueDate),
        0,
        d.amount
      ]);

      rows = [...revenueRows, ...expenseRows];
      fileName = 'Demonstrativo_DRE_Casal_Financas';
    }

    exportToCSV(headers, rows, fileName);
  };

  // Compile PDF printable report
  const handlePrintPDF = () => {
    const selectedEventObj = eventos.find(e => e.id === selectedEventId);
    const eventNameText = selectedEventObj ? selectedEventObj.title : 'Caixa Geral do Ministério de Casais';
    
    let title = '';
    let description = '';
    let headers: string[] = [];
    let rows: any[][] = [];
    let summary: { label: string; value: string }[] = [];

    if (reportType === 'RECEITAS') {
      title = 'Demonstrativo de Receitas e Doações Financeiras';
      description = `Filtros selecionados: Evento (${eventNameText}) | Período: ${startDate || 'Início'} até ${endDate || 'Hoje'}`;
      headers = ['Data', 'Contribuinte / Doador', 'Categoria de Entrada', 'Método', 'Valor'];
      rows = recs.map(r => [
        formatDate(r.date),
        r.donorName,
        r.category,
        r.paymentMethod,
        formatCurrency(r.amount)
      ]);
      summary = [
        { label: 'Entradas Selecionadas', value: formatCurrency(totalRevenues) },
        { label: 'Registros Consolidados', value: `${recs.length} doações` }
      ];
    } else if (reportType === 'DESPESAS') {
      title = 'Demonstrativo de Despesas e Balanço de Saídas';
      description = `Filtros selecionados: Evento (${eventNameText}) | Período: ${startDate || 'Início'} até ${endDate || 'Hoje'}`;
      headers = ['Vencimento', 'Pagamento', 'Favorecido / Quitação', 'Categoria de Custo', 'Valor pago'];
      rows = desps.map(d => [
        formatDate(d.dueDate),
        d.paymentDate ? formatDate(d.paymentDate) : 'Liquidada',
        d.description,
        d.category,
        formatCurrency(d.amount)
      ]);
      summary = [
        { label: 'Total Investido / Pago', value: formatCurrency(totalExpenses) },
        { label: 'Títulos de Custo', value: `${desps.length} comprovantes` }
      ];
    } else if (reportType === 'PATRIMONIO') {
      title = 'Livro de Registro e Inventário de Bens de Doação';
      description = `Bens físicos doados em estoque ou integrados ao patrimônio do ministério.`;
      headers = ['Data', 'Família Contribuinte', 'Descrição do Ativo', 'Categoria', 'Qtd / Un'];
      rows = mats.map(m => [
        formatDate(m.date),
        m.donorName,
        m.description,
        m.category,
        `${m.quantity} ${m.unit}`
      ]);
      summary = [
        { label: 'Bens físicos catalogados', value: `${mats.length} doações físicas` }
      ];
    } else {
      // DRE consolidado
      title = 'Demonstrativo de Resultado e Prestação de Contas (DRE)';
      description = `Balancete mensal oficial do Ministério de Casais da Paróquia. Evento: ${eventNameText}`;
      headers = ['Data', 'Membro / Descrição', 'Classificação', 'Entradas (R$)', 'Saídas (R$)'];
      
      const combined = [
        ...recs.map(r => ({ date: r.date, desc: r.description, cat: r.category, in: r.amount, out: 0, sort: r.date })),
        ...desps.map(d => ({ date: d.dueDate, desc: d.description, cat: d.category, in: 0, out: d.amount, sort: d.dueDate }))
      ].sort((a, b) => a.sort.localeCompare(b.sort));

      rows = combined.map(item => [
        formatDate(item.date),
        item.desc,
        item.cat,
        item.in > 0 ? formatCurrency(item.in) : '-',
        item.out > 0 ? formatCurrency(item.out) : '-'
      ]);

      summary = [
        { label: 'Total Arrecadado (+)', value: formatCurrency(totalRevenues) },
        { label: 'Total Despendido (-)', value: formatCurrency(totalExpenses) },
        { label: 'Superávit / Resultado Líquido', value: formatCurrency(resultBalance) }
      ];
    }

    printDocument(title, description, headers, rows, summary);
  };

  return (
    <div className="space-y-6" id="reports_hub_root">
      
      {/* Filters Form parameters block */}
      <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm space-y-4" id="accounting_filter_form">
        <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-50 pb-2">
          <Filter className="h-4 w-4 text-teal-600" />
          Filtros de Consolidação e Prestação de Contas
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Event Select filter */}
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Evento Vinculado</label>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="block w-full px-3 py-2 border border-slate-200 bg-white rounded-lg text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              id="report_event_selector"
            >
              <option value="ALL">Todos os Eventos / Geral</option>
              {eventos.map(e => (
                <option key={e.id} value={e.id}>{e.title}</option>
              ))}
            </select>
          </div>

          {/* Period start date */}
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Período De (Início)</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              id="report_start_date"
            />
          </div>

          {/* Period end date */}
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Período Até (Fim)</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              id="report_end_date"
            />
          </div>

          {/* Type of sheet to generate */}
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Modelo de Demonstrativo</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as any)}
              className="block w-full px-3 py-2 border border-slate-200 bg-white rounded-lg text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              id="report_template_selector"
            >
              <option value="DRE">Prestação de Contas Simplificada (DRE)</option>
              <option value="RECEITAS">Extrato Cronológico de Receitas e Ofertas</option>
              <option value="DESPESAS">Livro Diário de Despesas Pagas</option>
              <option value="PATRIMONIO">Livro de Inventário e Bens Físicos</option>
            </select>
          </div>

        </div>
      </div>

      {/* Financial ledger metrics panel */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="reporting_totals_panel">
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between border-l-4 border-l-teal-500">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block leading-none">Arrecadado (+)</span>
            <span className="text-xl font-extrabold text-teal-700 block mt-1.5">{formatCurrency(totalRevenues)}</span>
          </div>
          <ArrowUpRight className="h-6 w-6 text-teal-500 shrink-0" />
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between border-l-4 border-l-rose-400">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block leading-none">Gasto / Investido (-)</span>
            <span className="text-xl font-extrabold text-rose-700 block mt-1.5">{formatCurrency(totalExpenses)}</span>
          </div>
          <ArrowDownRight className="h-6 w-6 text-rose-500 shrink-0" />
        </div>

        <div className={`bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between border-l-4 ${resultBalance >= 0 ? 'border-l-teal-600' : 'border-l-amber-500'}`}>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block leading-none">Resultado Líquido</span>
            <span className={`text-xl font-extrabold block mt-1.5 ${resultBalance >= 0 ? 'text-teal-700' : 'text-amber-700'}`}>{formatCurrency(resultBalance)}</span>
          </div>
          <Scale className="h-6 w-6 text-slate-400 shrink-0" />
        </div>
      </div>

      {/* Structured Ledger Preview Paper */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-md flex flex-col" id="relatorios_book_paper">
        
        {/* Paper title strip */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h4 className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-teal-600" />
              Previa Documental Eclesiástica
            </h4>
            <p className="text-[11px] text-slate-400">Layout real de emissão física configurado com assinaturas oficiais</p>
          </div>

          <div className="inline-flex gap-2 w-full sm:w-auto">
            <button
              onClick={handlePrintPDF}
              className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.2 bg-teal-600 hover:bg-teal-700 text-white font-bold px-3 py-2 rounded-lg text-xs leading-none transition-colors cursor-pointer"
              id="relatorios_print_pdf"
            >
              <Printer className="h-3.5 w-3.5" />
              Emitir Imprimir / Salvar PDF
            </button>
            <button
              onClick={handleExportExcel}
              className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold px-3 py-2 rounded-lg text-xs leading-none transition-colors cursor-pointer bg-white"
              id="relatorios_export_excel"
            >
              <Download className="h-3.5 w-3.5" />
              Gerar Excel (.CSV)
            </button>
          </div>
        </div>

        {/* Paper rendering section */}
        <div className="p-6 overflow-x-auto select-text font-serif leading-relaxed" id="interactive_accounting_sheet">
          <div className="border border-slate-200 p-6 md:p-8 rounded bg-slate-50/10 max-w-4xl mx-auto space-y-6">
            
            {/* Church simulated Header banner */}
            <div className="border-b border-slate-300 pb-4 flex justify-between items-start text-xs font-sans text-slate-500">
              <div>
                <span className="block font-black text-slate-800 uppercase tracking-widest text-xs">⛪ Ministério Casal Finanças</span>
                <span className="block text-[10px] text-slate-400 mt-0.5">Paróquia Central de Casais</span>
              </div>
              <div className="text-right">
                <span className="block font-sans font-semibold">Emitido pelo Computador</span>
                <span className="block text-[10px]">Auditoria Digital Integrada</span>
              </div>
            </div>

            {/* Title Document */}
            <div className="text-center space-y-1">
              <h2 className="text-lg font-bold text-teal-800 uppercase tracking-wide">
                {reportType === 'DRE' ? 'Demonstrativo de Resultado Eclesiástico' : reportType === 'RECEITAS' ? 'Relatório Detalhado de Receitas' : reportType === 'DESPESAS' ? 'Relação de Ordens de Custos e Despesas' : 'Inwentário Geral de Bens Móveis'}
              </h2>
              <p className="text-[11px] text-slate-400 italic">Previa de valores conciliados e homologados pela Tesouraria</p>
            </div>

            {/* Compact overview tables for print representation */}
            <table className="w-full text-left font-sans text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-300 text-slate-700 font-bold bg-slate-100">
                  <th className="p-2">Data / Venc</th>
                  <th className="p-2">Lançamento / Histórico</th>
                  <th className="p-2">Classificação</th>
                  <th className="p-2 text-right">Valores</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 text-[11px] text-slate-600">
                {reportType === 'DRE' && (
                  <>
                    {recs.slice(0, 5).map(r => (
                      <tr key={r.id}>
                        <td className="p-2 font-mono">{formatDate(r.date)}</td>
                        <td className="p-2 truncate max-w-[200px]">{r.description}</td>
                        <td className="p-2 text-teal-700 font-semibold">{r.category}</td>
                        <td className="p-2 text-right text-teal-700 font-bold font-mono">+{formatCurrency(r.amount)}</td>
                      </tr>
                    ))}
                    {desps.slice(0, 5).map(d => (
                      <tr key={d.id}>
                        <td className="p-2 font-mono">{formatDate(d.dueDate)}</td>
                        <td className="p-2 truncate max-w-[200px]">{d.description}</td>
                        <td className="p-2 text-rose-700 font-semibold">{d.category}</td>
                        <td className="p-2 text-right text-rose-700 font-bold font-mono">-{formatCurrency(d.amount)}</td>
                      </tr>
                    ))}
                  </>
                )}

                {reportType === 'RECEITAS' && (
                  recs.map(r => (
                    <tr key={r.id}>
                      <td className="p-2 font-mono">{formatDate(r.date)}</td>
                      <td className="p-2">{r.description} (por {r.donorName})</td>
                      <td className="p-2 text-teal-700 font-semibold">{r.category}</td>
                      <td className="p-2 text-right text-teal-700 font-bold font-mono">{formatCurrency(r.amount)}</td>
                    </tr>
                  ))
                )}

                {reportType === 'DESPESAS' && (
                  desps.map(d => (
                    <tr key={d.id}>
                      <td className="p-2 font-mono">{formatDate(d.dueDate)}</td>
                      <td className="p-2">{d.description}</td>
                      <td className="p-2 text-rose-700 font-semibold">{d.category}</td>
                      <td className="p-2 text-right text-rose-700 font-bold font-mono">{formatCurrency(d.amount)}</td>
                    </tr>
                  ))
                )}

                {reportType === 'PATRIMONIO' && (
                  mats.map(m => (
                    <tr key={m.id}>
                      <td className="p-2 font-mono">{formatDate(m.date)}</td>
                      <td className="p-2">{m.description} - doador {m.donorName}</td>
                      <td className="p-2">{m.category}</td>
                      <td className="p-2 text-right font-bold">{m.quantity} {m.unit}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* Page totalizers lines */}
            <div className="border-t-2 border-slate-300 pt-3 space-y-1 font-sans text-xs">
              <div className="flex justify-between font-semibold">
                <span>Total de Entradas Consolidadas:</span>
                <span className="text-teal-700 font-mono font-bold">{formatCurrency(totalRevenues)}</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span>Total de Saídas Consolidadas:</span>
                <span className="text-rose-700 font-mono font-bold">{formatCurrency(totalExpenses)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-black text-sm">
                <span>Resultado Operacional Líquido:</span>
                <span className={resultBalance >= 0 ? 'text-teal-800 font-mono' : 'text-rose-800 font-mono'}>{formatCurrency(resultBalance)}</span>
              </div>
            </div>

            {/* Signature Block simulator */}
            <div className="pt-12 grid grid-cols-2 gap-8 text-center font-sans text-[10px] text-slate-500">
              <div className="space-y-1">
                <div className="border-t border-slate-300 pt-1.5 w-40 mx-auto font-bold text-slate-700">Tesouraria Finanças</div>
                <span>Responsabilidade Civil</span>
              </div>
              <div className="space-y-1">
                <div className="border-t border-slate-300 pt-1.5 w-40 mx-auto font-bold text-slate-700">Conselho Consultivo</div>
                <span>Homologação e Fé Pública</span>
              </div>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
