import React, { useState } from 'react';
import { 
  Search, 
  Package, 
  Boxes, 
  Plus, 
  Edit2, 
  Trash2, 
  Shield, 
  X, 
  AlertTriangle, 
  MapPin, 
  TrendingUp, 
  CheckCircle2, 
  Share2,
  Calendar
} from 'lucide-react';
import { DatabaseStore, ItemEstoque, DoacaoMaterial, User } from '../types';
import { formatDate, formatDateTime, formatCurrency } from '../utils';

interface PatrimonioManagerProps {
  db: DatabaseStore;
  currentUser: User;
  onDispatchAction: (actionType: 'CREATE' | 'UPDATE' | 'DELETE', entity: any, previousState?: any) => Promise<boolean>;
  onTriggerSync: () => void;
}

export default function PatrimonioManager({ db, currentUser, onDispatchAction, onTriggerSync }: PatrimonioManagerProps) {
  const { estoque, materiais, doadores, eventos } = db;
  
  // Administrators, Treasurers, AND Stockists can manage assets!
  const hasWriteAccess = currentUser.role === 'Administrador' || currentUser.role === 'Tesoureiro' || currentUser.role === 'Estoquista';

  // State
  const [activeSegment, setActiveSegment] = useState<'ESTOQUE' | 'DOACOES'>('ESTOQUE');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [editingStockItem, setEditingStockItem] = useState<ItemEstoque | null>(null);

  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
  const [editingMaterialEntry, setEditingMaterialEntry] = useState<DoacaoMaterial | null>(null);

  // Form Stock Fields
  const [stockName, setStockName] = useState('');
  const [stockCategory, setStockCategory] = useState('Alimentos');
  const [stockQuantity, setStockQuantity] = useState<number>(0);
  const [stockMinQty, setStockMinQty] = useState<number>(2);
  const [stockUnit, setStockUnit] = useState('un');
  const [stockLocation, setStockLocation] = useState('Salão Social');
  const [stockDesc, setStockDesc] = useState('');

  // Form Material Donation Fields
  const [matDonorId, setMatDonorId] = useState('d4'); // Default Anonimo
  const [matDesc, setMatDesc] = useState('');
  const [matCategory, setMatCategory] = useState<DoacaoMaterial['category']>('Alimentos');
  const [matQty, setMatQty] = useState<number>(1);
  const [matUnit, setMatUnit] = useState('un');
  const [matCondition, setMatCondition] = useState<DoacaoMaterial['condition']>('Novo');
  const [matLocation, setMatLocation] = useState('Sala de estoque');
  const [matStatus, setMatStatus] = useState<DoacaoMaterial['status']>('Em estoque');
  const [matEventId, setMatEventId] = useState('NONE');

  // Computed alerts
  const lowStockThresholdCount = estoque.filter(item => item.quantity <= item.minQuantity).length;

  const handleOpenStockAdd = () => {
    setEditingStockItem(null);
    setStockName('');
    setStockCategory('Alimentos');
    setStockQuantity(0);
    setStockMinQty(2);
    setStockUnit('un');
    setStockLocation('Sala de Assistência Social');
    setStockDesc('');
    setIsStockModalOpen(true);
  };

  const handleOpenStockEdit = (item: ItemEstoque) => {
    setEditingStockItem(item);
    setStockName(item.name);
    setStockCategory(item.category);
    setStockQuantity(item.quantity);
    setStockMinQty(item.minQuantity);
    setStockUnit(item.unit);
    setStockLocation(item.location);
    setStockDesc(item.description);
    setIsStockModalOpen(true);
  };

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasWriteAccess) return;

    if (!stockName.trim() || Number(stockQuantity) < 0) {
      alert('Preencha os campos obrigatórios com valores maiores ou iguais a zero.');
      return;
    }

    try {
      const payload: Partial<ItemEstoque> = {
        name: stockName,
        category: stockCategory,
        quantity: Number(stockQuantity),
        minQuantity: Number(stockMinQty),
        unit: stockUnit,
        location: stockLocation,
        description: stockDesc
      };

      if (editingStockItem) {
        payload.id = editingStockItem.id;
        await onDispatchAction('UPDATE', payload, editingStockItem);
      } else {
        await onDispatchAction('CREATE', payload);
      }

      setIsStockModalOpen(false);
      onTriggerSync();
    } catch (err) {
      alert('Erro ao gravar item de estoque.');
    }
  };

  const handleDeleteStock = async (item: ItemEstoque) => {
    if (!hasWriteAccess) return;
    if (confirm(`Tem certeza que deseja descarregar permanentemente o item "${item.name}" do estoque?`)) {
      try {
        await onDispatchAction('DELETE', item);
        onTriggerSync();
      } catch (err) {
        alert('Erro ao deletar item.');
      }
    }
  };

  // Material Donations Handlers
  const handleOpenMatAdd = () => {
    setEditingMaterialEntry(null);
    setMatDonorId('d4'); // Anonimo
    setMatDesc('');
    setMatCategory('Alimentos');
    setMatQty(1);
    setMatUnit('un');
    setMatCondition('Novo');
    setMatLocation('Sala de estoque');
    setMatStatus('Em estoque');
    setMatEventId('NONE');
    setIsMaterialModalOpen(true);
  };

  const handleOpenMatEdit = (m: DoacaoMaterial) => {
    setEditingMaterialEntry(m);
    setMatDonorId(m.donorId || 'd4');
    setMatDesc(m.description);
    setMatCategory(m.category);
    setMatQty(m.quantity);
    setMatUnit(m.unit);
    setMatCondition(m.condition);
    setMatLocation(m.location);
    setMatStatus(m.status);
    setMatEventId(m.eventId || 'NONE');
    setIsMaterialModalOpen(true);
  };

  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasWriteAccess) return;

    if (!matDesc.trim()) {
      alert('Insira uma descrição para a doação materiale.');
      return;
    }

    const linkedEvent = matEventId !== 'NONE' ? eventos.find(e => e.id === matEventId) : null;
    const donorObj = doadores.find(d => d.id === matDonorId) || { name: 'Doador Desconhecido' };

    try {
      const payload: Partial<DoacaoMaterial> = {
        donorId: matDonorId,
        donorName: donorObj.name,
        description: matDesc,
        category: matCategory,
        quantity: Number(matQty),
        unit: matUnit,
        condition: matCondition,
        date: new Date().toISOString().split('T')[0],
        location: matLocation,
        status: matStatus,
        eventId: matEventId === 'NONE' ? null : matEventId,
        eventTitle: linkedEvent ? linkedEvent.title : null,
        recordedBy: currentUser.email
      };

      if (editingMaterialEntry) {
        payload.id = editingMaterialEntry.id;
        payload.createdAt = editingMaterialEntry.createdAt;
        await onDispatchAction('UPDATE', payload, editingMaterialEntry);
      } else {
        await onDispatchAction('CREATE', payload);
      }

      setIsMaterialModalOpen(false);
      onTriggerSync();
    } catch (err) {
      alert('Erro ao salvar doação de material.');
    }
  };

  const handleDeleteMaterial = async (m: DoacaoMaterial) => {
    if (!hasWriteAccess) return;
    if (confirm(`Remover registro histórico de doação material de "${m.description}"?`)) {
      try {
        await onDispatchAction('DELETE', m);
        onTriggerSync();
      } catch (err) {
        alert('Erro ao excluir registro.');
      }
    }
  };

  // Lists filtering
  const filteredEstoque = estoque.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredMaterials = materiais.filter(m => 
    m.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.donorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6" id="assets_hub_wrapper">
      
      {/* Sub menu controls */}
      <div className="flex border-b border-slate-100" id="asset_segment_buttons">
        <button
          onClick={() => { setActiveSegment('ESTOQUE'); setSearchQuery(''); }}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${activeSegment === 'ESTOQUE' ? 'border-teal-600 text-teal-700 font-black' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          id="segment_view_stock"
        >
          <Boxes className="h-4 w-4" />
          Almoxarifado & Controle de Estoque
          {lowStockThresholdCount > 0 && (
            <span className="ml-1 px-1.5 py-0.2 bg-rose-500 text-white rounded-full text-[9px] font-mono animate-pulse">
              {lowStockThresholdCount}
            </span>
          )}
        </button>
        <button
          onClick={() => { setActiveSegment('DOACOES'); setSearchQuery(''); }}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${activeSegment === 'DOACOES' ? 'border-teal-600 text-teal-700 font-black' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          id="segment_view_giving"
        >
          <Package className="h-4 w-4" />
          Histórico de Doações de Materiais
        </button>
      </div>

      {/* Quick metrics header details */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center bg-white p-4 rounded-xl border border-slate-100 shadow-sm" id="assets_filter_row">
        
        {/* Search */}
        <div className="relative w-full md:max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            placeholder={activeSegment === 'ESTOQUE' ? 'Buscar item, almoxarifado, depósito...' : 'Buscar histórica doação, doador, material...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            id="assets_search_input"
          />
        </div>

        {/* Action Button */}
        <div>
          {hasWriteAccess ? (
            <button
              onClick={activeSegment === 'ESTOQUE' ? handleOpenStockAdd : handleOpenMatAdd}
              className="bg-teal-600 hover:bg-teal-700 text-white font-medium py-2 px-4 rounded-lg text-xs flex items-center justify-center gap-1.2 cursor-pointer shadow-sm"
              id="assets_add_trigger_btn"
            >
              <Plus className="h-4 w-4" />
              {activeSegment === 'ESTOQUE' ? 'Adicionar Item de Estoque' : 'Cadastrar Doação Material'}
            </button>
          ) : (
            <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
              <Shield className="h-3.5 w-3.5" />
              Leitura Protegida (Estoquista / Tesoureiro / Admin)
            </div>
          )}
        </div>

      </div>

      {/* Main tables rendering depending on active tab */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden" id="assets_table_grid_wrap">
        
        {activeSegment === 'ESTOQUE' ? (
          
          /* Table 1: Inventory stock list */
          filteredEstoque.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs flex flex-col items-center gap-1">
              <Boxes className="h-8 w-8 text-slate-300" />
              Nenhum insumo de estoque catalogado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                    <th className="p-4">Item do Almoxarifado</th>
                    <th className="p-4">Categoria</th>
                    <th className="p-4">Localização (Físico)</th>
                    <th className="p-4">Quantidade Atual</th>
                    <th className="p-4">Estoque Mínimo</th>
                    <th className="p-4">Última Modificação</th>
                    {hasWriteAccess && <th className="p-3 text-right">Controles</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs">
                  {filteredEstoque.map((item) => {
                    const isLowStock = item.quantity <= item.minQuantity;

                    return (
                      <tr key={item.id} className={`hover:bg-slate-50/50 transition-colors ${isLowStock ? 'bg-amber-50/20' : ''}`}>
                        <td className="p-4">
                          <div>
                            <span className="block font-bold text-slate-800 leading-tight">{item.name}</span>
                            <span className="block text-[10px] text-slate-400 truncate max-w-xs">{item.description || 'Sem descrição.'}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="font-semibold text-slate-700">{item.category}</span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-1 text-slate-600">
                            <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                            <span>{item.location}</span>
                          </div>
                        </td>
                        <td className="p-4 font-mono font-bold">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full ${isLowStock ? 'bg-amber-100 text-amber-800 font-black' : 'bg-slate-100 text-slate-700'}`}>
                            {isLowStock && <AlertTriangle className="h-3 w-3 text-amber-600" />}
                            {item.quantity} {item.unit}
                          </span>
                        </td>
                        <td className="p-4 font-mono text-slate-500">
                          {item.minQuantity} {item.unit}
                        </td>
                        <td className="p-4 space-y-0.5 text-slate-500 font-mono text-[10px]">
                          <span className="block">Por: {item.lastUpdatedBy}</span>
                          <span className="block text-slate-400">{formatDateTime(item.lastUpdated)}</span>
                        </td>
                        {hasWriteAccess && (
                          <td className="p-3 text-right">
                            <div className="inline-flex gap-2">
                              <button
                                onClick={() => handleOpenStockEdit(item)}
                                className="p-1 px-1.5 border border-slate-150 rounded text-slate-600 hover:text-teal-600 hover:border-teal-200 cursor-pointer bg-white"
                                id={`edit_stock_${item.id}`}
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteStock(item)}
                                className="p-1 px-1.5 border border-rose-150 rounded text-rose-600 hover:bg-rose-50 cursor-pointer bg-white"
                                id={`delete_stock_${item.id}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : (
          
          /* Table 2: Donation giving historical logs */
          filteredMaterials.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs flex flex-col items-center gap-1">
              <Package className="h-8 w-8 text-slate-300" />
              Nenhum histórico de doação material localizado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                    <th className="p-4">Doador / Data</th>
                    <th className="p-4">Descrição do Material</th>
                    <th className="p-4">Categoria</th>
                    <th className="p-4">Qtd / Conservação</th>
                    <th className="p-4">Destino / Local</th>
                    <th className="p-4">Status Atual</th>
                    <th>Vinc. Evento</th>
                    {hasWriteAccess && <th className="p-3 text-right">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs">
                  {filteredMaterials.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 space-y-0.5">
                        <strong className="block text-slate-800">{m.donorName}</strong>
                        <span className="block text-[10px] text-slate-400 font-mono">Data: {formatDate(m.date)}</span>
                      </td>
                      <td className="p-4 font-bold text-slate-700 leading-snug">
                        {m.description}
                      </td>
                      <td className="p-4 text-slate-600">{m.category}</td>
                      <td className="p-4 space-y-0.5">
                        <span className="block font-bold">{m.quantity} {m.unit}</span>
                        <span className="block text-[10px] text-slate-400 font-semibold italic">Estado: {m.condition}</span>
                      </td>
                      <td className="p-4 text-slate-600">
                        {m.location}
                      </td>
                      <td className="p-4">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[9px] font-bold ${m.status === 'Em estoque' ? 'bg-orange-50 text-orange-700' : m.status === 'Consumido' ? 'bg-slate-100 text-slate-600' : m.status === 'Distribuído' ? 'bg-teal-50 text-teal-700' : 'bg-indigo-50 text-indigo-700'}`}>
                          {m.status}
                        </span>
                      </td>
                      <td className="p-4 text-slate-500 max-w-[120px] truncate">{m.eventTitle || '-'}</td>
                      {hasWriteAccess && (
                        <td className="p-3 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              onClick={() => handleOpenMatEdit(m)}
                              className="p-1 px-1.5 border border-slate-150 rounded text-slate-600 hover:text-teal-600 hover:border-teal-200 cursor-pointer bg-white"
                              id={`edit_mat_${m.id}`}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteMaterial(m)}
                              className="p-1 px-1.5 border border-rose-150 rounded text-rose-600 hover:bg-rose-50 cursor-pointer bg-white"
                              id={`delete_mat_${m.id}`}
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
          )
        )}

      </div>

      {/* Dialog A: Inventory Item Editor Modal */}
      {isStockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4" id="assets_stock_editor_overlay">
          <div className="bg-white w-full max-w-lg rounded-xl shadow-xl overflow-hidden border border-slate-100">
            
            <div className="flex justify-between items-center bg-slate-50 px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800">
                {editingStockItem ? 'Editar Item do Estoque' : 'Cadastrar Novo Item de Almoxarifado'}
              </h3>
              <button onClick={() => setIsStockModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStock} className="p-6 space-y-4">
              
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome do Item *</label>
                <input
                  type="text"
                  required
                  value={stockName}
                  onChange={(e) => setStockName(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Nome do insumo ou ativo"
                  id="form_stock_name"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria de Item</label>
                  <select
                    value={stockCategory}
                    onChange={(e) => setStockCategory(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    id="form_stock_category"
                  >
                    <option value="Alimentos">Alimentos / Cestas Básicas</option>
                    <option value="Limpeza e Higiene">Limpeza e Higiene</option>
                    <option value="Material de Escritório">Contabilidade / Escritório</option>
                    <option value="Equipamentos e Eletrônicos">Eletrônicos (Palco, Som)</option>
                    <option value="Mobiliário">Mobiliário e Cadeiras</option>
                    <option value="Decoração e Flores">Ornamentos e Flores</option>
                    <option value="Utensílios de Cozinha">Utensílios de Copa</option>
                    <option value="Outros">Outras categorias</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Localização no Prédio</label>
                  <input
                    type="text"
                    required
                    value={stockLocation}
                    onChange={(e) => setStockLocation(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Ex: Armário da cozinha, Galpão A"
                    id="form_stock_location"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Quantidade atual *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={stockQuantity}
                    onChange={(e) => setStockQuantity(Number(e.target.value))}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                    id="form_stock_qty"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mínimo Alerta *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={stockMinQty}
                    onChange={(e) => setStockMinQty(Number(e.target.value))}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                    id="form_stock_min"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unidade</label>
                  <select
                    value={stockUnit}
                    onChange={(e) => setStockUnit(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                    id="form_stock_unit"
                  >
                    <option value="un">un (unidades)</option>
                    <option value="kg">kg (kilos)</option>
                    <option value="litros">litros</option>
                    <option value="caixas">caixas</option>
                    <option value="fardos">fardos</option>
                    <option value="pacotes">pacotes</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição</label>
                <textarea
                  value={stockDesc}
                  onChange={(e) => setStockDesc(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 h-20 resize-none"
                  placeholder="Informações adicionais do insumo..."
                  id="form_stock_desc"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsStockModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-sm shadow-sm font-semibold cursor-pointer"
                  id="form_stock_submit_btn"
                >
                  Efetuar Registro de Estoque
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Dialog B: Material Giving historical form dialogue */}
      {isMaterialModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4" id="assets_material_modal_overlay">
          <div className="bg-white w-full max-w-lg rounded-xl shadow-xl overflow-hidden border border-slate-100">
            
            <div className="flex justify-between items-center bg-slate-50 px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800">
                {editingMaterialEntry ? 'Editar Histórico de Doação Material' : 'Registrar Doação de Material'}
              </h3>
              <button onClick={() => setIsMaterialModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMaterial} className="p-6 space-y-4">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Donor dropdown */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Família / Doador Vinculado</label>
                  <select
                    value={matDonorId}
                    onChange={(e) => setMatDonorId(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    id="form_mat_donor"
                  >
                    {doadores.map(d => (
                      <option key={d.id} value={d.id}>{d.name} ({d.category})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria de Material</label>
                  <select
                    value={matCategory}
                    onChange={(e) => setMatCategory(e.target.value as any)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    id="form_mat_category"
                  >
                    <option value="Alimentos">Alimentos / Cestas Básicas</option>
                    <option value="Limpeza e Higiene">Limpeza e Higiene</option>
                    <option value="Material de Escritório">Secretaria / Escritório</option>
                    <option value="Equipamentos e Eletrônicos">Som, Microfones e Eletrônicos</option>
                    <option value="Mobiliário">Mobiliário e Cadeiras</option>
                    <option value="Decoração e Flores">Decorações de Salão</option>
                    <option value="Utensílios de Cozinha">Utensílios e Louças</option>
                    <option value="Brindes e Lembrancinhas">Brindes de Encontros</option>
                    <option value="Outros">Outras categorias</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição Detalhada do Material *</label>
                <input
                  type="text"
                  required
                  value={matDesc}
                  onChange={(e) => setMatDesc(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Ex: Projetor de slides Epson funcionando perfeitamente"
                  id="form_mat_description"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Quantidade doações *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={matQty}
                    onChange={(e) => setMatQty(Number(e.target.value))}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                    id="form_mat_quantity"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unidade operacional</label>
                  <select
                    value={matUnit}
                    onChange={(e) => setMatUnit(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                    id="form_mat_unit"
                  >
                    <option value="un">un (unidades)</option>
                    <option value="kg">kg (kilos)</option>
                    <option value="litros">litros</option>
                    <option value="caixas">caixas</option>
                    <option value="fardos">fardos</option>
                    <option value="pacotes">pacotes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Estado de Conservação</label>
                  <select
                    value={matCondition}
                    onChange={(e) => setMatCondition(e.target.value as any)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    id="form_mat_condition"
                  >
                    <option value="Novo">Novo na Caixa</option>
                    <option value="Bom estado">Bom estado de conservação</option>
                    <option value="Regular">Regular / Usado</option>
                    <option value="Não aplicável">Não aplicável</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Destinação / Armazenamento</label>
                  <input
                    type="text"
                    required
                    value={matLocation}
                    onChange={(e) => setMatLocation(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Ex: Copa social da capela"
                    id="form_mat_location"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Situação de Escoamento</label>
                  <select
                    value={matStatus}
                    onChange={(e) => setMatStatus(e.target.value as any)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    id="form_mat_status"
                  >
                    <option value="Em estoque">Em estoque (Carregar Almoxarifado Automático)</option>
                    <option value="Consumido">Consumido (Alimentos preparados)</option>
                    <option value="Distribuído">Distribuído (Doado a necessitados)</option>
                    <option value="Integrado ao Patrimônio">Integrado ao Patrimônio da Igreja</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vincular a Evento Específico (Opcional)</label>
                <select
                  value={matEventId || 'NONE'}
                  onChange={(e) => setMatEventId(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  id="form_mat_event_select"
                >
                  <option value="NONE">Nenhum (Ministério Geral)</option>
                  {eventos.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.title}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsMaterialModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-sm shadow-sm font-semibold cursor-pointer"
                  id="form_material_submit_btn"
                >
                  Confirmar Doação de Material
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
