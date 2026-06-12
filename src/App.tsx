import React, { useState, useEffect, useRef } from 'react';
import { 
  Church, 
  LayoutDashboard, 
  Users, 
  Calendar, 
  TrendingUp, 
  Package, 
  FileText, 
  ShieldAlert, 
  LogOut, 
  Bell, 
  Menu, 
  X, 
  Globe, 
  CheckCircle2, 
  Search,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';

import { DatabaseStore, User, Evento } from './types';
import LoginPage from './components/LoginPage';
import DashboardOverview from './components/DashboardOverview';
import DoadorManager from './components/DoadorManager';
import EventoManager from './components/EventoManager';
import FinanceiroManager from './components/FinanceiroManager';
import PatrimonioManager from './components/PatrimonioManager';
import RelatoriosManager from './components/RelatoriosManager';
import AuditTrail from './components/AuditTrail';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('Painel');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Database store
  const [db, setDb] = useState<DatabaseStore | null>(null);
  const [lastSyncTimestamp, setLastSyncTimestamp] = useState<number>(0);
  const [connected, setConnected] = useState<boolean>(true);

  // Background daemon checks reference
  const syncIntervalRef = useRef<any>(null);

  // Load database on login success
  const fetchCompleteDatabase = async () => {
    try {
      const res = await fetch('/api/db');
      if (res.ok) {
        const data: DatabaseStore = await res.json();
        setDb(data);
        setLastSyncTimestamp(data.lastUpdated);
        setConnected(true);
      }
    } catch (err) {
      console.error('Error on init db download.', err);
      setConnected(false);
    }
  };

  // Real-time synchronization loop daemon (Polls server for changes every 2.2 seconds)
  useEffect(() => {
    if (!currentUser) {
      if (syncIntervalRef.current) clearInterval(syncIntervalRef.current);
      return;
    }

    // Initial load
    fetchCompleteDatabase();

    // Start background sync interval
    syncIntervalRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/sync-check?lastTimestamp=${lastSyncTimestamp}`);
        if (res.ok) {
          const syncInfo = await res.json();
          if (syncInfo.updated) {
            setDb(syncInfo.db);
            setLastSyncTimestamp(syncInfo.timestamp);
          }
          setConnected(true);
        }
      } catch (err) {
        console.error('Real-time sync connection loss.', err);
        setConnected(false); // Update connectivity status visually
      }
    }, 2200);

    return () => {
      if (syncIntervalRef.current) clearInterval(syncIntervalRef.current);
    };
  }, [currentUser, lastSyncTimestamp]);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setActiveTab('Painel');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setDb(null);
    setLastSyncTimestamp(0);
  };

  // Central Audited Action Dispatcher (Submits writes to Express with role permission gates)
  const dispatchAction = async (
    actionType: 'CREATE' | 'UPDATE' | 'DELETE',
    entity: any,
    previousState = {}
  ): Promise<boolean> => {
    if (!currentUser) return false;

    // Map tab/page context to target entity types
    let entityType: 'DOADOR' | 'EVENTO' | 'RECEITA' | 'DOACAO_MATERIAL' | 'ESTOQUE' | 'DESPESA' | 'AUTH' = 'RECEITA';
    if (activeTab === 'Doadores') entityType = 'DOADOR';
    else if (activeTab === 'Eventos') entityType = 'EVENTO';
    else if (activeTab === 'Financeiro') {
      entityType = entity.dueDate !== undefined ? 'DESPESA' : 'RECEITA';
    } else if (activeTab === 'Estoque/Materiais') {
      entityType = entity.minQuantity !== undefined ? 'ESTOQUE' : 'DOACAO_MATERIAL';
    }

    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: currentUser,
          action: actionType,
          entityType,
          entity,
          prevEntity: previousState
        })
      });

      if (res.ok) {
        const result = await res.json();
        if (result.success) {
          // Immediately update memory db and sync stamp to prevent UI lag
          setDb(result.db);
          setLastSyncTimestamp(result.db.lastUpdated);
          return true;
        }
      } else {
        const errorJson = await res.json();
        alert(errorJson.error || 'Ação rejeitada por regras de auditoria ou permissões do servidor.');
      }
    } catch (err) {
      console.error('Action execution failed.', err);
      alert('Falha na conexão com o servidor.');
    }
    return false;
  };

  // Navigation action
  const handleTabNavigate = (tabName: string) => {
    setActiveTab(tabName);
    setIsMobileMenuOpen(false);
  };

  // Login protection
  if (!currentUser) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  // Loading state
  if (!db) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center" id="loading_screen">
        <Church className="h-10 w-10 text-teal-600 animate-bounce mb-2" />
        <p className="text-slate-500 font-bold text-xs">Conectando ao banco de dados...</p>
      </div>
    );
  }

  // Count low stock to show notification header alert
  const lowStockThresholdCount = db.estoque.filter(item => item.quantity <= item.minQuantity).length;

  // Responsive Sidebar Menu config
  const navItems = [
    { name: 'Painel', icon: LayoutDashboard },
    { name: 'Doadores', icon: Users },
    { name: 'Eventos', icon: Calendar },
    { name: 'Financeiro', icon: TrendingUp },
    { name: 'Estoque/Materiais', icon: Package },
    { name: 'Relatórios', icon: FileText },
    { name: 'Auditoria', icon: ShieldAlert }
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans" id="app_frame">
      
      {/* Top navbar strip */}
      <header className="bg-white border-b border-slate-100 h-16 shrink-0 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-40 shadow-xs" id="main_header">
        
        {/* Logo and Menu Trigger */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-1 px-1.5 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 md:hidden cursor-pointer"
            id="mobile_menu_trigger"
          >
            <Menu className="h-5 w-5" />
          </button>
          
          <div className="flex items-center gap-2 select-none">
            <div className="h-10 w-10 bg-teal-600 border border-teal-500 text-white flex items-center justify-center rounded-lg shadow-sm">
              <Church className="h-5 w-5" />
            </div>
            <div>
              <span className="block font-black text-slate-800 tracking-tight leading-none text-sm">Casal Finanças</span>
              <span className="block text-[10px] text-teal-600 font-bold mt-0.5 leading-none">Igreja Eclesiástica</span>
            </div>
          </div>
        </div>

        {/* Sync quality / Connected operator strip */}
        <div className="flex items-center gap-4">
          
          {/* Connection status indicator */}
          <div className="hidden md:flex items-center gap-1.5 text-[10px] font-mono select-none">
            <span className={`h-2.5 w-2.5 rounded-full ${connected ? 'bg-teal-500 animate-pulse' : 'bg-red-500'}`}></span>
            <span className={`font-bold ${connected ? 'text-teal-600' : 'text-red-600'}`}>
              {connected ? 'REAL-TIME SYNC ATIVO' : 'CONEXÃO RECONECTANDO...'}
            </span>
          </div>

          {/* User profile capsule widget */}
          <div className="flex items-center gap-3 bg-slate-50 p-1.5 pr-3 pl-2.5 rounded-full border border-slate-150">
            <div className="h-7 w-7 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs font-serif shadow-sm select-none">
              {currentUser.name.substring(0, 1).toUpperCase()}
            </div>
            
            <div className="text-left leading-tight hidden lg:block select-none">
              <span className="block font-bold text-[11px] text-slate-800 truncate max-w-[120px]">{currentUser.name}</span>
              <span className={`inline-block text-[9px] font-black rounded-sm font-mono mt-0.5 px-1 py-0.2 ${currentUser.role === 'Administrador' ? 'bg-red-50 text-red-700' : currentUser.role === 'Tesoureiro' ? 'bg-purple-50 text-purple-700' : currentUser.role === 'Estoquista' ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                {currentUser.role}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200 transition-colors cursor-pointer ml-1"
              id="header_logout_btn"
              title="Encerrar sessão"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>

        </div>
      </header>

      {/* Main Structural Body */}
      <div className="flex flex-1 overflow-hidden relative">
        
        {/* Navigation Sidebar (Desktop version) */}
        <aside className="hidden md:flex flex-col bg-slate-900 text-slate-350 w-60 border-r border-slate-800 shrink-0 py-6 px-4 space-y-4" id="desktop_sidebar">
          
          <div className="text-slate-400 font-bold uppercase tracking-wider text-[9px] px-2 select-none">
            Painel Operador Geral
          </div>

          <nav className="space-y-1 flex-1 overflow-y-auto" id="desktop_navigation_list">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.name;

              return (
                <button
                  key={item.name}
                  onClick={() => handleTabNavigate(item.name)}
                  className={`w-full group px-3 py-2 flex items-center gap-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer select-none leading-none ${isSelected ? 'bg-teal-600 text-white shadow-sm font-black scale-[1.02]' : 'hover:bg-slate-800 hover:text-white'}`}
                  id={`nav_btn_desktop_${item.name}`}
                >
                  <Icon className={`h-4.5 w-4.5 shrink-0 ${isSelected ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
                  {item.name}
                </button>
              );
            })}
          </nav>

          {/* Connected Server Meta line info */}
          <div className="border-t border-slate-800 pt-4 text-[9px] font-mono text-slate-400 space-y-1 select-none leading-relaxed">
            <span className="block border-b border-slate-850 pb-1">Operador Ativo: {currentUser.email}</span>
            <span className="block">Auditoria eclesiástica habilitada</span>
          </div>
        </aside>

        {/* Mobile Navigation Drawer Overlay Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex" id="mobile_drawer_overlay">
            
            {/* Backdrop */}
            <div 
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            ></div>

            {/* Sidebar content */}
            <aside className="relative flex flex-col bg-slate-900 text-slate-300 w-64 max-w-sm h-full p-6 shadow-xl space-y-6" id="mobile_drawer_content">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <span className="font-bold text-teal-500 uppercase tracking-wider text-xs">Navegação Portal</span>
                <button 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="space-y-1.5 flex-1 overflow-y-auto" id="mobile_navigation_list">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isSelected = activeTab === item.name;

                  return (
                    <button
                      key={item.name}
                      onClick={() => handleTabNavigate(item.name)}
                      className={`w-full px-4 py-2.5 flex items-center gap-3 text-xs font-bold rounded-lg transition-colors cursor-pointer select-none ${isSelected ? 'bg-teal-600 text-white shadow font-extrabold' : 'hover:bg-slate-800 text-slate-400 hover:text-white'}`}
                      id={`nav_btn_mobile_${item.name}`}
                    >
                      <Icon className="h-5 w-5" />
                      {item.name}
                    </button>
                  );
                })}
              </nav>

              <div className="border-t border-slate-800 pt-4 text-[9px] text-slate-500 font-mono">
                ⛪ Casal Finanças - Mobile Core<br />
                Sincronização Ativa
              </div>
            </aside>

          </div>
        )}

        {/* Primary Page Content Area Panel */}
        <main className="flex-1 flex flex-col overflow-y-auto" id="app_main_scroller">
          
          {/* Low Stock Watch banner overlay if alerts active */}
          {lowStockThresholdCount > 0 && activeTab !== 'Estoque/Materiais' && (
            <div className="bg-amber-500 hover:bg-amber-600 text-slate-900 py-2.5 px-4 flex justify-between items-center gap-1.5 text-xs font-semibold cursor-pointer select-none transition-colors sticky top-0 z-30" onClick={() => setActiveTab('Estoque/Materiais')} id="low_stock_alarm_strip animate-pulse">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-slate-950 text-amber-950" />
                <span>ALERTA DE SEGURANÇA: Há {lowStockThresholdCount} insumo(s) abaixo do estoque mínimo. Clique para conferir as doações e suprimentos.</span>
              </div>
              <span className="text-[10px] bg-slate-900 text-white px-2 py-0.5 rounded-full font-bold uppercase tracking-wider font-mono">Ver Estoque</span>
            </div>
          )}

          {/* Actual tab layout pages panels */}
          <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full flex-1" id="page_tab_container">
            {activeTab === 'Painel' && (
              <DashboardOverview 
                db={db} 
                onNavigate={(tab) => setActiveTab(tab)} 
              />
            )}

            {activeTab === 'Doadores' && (
              <DoadorManager 
                db={db} 
                currentUser={currentUser} 
                onDispatchAction={dispatchAction} 
              />
            )}

            {activeTab === 'Eventos' && (
              <EventoManager 
                db={db} 
                currentUser={currentUser} 
                onDispatchAction={dispatchAction} 
              />
            )}

            {activeTab === 'Financeiro' && (
              <FinanceiroManager 
                db={db} 
                currentUser={currentUser} 
                onDispatchAction={dispatchAction} 
                onTriggerSync={fetchCompleteDatabase}
              />
            )}

            {activeTab === 'Estoque/Materiais' && (
              <PatrimonioManager 
                db={db} 
                currentUser={currentUser} 
                onDispatchAction={dispatchAction} 
                onTriggerSync={fetchCompleteDatabase}
              />
            )}

            {activeTab === 'Relatórios' && (
              <RelatoriosManager 
                db={db} 
              />
            )}

            {activeTab === 'Auditoria' && (
              <AuditTrail 
                db={db} 
                onRefresh={fetchCompleteDatabase}
              />
            )}
          </div>

        </main>

      </div>

    </div>
  );
}
