import React, { useState } from 'react';
import { Search, ShieldAlert, Clock, RefreshCw, Eye, X, BookOpen } from 'lucide-react';
import { DatabaseStore, AuditLog } from '../types';
import { formatDateTime } from '../utils';

interface AuditTrailProps {
  db: DatabaseStore;
  onRefresh: () => void;
}

export default function AuditTrail({ db, onRefresh }: AuditTrailProps) {
  const { auditLogs } = db;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAction, setSelectedAction] = useState<string>('ALL');

  // Inspector Modal state
  const [inspectingLog, setInspectingLog] = useState<AuditLog | null>(null);

  const filteredLogs = auditLogs.filter(log => {
    const matchesSearch = 
      log.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.detailsName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.entityType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.entityId.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesAction = selectedAction === 'ALL' || log.actionType === selectedAction;

    return matchesSearch && matchesAction;
  });

  const triggerInspect = (log: AuditLog) => {
    setInspectingLog(log);
  };

  // Safe formatting parsing for states comparisons
  const renderJSONState = (jsonStr: string) => {
    try {
      if (!jsonStr || jsonStr === '{}') return <span className="text-slate-400 italic">Vazio ou Inexistente</span>;
      const parsed = JSON.parse(jsonStr);
      return (
        <pre className="text-[10px] text-slate-600 font-mono bg-slate-50 p-3 rounded-lg border border-slate-150 overflow-x-auto max-h-48 leading-relaxed">
          {JSON.stringify(parsed, null, 2)}
        </pre>
      );
    } catch (e) {
      return <span className="text-rose-500 font-bold font-mono">Erro ao interpretar JSON</span>;
    }
  };

  return (
    <div className="space-y-6" id="audit_vault_root">
      
      {/* Search Header card with reload button */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center bg-white p-4 rounded-xl border border-slate-100 shadow-sm" id="audit_top_control">
        
        <div className="flex flex-col sm:flex-row gap-3 w-full md:max-w-xl">
          {/* Advanced Search query */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              placeholder="Pesquisar por operador, transação, ID da entidade..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              id="audit_trail_text_search"
            />
          </div>

          {/* Action Filter Selector */}
          <select
            value={selectedAction}
            onChange={(e) => setSelectedAction(e.target.value)}
            className="px-3 py-2 border border-slate-200 bg-white rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold"
            id="audit_action_filter_combo"
          >
            <option value="ALL">Todas as Ações</option>
            <option value="CREATE">CREATE (Criações)</option>
            <option value="UPDATE">UPDATE (Alterações)</option>
            <option value="DELETE">DELETE (Exclusões)</option>
            <option value="LOGIN">LOGIN (Acessos)</option>
          </select>
        </div>

        {/* Refresh button */}
        <button
          onClick={onRefresh}
          className="w-full md:w-auto inline-flex justify-center items-center gap-1.5 border border-slate-200 hover:bg-slate-50 font-bold px-3 py-2 rounded-lg text-xs text-slate-700 bg-white cursor-pointer select-none"
        >
          <RefreshCw className="h-4 w-4" />
          Atualizar Logs
        </button>

      </div>

      {/* Audit List Paper display */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden" id="audit_table_card">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs flex flex-col items-center gap-1">
            <ShieldAlert className="h-10 w-10 text-slate-300" />
            Nenhuma atividade auditada atende aos parâmetros solicitados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <th className="p-4">Carimbo de Data/Hora (Real-time)</th>
                  <th className="p-4">Operador da Conta</th>
                  <th className="p-4">Tipo Primitivo</th>
                  <th className="p-4">Detalhes da Transação</th>
                  <th className="p-4">Tipo Entidade</th>
                  <th className="p-4 text-center">Inspecionar Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs text-slate-600 font-mono">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-semibold text-slate-700 font-mono text-[11px] whitespace-nowrap">
                      {formatDateTime(log.timestamp)}
                    </td>
                    <td className="p-4 text-slate-800">
                      <div className="space-y-0.5 font-sans">
                        <span className="block font-bold mb-0.2">{log.userName}</span>
                        <span className="inline-block px-1.5 py-0.2 bg-slate-100 text-slate-600 text-[9px] font-bold rounded-sm font-mono">
                          {log.userRole}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`inline-block px-2.5 py-0.5 font-black rounded-full font-mono text-[9px] ${log.actionType === 'CREATE' ? 'bg-teal-50 text-teal-700' : log.actionType === 'DELETE' ? 'bg-rose-50 text-rose-700' : log.actionType === 'UPDATE' ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                        {log.actionType}
                      </span>
                    </td>
                    <td className="p-4 font-sans text-slate-800 font-semibold max-w-sm truncate leading-snug">
                      {log.detailsName}
                    </td>
                    <td className="p-4">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{log.entityType}</span>
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => triggerInspect(log)}
                        className="p-1 px-2 border border-slate-150 text-slate-600 hover:text-teal-600 hover:border-teal-200 transition-colors bg-white rounded cursor-pointer leading-none flex items-center justify-center gap-1 mx-auto font-sans font-bold text-[10px]"
                        id={`btn_inspect_log_${log.id}`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspecionar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Advanced Double JSON Inspector Drawer Modal */}
      {inspectingLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4" id="log_inspector_backdrop">
          <div className="bg-white w-full max-w-2xl rounded-xl shadow-xl overflow-hidden border border-slate-100">
            
            <div className="flex justify-between items-center bg-slate-50 px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 font-sans">
                <BookOpen className="h-4 w-4 text-teal-600 animate-pulse" />
                Auditoría Forense: Inspetor de Alterações
              </h3>
              <button onClick={() => setInspectingLog(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 font-sans">
              
              {/* Log meta header info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-150 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold leading-none">Operador</span>
                  <span className="font-bold text-slate-800 mt-1 block">{inspectingLog.userName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold leading-none">Nivel</span>
                  <span className="font-bold text-slate-800 mt-1 block font-mono">{inspectingLog.userRole}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold leading-none">Entidade Afetada</span>
                  <span className="font-bold text-slate-800 mt-1 block font-mono text-[10px]">{inspectingLog.entityType}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold leading-none">ID Registro</span>
                  <span className="font-bold text-slate-600 mt-1 block font-mono text-[9px] truncate" title={inspectingLog.entityId}>{inspectingLog.entityId}</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-slate-500 font-bold text-xs block font-sans">Ação de Controle Realizada:</span>
                <p className="bg-teal-50 border border-teal-100 p-3 rounded-lg text-teal-900 font-bold text-xs font-sans leading-relaxed">
                  {inspectingLog.detailsName}
                </p>
              </div>

              {/* Comparative state diff grids */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-1.5">Estado Anterior (JSON)</span>
                  {renderJSONState(inspectingLog.previousState)}
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-1.5">Estado Atualizado (JSON)</span>
                  {renderJSONState(inspectingLog.newState)}
                </div>
              </div>

              {/* Close controls */}
              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setInspectingLog(null)}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm hover:bg-slate-800 cursor-pointer font-bold select-none"
                >
                  Fechar Inspetor
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
