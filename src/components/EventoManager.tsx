import React, { useState } from 'react';
import { Search, Calendar, Edit2, Trash2, Shield, AlertCircle, X, CheckSquare, Target } from 'lucide-react';
import { DatabaseStore, Evento, User } from '../types';
import { formatCurrency, formatDate } from '../utils';

interface EventoManagerProps {
  db: DatabaseStore;
  currentUser: User;
  onDispatchAction: (actionType: 'CREATE' | 'UPDATE' | 'DELETE', entity: any, previousState?: any) => Promise<boolean>;
}

export default function EventoManager({ db, currentUser, onDispatchAction }: EventoManagerProps) {
  const { eventos, receitas } = db;
  // Tesoureiros can register/edit events but CANNOT delete them. Only Administrator can write fully
  const canDelete = currentUser.role === 'Administrador';
  const canWrite = currentUser.role === 'Administrador' || currentUser.role === 'Tesoureiro';

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvento, setEditingEvento] = useState<Evento | null>(null);
  
  // Fields Form
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<Evento['status']>('Planejado');
  const [budget, setBudget] = useState<number>(0);
  const [targetAmount, setTargetAmount] = useState<number>(0);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredEventos = eventos.filter(ev => 
    ev.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    ev.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openAddModal = () => {
    setEditingEvento(null);
    setTitle('');
    setDate('');
    setDescription('');
    setStatus('Planejado');
    setBudget(0);
    setTargetAmount(0);
    setModalError('');
    setIsModalOpen(true);
  };

  const openEditModal = (ev: Evento) => {
    setEditingEvento(ev);
    setTitle(ev.title);
    setDate(ev.date);
    setDescription(ev.description);
    setStatus(ev.status);
    setBudget(ev.budget);
    setTargetAmount(ev.targetAmount);
    setModalError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');

    if (!canWrite) {
      setModalError('Seu nível de acesso não permite gerenciar eventos.');
      return;
    }

    if (!title.trim() || !date) {
      setModalError('Os campos título e data são obrigatórios.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingEvento) {
        const payload: Evento = {
          ...editingEvento,
          title,
          date,
          description,
          status,
          budget: Number(budget) || 0,
          targetAmount: Number(targetAmount) || 0
        };
        await onDispatchAction('UPDATE', payload, editingEvento);
      } else {
        const payload = {
          title,
          date,
          description,
          status,
          budget: Number(budget) || 0,
          targetAmount: Number(targetAmount) || 0
        };
        await onDispatchAction('CREATE', payload);
      }
      setIsModalOpen(false);
    } catch (err) {
      setModalError('Erro de comunicação com o servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (ev: Evento) => {
    if (!canDelete) {
      alert('Somente Administradores podem excluir permanentemente eventos.');
      return;
    }

    if (confirm(`Atenção: Excluir o evento "${ev.title}" desvinculará todas as receitas e despesas associadas a ele. Deseja prosseguir?`)) {
      try {
        await onDispatchAction('DELETE', ev);
      } catch (err) {
        alert('Erro ao excluir o evento.');
      }
    }
  };

  return (
    <div className="space-y-6" id="event_manager_root">

      {/* Top Search bar action panel */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
        
        <div className="relative w-full md:max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 hover:border-slate-300"
            placeholder="Pesquisar evento, retiro ou jantar..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            id="event_search_input"
          />
        </div>

        <div>
          {canWrite ? (
            <button
              onClick={openAddModal}
              className="w-full md:w-auto bg-teal-600 hover:bg-teal-700 text-white font-medium py-2 px-4 rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              id="event_create_button"
            >
              <Calendar className="h-4 w-4" />
              Agendar Novo Evento
            </button>
          ) : (
            <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
              <Shield className="h-3 w-3" />
              Nível {currentUser.role}: Apenas Leitura
            </div>
          )}
        </div>

      </div>

      {/* Grid of Events Cards and Goal Visualizers */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6" id="event_grid_cards">
        {filteredEventos.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-3 text-center py-12 text-slate-400 text-xs flex flex-col items-center gap-2 bg-white rounded-xl border border-dashed border-slate-200">
            <Target className="h-10 w-10 text-slate-300" />
            Nenhum evento registrado atende aos filtros atuais.
          </div>
        ) : (
          filteredEventos.map((ev) => {
            // Count total finances of this event
            const eventRevenues = receitas
              .filter(r => r.eventId === ev.id && r.status === 'Confirmada')
              .reduce((sum, r) => sum + r.amount, 0);

            const progressPercent = Math.min((eventRevenues / (ev.targetAmount || 1)) * 100, 100);

            return (
              <div key={ev.id} className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative" id={`event_card_${ev.id}`}>
                
                {/* Status dot indicator */}
                <div className="flex justify-between items-start mb-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${ev.status === 'Ativo' ? 'bg-teal-50 text-teal-700 border border-teal-100' : ev.status === 'Concluido' ? 'bg-slate-100 text-slate-600' : ev.status === 'Cancelado' ? 'bg-rose-50 text-rose-700' : 'bg-orange-50 text-orange-700'}`}>
                    ⏰ {ev.status}
                  </span>
                  
                  <span className="text-[10px] font-mono text-slate-400 font-bold">
                    📅 {formatDate(ev.date)}
                  </span>
                </div>

                <div className="space-y-1 mb-4 flex-1">
                  <h4 className="font-bold text-slate-800 text-sm leading-snug">{ev.title}</h4>
                  <p className="text-xs text-slate-500 line-clamp-2 h-8">{ev.description || 'Sem descrição cadastrada.'}</p>
                </div>

                {/* Progress metrics and indicator */}
                <div className="space-y-2 border-t border-slate-50 pt-3 mb-4">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-semibold flex items-center gap-1">
                      <Target className="h-3 w-3 text-teal-600" />
                      Arrecadação Meta:
                    </span>
                    <span className="font-mono font-bold text-slate-800">{formatCurrency(eventRevenues)} / {formatCurrency(ev.targetAmount)}</span>
                  </div>

                  {/* High Quality Progress Indicator */}
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
                    <div 
                      style={{ width: `${progressPercent}%` }} 
                      className={`h-full transition-all duration-300 ${progressPercent >= 100 ? 'bg-teal-600' : progressPercent >= 50 ? 'bg-teal-400' : 'bg-amber-400'}`}
                    ></div>
                  </div>

                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Atingido: {progressPercent.toFixed(0)}%</span>
                    <span>Orçamento Limite: <strong className="text-slate-600">{formatCurrency(ev.budget)}</strong></span>
                  </div>
                </div>

                {/* Event operations bar */}
                <div className="flex justify-between items-center border-t border-slate-50 pt-3">
                  <span className="text-[9px] font-mono text-slate-400">Registrado em: {formatDate(new Date(ev.createdAt).toISOString().split('T')[0])}</span>
                  
                  {canWrite && (
                    <div className="inline-flex gap-2">
                      <button
                        onClick={() => openEditModal(ev)}
                        className="p-1.5 px-2 border border-slate-150 rounded text-slate-600 hover:text-teal-600 hover:border-teal-200 transition-colors cursor-pointer bg-white"
                        id={`event_edit_button_${ev.id}`}
                      >
                        <Edit2 className="h-3 w-3" />
                      </button>
                      
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(ev)}
                          className="p-1.5 px-2 border border-rose-100 rounded text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer bg-white"
                          id={`event_delete_button_${ev.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

              </div>
            );
          })
        )}
      </div>

      {/* Editor Modal for creating/updating a Church Event */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4" id="event_editor_backdrop">
          <div className="bg-white w-full max-w-lg rounded-xl shadow-xl overflow-hidden border border-slate-100">
            
            <div className="flex justify-between items-center bg-slate-50 px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800">
                {editingEvento ? 'Editar Agendamento de Evento' : 'Agendar Novo Evento de Casais'}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Título do Evento *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Ex: Encontro de Casais Recanto Verde 2026"
                  id="form_event_title_input"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Data Agendada *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    id="form_event_date_input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status do Fluxo</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as Evento['status'])}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    id="form_event_status_select"
                  >
                    <option value="Planejado">Planejado (Não iniciado)</option>
                    <option value="Ativo">Ativo (Aceitando inscrições)</option>
                    <option value="Concluido">Concluido (Realizado)</option>
                    <option value="Cancelado">Cancelado</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Orçamento Limite de Despesas (R$)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={budget || ''}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Ex: 5000.00"
                    id="form_event_budget_input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Meta de Arrecadação Financeira (R$)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={targetAmount || ''}
                    onChange={(e) => setTargetAmount(Number(e.target.value))}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Ex: 9500.00"
                    id="form_event_target_input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Anotações / Descrição detalhada</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 h-24 resize-none"
                  placeholder="Informações adicionais como endereço de sítio, preletor convidado..."
                  id="form_event_desc_input"
                />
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
                  id="form_event_submit_btn"
                >
                  {submitting ? 'Gravando...' : 'Confirmar e Salvar'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
