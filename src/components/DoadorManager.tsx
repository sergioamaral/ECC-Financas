import React, { useState } from 'react';
import { Search, UserPlus, Edit2, Trash2, Shield, HeartHandshake, Check, X, Filter } from 'lucide-react';
import { DatabaseStore, Doador, User } from '../types';

interface DoadorManagerProps {
  db: DatabaseStore;
  currentUser: User;
  onDispatchAction: (actionType: 'CREATE' | 'UPDATE' | 'DELETE', entity: any, previousState?: any) => Promise<boolean>;
}

export default function DoadorManager({ db, currentUser, onDispatchAction }: DoadorManagerProps) {
  const { doadores } = db;
  const isAuthorized = currentUser.role === 'Administrador' || currentUser.role === 'Tesoureiro';

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('TODOS');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDoador, setEditingDoador] = useState<Doador | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [document, setDocument] = useState('');
  const [category, setCategory] = useState<Doador['category']>('Membro');
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Filter donor list
  const filteredDoadores = doadores.filter(d => {
    const matchesSearch = 
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.document.includes(searchQuery) ||
      d.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.phone.includes(searchQuery);

    const matchesCategory = selectedCategory === 'TODOS' || d.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const openAddModal = () => {
    setEditingDoador(null);
    setName('');
    setEmail('');
    setPhone('');
    setDocument('');
    setCategory('Membro');
    setModalError('');
    setIsModalOpen(true);
  };

  const openEditModal = (d: Doador) => {
    setEditingDoador(d);
    setName(d.name);
    setEmail(d.email);
    setPhone(d.phone);
    setDocument(d.document);
    setCategory(d.category);
    setModalError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');

    if (!isAuthorized) {
      setModalError('Você não possui permissão para gerenciar cadastros de doadores.');
      return;
    }

    if (!name.trim()) {
      setModalError('O nome do doador é obrigatório.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingDoador) {
        const payload: Doador = {
          ...editingDoador,
          name,
          email,
          phone,
          document,
          category
        };
        await onDispatchAction('UPDATE', payload, editingDoador);
      } else {
        const payload = {
          name,
          email,
          phone,
          document,
          category
        };
        await onDispatchAction('CREATE', payload);
      }
      setIsModalOpen(false);
    } catch (err) {
      setModalError('Erro de processamento no servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (d: Doador) => {
    if (!isAuthorized) {
      alert('Você não tem permissão para remover cadastros.');
      return;
    }
    
    if (confirm(`Tem certeza que deseja excluir o cadastro do doador "${d.name}"?`)) {
      try {
        await onDispatchAction('DELETE', d);
      } catch (err) {
        alert('Falha ao excluir doador.');
      }
    }
  };

  return (
    <div className="space-y-6" id="donor_manager_root">
      
      {/* Top action header and search bar panel */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
        
        {/* Dynamic Search Box */}
        <div className="relative w-full md:max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 hover:border-slate-300"
            placeholder="Pesquisar por nome, CPF/CNPJ, telefone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            id="donor_search_input"
          />
        </div>

        {/* Create Trigger - Disabled if user lacks write rights */}
        <div className="flex w-full md:w-auto gap-2">
          {isAuthorized ? (
            <button
              onClick={openAddModal}
              className="w-full md:w-auto bg-teal-600 hover:bg-teal-700 text-white font-medium py-2 px-4 rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              id="donor_create_button"
            >
              <UserPlus className="h-4 w-4" />
              Cadastrar Novo Doador
            </button>
          ) : (
            <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
              <Shield className="h-3 w-3" />
              Visualização para Consulta
            </div>
          )}
        </div>

      </div>

      {/* Category Horizontal filter trail */}
      <div className="flex gap-2 pb-2 overflow-x-auto select-none" id="donor_category_filters">
        {['TODOS', 'Membro', 'Frequenta', 'Parceiro', 'Empresa', 'Anônimo', 'Outros'].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${selectedCategory === cat ? 'bg-teal-50 text-teal-700 border-teal-200 font-bold' : 'bg-white border-slate-100 hover:bg-slate-50 text-slate-600'}`}
            id={`donor_cat_filter_${cat}`}
          >
            {cat === 'TODOS' ? 'Todos os Doadores' : cat}
          </button>
        ))}
      </div>

      {/* Donors Table Display card */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden" id="donor_table_wrap">
        {filteredDoadores.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs flex flex-col items-center gap-2">
            <HeartHandshake className="h-10 w-10 text-slate-300" />
            Nenhum doador cadastrado atende aos filtros de pesquisa atuais.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                  <th className="p-4">Nome completo / Razão Social</th>
                  <th className="p-4">Categoria</th>
                  <th className="p-4">Documento (CPF/CNPJ)</th>
                  <th className="p-4">Contato (Tel / E-mail)</th>
                  {isAuthorized && <th className="p-4 text-right">Controles</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs">
                {filteredDoadores.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-bold text-slate-800 flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center font-black text-slate-600">
                        {d.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <span className="block">{d.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">ID: {d.id.substring(0, 8)}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${d.category === 'Membro' ? 'bg-orange-50 text-orange-700' : d.category === 'Empresa' ? 'bg-indigo-50 text-indigo-700' : d.category === 'Parceiro' ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-600'}`}>
                        {d.category}
                      </span>
                    </td>
                    <td className="p-4 font-mono text-slate-600">
                      {d.document ? d.document : 'Não informado'}
                    </td>
                    <td className="p-4 space-y-0.5">
                      <span className="block text-slate-700">{d.phone || '-'}</span>
                      <span className="block text-[10px] text-slate-400 font-mono lowercase">{d.email || '-'}</span>
                    </td>
                    {isAuthorized && (
                      <td className="p-4 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            onClick={() => openEditModal(d)}
                            className="p-1 px-1.5 border border-slate-150 rounded text-slate-600 hover:text-teal-600 hover:border-teal-200 transition-colors cursor-pointer bg-white"
                            id={`button_edit_donor_${d.id}`}
                            title="Editar doador"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(d)}
                            className="p-1 px-1.5 border border-rose-100 rounded text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer bg-white"
                            id={`button_delete_donor_${d.id}`}
                            title="Excluir doador"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Editor Modal Overlay for creating/editing */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4" id="donor_editor_modal_backdrop">
          <div className="bg-white w-full max-w-lg rounded-xl shadow-xl overflow-hidden border border-slate-100" id="donor_editor_body">
            
            <div className="flex justify-between items-center bg-slate-50 px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800">
                {editingDoador ? 'Editar Cadastro de Doador' : 'Cadastrar Novo Doador Eclesiástico'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError && (
              <div className="bg-rose-50 border-b border-rose-100 p-4 text-xs text-rose-700 font-medium">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSave} className="p-6 space-y-4">
              
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome Completo / Razão Social *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Nome do doador"
                  id="form_donor_name_input"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Documento (CPF / CNPJ)</label>
                  <input
                    type="text"
                    value={document}
                    onChange={(e) => setDocument(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="000.000.000-00"
                    id="form_donor_doc_input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria de Vinculação</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Doador['category'])}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    id="form_donor_cat_select"
                  >
                    <option value="Membro">Membro da Igreja</option>
                    <option value="Frequenta">Frequenta / Visitante</option>
                    <option value="Parceiro">Parceiro Financeiro</option>
                    <option value="Empresa">Pessoa Jurídica (Empresa)</option>
                    <option value="Anônimo">Venda/Doação Anônima</option>
                    <option value="Outros">Outras categorias</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone Celular</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="(00) 90000-0000"
                    id="form_donor_phone_input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="exemplo@fiel.com"
                    id="form_donor_email_input"
                  />
                </div>
              </div>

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
                  disabled={submitting}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-sm shadow-sm font-semibold cursor-pointer"
                  id="form_donor_submit"
                >
                  {submitting ? 'Salvando...' : 'Confirmar e Salvar'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
