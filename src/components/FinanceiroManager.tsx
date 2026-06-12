import React, { useState, useRef } from 'react';
import { 
  Search, 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Upload, 
  FileText, 
  Plus, 
  Edit2, 
  Trash2, 
  Shield, 
  X, 
  Clock, 
  Check, 
  Paperclip,
  CheckCircle,
  Eye
} from 'lucide-react';
import { DatabaseStore, ReceitaFinanceira, Despesa, User } from '../types';
import { formatCurrency, formatDate } from '../utils';

interface FinanceiroManagerProps {
  db: DatabaseStore;
  currentUser: User;
  onDispatchAction: (actionType: 'CREATE' | 'UPDATE' | 'DELETE', entity: any, previousState?: any) => Promise<boolean>;
  onTriggerSync: () => void;
}

export default function FinanceiroManager({ db, currentUser, onDispatchAction, onTriggerSync }: FinanceiroManagerProps) {
  const { receitas, despesas, doadores, eventos } = db;
  const isAuthorized = currentUser.role === 'Administrador' || currentUser.role === 'Tesoureiro';

  // Toggle state
  const [activeSubTab, setActiveSubTab] = useState<'RECEITAS' | 'DESPESAS'>('RECEITAS');

  // Search/Filters search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Modal control
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<any | null>(null);

  // Upload state
  const [fileUploading, setFileUploading] = useState(false);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  // Form Fields
  const [amount, setAmount] = useState<number>(0);
  const [description, setDescription] = useState('');
  const [dateField, setDateField] = useState(''); // YYYY-MM-DD
  const [category, setCategory] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('Pix');
  const [status, setStatus] = useState<string>('Confirmada');
  const [donorId, setDonorId] = useState<string>('d4'); // Default to Anonimo
  const [eventId, setEventId] = useState<string>('NONE');

  // Expenses Fields
  const [dueDate, setDueDate] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [expenseCategory, setExpenseCategory] = useState<string>('Aluguel e Serviços');
  const [expenseStatus, setExpenseStatus] = useState<string>('Pendente');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Base64 file uploader logic
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileUploading(true);
    setUploadedFileName(file.name);

    try {
      // Read file in as Base64 format
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = reader.result as string;

        // Post Base64 content to the Express Server
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: file.name,
            type: file.type,
            data: base64Data
          })
        });

        const json = await res.json();
        if (json.url) {
          setUploadedFileUrl(json.url);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error('File uploder error: ', err);
      alert('Falha ao subir comprovante de imagem.');
    } finally {
      setFileUploading(false);
    }
  };

  // Switch Sub Tabs and reset query
  const handleSubTabChange = (tab: 'RECEITAS' | 'DESPESAS') => {
    setActiveSubTab(tab);
    setSearchQuery('');
    setSelectedEventId('ALL');
    setSelectedStatus('ALL');
  };

  // Open modal for adding
  const openAddModal = () => {
    setEditingEntry(null);
    setUploadedFileUrl(null);
    setUploadedFileName(null);
    setAmount(0);
    setDescription('');
    
    // Set current date (formatted as YYYY-MM-DD)
    const today = new Date().toISOString().split('T')[0];
    setDateField(today);
    setDueDate(today);
    setPaymentDate('');

    if (activeSubTab === 'RECEITAS') {
      setCategory('Dízimo');
      setPaymentMethod('Pix');
      setStatus('Confirmada');
      setDonorId('d4'); // Anônimo default
      setEventId('NONE');
    } else {
      setExpenseCategory('Aluguel e Serviços');
      setExpenseStatus('Pendente');
      setEventId('NONE');
    }
    
    setIsModalOpen(true);
  };

  // Open modal for editing
  const openEditModal = (item: any) => {
    setEditingEntry(item);
    setAmount(item.amount);
    setDescription(item.description);
    setEventId(item.eventId || 'NONE');
    setUploadedFileUrl(item.receiptUrl || null);
    setUploadedFileName(item.receiptUrl ? 'Comprovante Anexado' : null);

    if (activeSubTab === 'RECEITAS') {
      setDateField(item.date);
      setCategory(item.category);
      setPaymentMethod(item.paymentMethod);
      setStatus(item.status);
      setDonorId(item.donorId || 'd4');
    } else {
      setDueDate(item.dueDate);
      setPaymentDate(item.paymentDate || '');
      setExpenseCategory(item.category);
      setExpenseStatus(item.status);
    }

    setIsModalOpen(true);
  };

  // Submit action dispatch
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthorized) {
      alert('Seu nível de acesso Consulta não permite lançamentos.');
      return;
    }

    if (Number(amount) <= 0) {
      alert('Insira um valor financeiro válido maior que R$ 0.');
      return;
    }

    const linkedEvent = eventId !== 'NONE' ? eventos.find(ev => ev.id === eventId) : null;

    try {
      if (activeSubTab === 'RECEITAS') {
        const donorObj = doadores.find(d => d.id === donorId) || { name: 'Doador Desconhecido' };
        
        const payload: Partial<ReceitaFinanceira> = {
          amount: Number(amount),
          description,
          date: dateField,
          category: category as any,
          paymentMethod: paymentMethod as any,
          status: status as any,
          donorId,
          donorName: donorObj.name,
          eventId: eventId === 'NONE' ? null : eventId,
          eventTitle: linkedEvent ? linkedEvent.title : null,
          receiptUrl: uploadedFileUrl,
          recordedBy: currentUser.email
        };

        if (editingEntry) {
          payload.id = editingEntry.id;
          payload.createdAt = editingEntry.createdAt;
          await onDispatchAction('UPDATE', payload, editingEntry);
        } else {
          await onDispatchAction('CREATE', payload);
        }
      } else {
        // Despesas Submission
        const payload: Partial<Despesa> = {
          amount: Number(amount),
          description,
          dueDate,
          paymentDate: expenseStatus === 'Paga' ? (paymentDate || new Date().toISOString().split('T')[0]) : null,
          category: expenseCategory as any,
          status: expenseStatus as any,
          eventId: eventId === 'NONE' ? null : eventId,
          eventTitle: linkedEvent ? linkedEvent.title : null,
          receiptUrl: uploadedFileUrl,
          recordedBy: currentUser.email
        };

        if (editingEntry) {
          payload.id = editingEntry.id;
          payload.createdAt = editingEntry.createdAt;
          await onDispatchAction('UPDATE', payload, editingEntry);
        } else {
          await onDispatchAction('CREATE', payload);
        }
      }

      setIsModalOpen(false);
      onTriggerSync(); // Force immediate database reload
    } catch (err) {
      console.error('Save finance error: ', err);
      alert('Erro ao gravar lançamento financeiro.');
    }
  };

  // Delete Action
  const handleDelete = async (item: any) => {
    if (!isAuthorized) {
      alert('Você não tem privilégios para excluir lançamentos.');
      return;
    }

    if (confirm(`Excluir lançamento de "${item.description}" no valor de ${formatCurrency(item.amount)}?`)) {
      try {
        await onDispatchAction('DELETE', item);
        onTriggerSync();
      } catch (err) {
        alert('Erro ao excluir lançamento.');
      }
    }
  };

  // Compute filtering lists
  const filteredReceitas = receitas.filter(r => {
    const matchesSearch = 
      r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.donorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.category.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesEvent = selectedEventId === 'ALL' || r.eventId === selectedEventId;
    const matchesStatus = selectedStatus === 'ALL' || r.status === selectedStatus;

    return matchesSearch && matchesEvent && matchesStatus;
  });

  const filteredDespesas = despesas.filter(d => {
    const matchesSearch = 
      d.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.category.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesEvent = selectedEventId === 'ALL' || d.eventId === selectedEventId;
    const matchesStatus = selectedStatus === 'ALL' || d.status === selectedStatus;

    return matchesSearch && matchesEvent && matchesStatus;
  });

  return (
    <div className="space-y-6" id="finance_root_box">
      
      {/* Receipts/Expenses Sub tabs indicator */}
      <div className="flex border-b border-slate-100" id="finance_tab_switches">
        <button
          onClick={() => handleSubTabChange('RECEITAS')}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${activeSubTab === 'RECEITAS' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          id="btn_subtab_receitas"
        >
          <TrendingUp className="h-4 w-4" />
          Receitas de Caixa (Entradas)
        </button>
        <button
          onClick={() => handleSubTabChange('DESPESAS')}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${activeSubTab === 'DESPESAS' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          id="btn_subtab_despesas"
        >
          <TrendingDown className="h-4 w-4" />
          Despesas e Ordens de Pagamento (Saídas)
        </button>
      </div>

      {/* Complex Filter Header Row */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm space-y-4" id="finance_filters_wrap">
        <div className="flex flex-col md:flex-row gap-3">
          
          {/* Text Search filter */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              placeholder={activeSubTab === 'RECEITAS' ? 'Pesquisar por dízimo, doador, anotação...' : 'Pesquisar despesa, fornecedor, categoria...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              id="finance_live_search"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {/* Event Filter Selector */}
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="px-3 py-2 border border-slate-200 bg-white rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              id="filter_event_select"
            >
              <option value="ALL">Todos os Eventos</option>
              {eventos.map(ev => (
                <option key={ev.id} value={ev.id}>{ev.title}</option>
              ))}
            </select>

            {/* Status Filter Selector */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 border border-slate-200 bg-white rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              id="filter_status_select"
            >
              <option value="ALL">Todos os Status</option>
              {activeSubTab === 'RECEITAS' ? (
                <>
                  <option value="Confirmada">Confirmada</option>
                  <option value="Pendente">Pendente</option>
                </>
              ) : (
                <>
                  <option value="Paga">Paga</option>
                  <option value="Pendente">Pendente</option>
                  <option value="Atrasada">Atrasada</option>
                </>
              )}
            </select>

            {/* Create trigger */}
            {isAuthorized ? (
              <button
                onClick={openAddModal}
                className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-xs font-bold leading-none flex items-center gap-1 cursor-pointer shadow-sm ml-auto"
                id="btn_add_finance_entry"
              >
                <Plus className="h-4 w-4" />
                Novo Lançamento
              </button>
            ) : (
              <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
                <Shield className="h-3.5 w-3.5" />
                Somente Leitura
              </div>
            )}

          </div>

        </div>
      </div>

      {/* Ledger Table Grid */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden" id="financial_ledger_wrap">
        {activeSubTab === 'RECEITAS' ? (
          /* Receitas List Card */
          filteredReceitas.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs flex flex-col items-center gap-1">
              <TrendingUp className="h-8 w-8 text-slate-300" />
              Nenhuma receita financeira localizada.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                    <th className="p-4">Doador / Registro</th>
                    <th className="p-4">Categoria</th>
                    <th className="p-4">Venda/Evento</th>
                    <th className="p-4">Valor</th>
                    <th className="p-4">Status / Canal</th>
                    <th className="p-4 text-center">Comp.</th>
                    {isAuthorized && <th className="p-4 text-right">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs">
                  {filteredReceitas.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 space-y-0.5">
                        <strong className="block text-slate-800">{r.donorName}</strong>
                        <span className="block text-[10px] text-slate-400 font-mono">Data: {formatDate(r.date)}</span>
                      </td>
                      <td className="p-4 font-semibold text-teal-800">{r.category}</td>
                      <td className="p-4 text-slate-600 truncate max-w-[150px]">{r.eventTitle || 'Caixa Geral'}</td>
                      <td className="p-4 font-bold text-teal-700 font-mono">{formatCurrency(r.amount)}</td>
                      <td className="p-4 space-y-0.5">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-bold ${r.status === 'Confirmada' ? 'bg-teal-50 text-teal-700' : 'bg-amber-50 text-amber-700'}`}>
                          {r.status}
                        </span>
                        <span className="block text-[10px] text-slate-400 font-mono">Método: {r.paymentMethod}</span>
                      </td>
                      <td className="p-4 text-center">
                        {r.receiptUrl ? (
                          <a 
                            href={r.receiptUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex p-1 bg-slate-50 border border-slate-200 text-slate-600 rounded hover:text-teal-600 hover:border-teal-200"
                            title="Visualizar Comprovante"
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <span className="text-[10px] text-slate-300">-</span>
                        )}
                      </td>
                      {isAuthorized && (
                        <td className="p-4 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              onClick={() => openEditModal(r)}
                              className="p-1 px-1.5 border border-slate-150 rounded text-slate-600 hover:text-teal-600 hover:border-teal-200 cursor-pointer bg-white"
                              id={`edit_receita_${r.id}`}
                            >
                              <Edit2 className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleDelete(r)}
                              className="p-1 px-1.5 border border-rose-100 rounded text-rose-600 hover:bg-rose-50 cursor-pointer bg-white"
                              id={`delete_receita_${r.id}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          /* Despesas List Card */
          filteredDespesas.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs flex flex-col items-center gap-1">
              <TrendingDown className="h-8 w-8 text-slate-300" />
              Nenhuma despesa ou pagamento localizado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                    <th className="p-4">Descrição de Despesa</th>
                    <th className="p-4">Categoria</th>
                    <th className="p-4">Vinculação Evento</th>
                    <th className="p-4">Valor</th>
                    <th className="p-4">Vencimento</th>
                    <th className="p-4">Status / Pgt</th>
                    <th className="p-4 text-center">Comprovante</th>
                    {isAuthorized && <th className="p-4 text-right">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs">
                  {filteredDespesas.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 font-bold text-slate-800 leading-tight">
                        {d.description}
                      </td>
                      <td className="p-4 font-semibold text-rose-800">{d.category}</td>
                      <td className="p-4 text-slate-600 truncate max-w-[150px]">{d.eventTitle || 'Caixa Geral'}</td>
                      <td className="p-4 font-bold text-rose-700 font-mono">{formatCurrency(d.amount)}</td>
                      <td className="p-4 font-mono text-slate-600">{formatDate(d.dueDate)}</td>
                      <td className="p-4 space-y-0.5">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-bold ${d.status === 'Paga' ? 'bg-teal-50 text-teal-700' : d.status === 'Atrasada' ? 'bg-red-50 text-red-700 font-bold' : 'bg-slate-100 text-slate-600'}`}>
                          {d.status}
                        </span>
                        {d.paymentDate && <span className="block text-[10px] text-slate-400 font-mono">Paga em: {formatDate(d.paymentDate)}</span>}
                      </td>
                      <td className="p-4 text-center">
                        {d.receiptUrl ? (
                          <a 
                            href={d.receiptUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex p-1 bg-slate-50 border border-slate-200 text-slate-600 rounded hover:text-teal-600 hover:border-teal-200"
                            title="Ver Recibo Fiscal"
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <span className="text-[10px] text-slate-300">-</span>
                        )}
                      </td>
                      {isAuthorized && (
                        <td className="p-4 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              onClick={() => openEditModal(d)}
                              className="p-1 px-1.5 border border-slate-150 rounded text-slate-600 hover:text-teal-600 hover:border-teal-200 cursor-pointer bg-white"
                              id={`edit_despesa_${d.id}`}
                            >
                              <Edit2 className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleDelete(d)}
                              className="p-1 px-1.5 border border-rose-100 rounded text-rose-600 hover:bg-rose-50 cursor-pointer bg-white"
                              id={`delete_despesa_${d.id}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {/* Editor Modal for adding or editing financial records */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4" id="finance_editor_backdrop_overlay">
          <div className="bg-white w-full max-w-lg rounded-xl shadow-xl overflow-hidden border border-slate-100">
            
            <div className="flex justify-between items-center bg-slate-50 px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                {activeSubTab === 'RECEITAS' ? <TrendingUp className="h-4 w-4 text-teal-600" /> : <TrendingDown className="h-4 w-4 text-rose-600" />}
                {editingEntry ? 'Editar Lançamento Financeiro' : `Lançar Nova ${activeSubTab === 'RECEITAS' ? 'Receita (Entrada)' : 'Despesa (Saída)'}`}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              
              {/* Financial Amount */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Valor do Lançamento (R$) *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-mono text-sm">
                    R$
                  </span>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={amount || ''}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="0.00"
                    id="form_finance_amount"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Anotação / Fornecedor / Detalhes *</label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder={activeSubTab === 'RECEITAS' ? 'Ex: Dízimo Familiar, Inscrição de Casal' : 'Ex: Compra de pratos descartáveis, Aluguel de gerador'}
                  id="form_finance_desc"
                />
              </div>

              {/* Unique Columns based on Type (Revenues vs Expenses) */}
              {activeSubTab === 'RECEITAS' ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Donor dropdown selection */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Doador Vinculado</label>
                      <select
                        value={donorId}
                        onChange={(e) => setDonorId(e.target.value)}
                        className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                        id="form_receita_donor"
                      >
                        {doadores.map(d => (
                          <option key={d.id} value={d.id}>{d.name} ({d.category})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria de Receita</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                        id="form_receita_category"
                      >
                        <option value="Dízimo">Dízimo Ordinário</option>
                        <option value="Oferta Geral">Oferta Coletiva</option>
                        <option value="Doação Voluntária">Doação Extraordinária</option>
                        <option value="Ingresso Evento">Inscrições em Evento</option>
                        <option value="Bazar">Vendas de Bazar</option>
                        <option value="Alimentos">Criação de Fundos / Alimentos</option>
                        <option value="Outros">Outros</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Canal de Receita</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="block w-full px-2 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                        id="form_receita_method"
                      >
                        <option value="Pix">Pix instantâneo</option>
                        <option value="Dinheiro">Dinheiro vivo</option>
                        <option value="Cartão">Cartão (Débito/Crédito)</option>
                        <option value="Transferência">Trf (TED/DOC)</option>
                        <option value="Depósito">Depósito envelope</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Data da Entrada</label>
                      <input
                        type="date"
                        required
                        value={dateField}
                        onChange={(e) => setDateField(e.target.value)}
                        className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                        id="form_receita_date"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Status de Depósito</label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="block w-full px-2 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                        id="form_receita_status"
                      >
                        <option value="Confirmada">Confirmada (Conciliada)</option>
                        <option value="Pendente">Pendente de Comprovação</option>
                      </select>
                    </div>
                  </div>
                </>
              ) : (
                /* Expenses Inputs */
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria de Despesa</label>
                      <select
                        value={expenseCategory}
                        onChange={(e) => setExpenseCategory(e.target.value)}
                        className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                        id="form_despesa_category"
                      >
                        <option value="Aluguel e Serviços">Aluguel e Serviços de Campo</option>
                        <option value="Materiais de Consumo">Materiais de Consumo</option>
                        <option value="Equipamentos e Patrimônio">Equipamentos e Patrimônio</option>
                        <option value="Alimentação e Cozinha">Alimentação e Cozinha (Buffet)</option>
                        <option value="Infraestrutura e Obras">Infraestrutura e Manutenção</option>
                        <option value="Palestrantes/Convidados">Palestrantes e Convidados</option>
                        <option value="Material Didático/Impressão">Gráfica e Lixeiras</option>
                        <option value="Outros">Outras Despesas</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Status de Pagamento</label>
                      <select
                        value={expenseStatus}
                        onChange={(e) => setExpenseStatus(e.target.value)}
                        className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                        id="form_despesa_status"
                      >
                        <option value="Pendente">A pagar (Pendente)</option>
                        <option value="Paga">Paga (Liquidada)</option>
                        <option value="Atrasada">Atrasada</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Data de Vencimento *</label>
                      <input
                        type="date"
                        required
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                        id="form_despesa_due"
                      />
                    </div>

                    {expenseStatus === 'Paga' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Data de Pagamento</label>
                        <input
                          type="date"
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                          className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                          id="form_despesa_paydate"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Event Linkage (Common to both) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Evento Vinculado (Opcional)</label>
                <select
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  id="form_finance_event_select"
                >
                  <option value="NONE">Nenhum (Lançamento Corrente Geral)</option>
                  {eventos.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.title}</option>
                  ))}
                </select>
              </div>

              {/* Upload Receipts & Proof photos (Direct integration with Express Server uploads) */}
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-2">
                <label className="block text-xs font-semibold text-slate-700">Anexar Comprovante / Foto do Recibo</label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                    ref={fileInputRef}
                    id="receipt_file_uploader_node"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={fileUploading}
                    className="indigo-btn border border-dashed border-slate-300 hover:border-slate-400 bg-white p-3 rounded-lg flex items-center justify-center gap-2 cursor-pointer grow text-center text-xs font-semibold text-slate-600 hover:text-slate-800"
                  >
                    <Upload className="h-4 w-4" />
                    {fileUploading ? 'Subindo Comprovante...' : 'Selecionar Foto/PDF de Recibo'}
                  </button>

                  {uploadedFileUrl && (
                    <a
                      href={uploadedFileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-3 bg-teal-50 border border-teal-100 text-teal-700 rounded-lg text-xs font-bold leading-none flex items-center gap-1 shrink-0"
                    >
                      <Paperclip className="h-4 w-4" />
                      Anexado!
                    </a>
                  )}
                </div>
                {uploadedFileName && (
                  <p className="text-[10px] text-slate-400 text-right leading-none">Arq: {uploadedFileName}</p>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-sm shadow-sm font-semibold cursor-pointer"
                  id="form_finance_submit_btn"
                >
                  {editingEntry ? 'Salvar Alterações' : 'Registrar Entrada / Saída'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
