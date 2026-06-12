import React, { useState } from 'react';
import { Shield, Key, Mail, Lock, UserPlus, Church } from 'lucide-react';
import { User, UserRole } from '../types';

interface LoginPageProps {
  onLoginSuccess: (user: User) => void;
}

export default function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signUpMode, setSignUpMode] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('Consulta');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Pre-seeded user accounts for demonstration
  const demoUsers = [
    { name: 'Sérgio Amaral', email: 'admin@financas.com', pass: 'admin', role: 'Administrador' as UserRole, desc: 'Acesso total e auditoria' },
    { name: 'Cláudio Leitão', email: 'tesoureiro@financas.com', pass: 'tesoureiro', role: 'Tesoureiro' as UserRole, desc: 'Lança dízimos, despesas e relatórios' },
    { name: 'Marcia Fonseca', email: 'estoquista@financas.com', pass: 'estoquista', role: 'Estoquista' as UserRole, desc: 'Gerencia materiais e almoxarifado' },
    { name: 'Janete Silva', email: 'consulta@financas.com', pass: 'consulta', role: 'Consulta' as UserRole, desc: 'Visualização e acompanhamento' }
  ];

  const handleDemoClick = (u: typeof demoUsers[0]) => {
    setEmail(u.email);
    setPassword(u.pass);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!email || !password) {
      setError('Por favor preencha todos os campos.');
      setLoading(false);
      return;
    }

    if (signUpMode && !name) {
      setError('Por favor forneça seu nome para o registro.');
      setLoading(false);
      return;
    }

    try {
      if (signUpMode) {
        // Handle client register simulation
        const newUser: User = {
          id: `u_${Date.now()}`,
          name,
          email,
          role,
          active: true,
          createdAt: Date.now()
        };

        // Notify backend about login registry
        await fetch('/api/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user: newUser,
            action: 'LOGIN',
            entityType: 'AUTH',
            entity: { id: newUser.id, name: newUser.name, role: newUser.role }
          })
        });

        onLoginSuccess(newUser);
      } else {
        // Authenticate base demonstration or custom inputs
        const matchedDemo = demoUsers.find(d => d.email === email && d.pass === password);
        
        let authenticatedUser: User;
        
        if (matchedDemo) {
          authenticatedUser = {
            id: matchedDemo.email === 'admin@financas.com' ? 'admin_id' : matchedDemo.email === 'tesoureiro@financas.com' ? 'tes_id' : 'est_id',
            name: matchedDemo.name,
            email: matchedDemo.email,
            role: matchedDemo.role,
            active: true,
            createdAt: Date.now()
          };
        } else {
          // Allow fallback custom user login
          // We will derive a friendly username from email
          const derivedName = email.split('@')[0].toUpperCase();
          authenticatedUser = {
            id: `usr_${Date.now()}`,
            name: derivedName,
            email: email,
            role: 'Consulta', // default role
            active: true,
            createdAt: Date.now()
          };
        }

        // Notify backend audit trail
        await fetch('/api/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user: authenticatedUser,
            action: 'LOGIN',
            entityType: 'AUTH',
            entity: { id: authenticatedUser.id, name: authenticatedUser.name, role: authenticatedUser.role }
          })
        });

        onLoginSuccess(authenticatedUser);
      }
    } catch (err) {
      console.error('Login authorization error', err);
      setError('Erro de comunicação com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8" id="login_screen_container">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-xl shadow-md border border-slate-100" id="login_card_wrap">
        
        <div className="flex flex-col items-center">
          <div className="h-16 w-16 rounded-full bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 mb-4 shadow-sm" id="login_church_badge_icon">
            <Church className="h-8 w-8" />
          </div>
          <h2 className="text-center text-2xl font-bold tracking-tight text-slate-800" id="login_title_label">
            Casal Finanças
          </h2>
          <p className="mt-1 text-center text-xs text-slate-500 max-w-sm" id="login_subtitle_desc">
            Controle Financeiro e Patrimonial Eclesiástico em Tempo Real
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-lg text-xs" id="login_error_banner">
            {error}
          </div>
        )}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} id="login_form">
          {signUpMode && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Nome Completo</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <UserPlus className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="Seu nome"
                  id="input_register_name"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">E-mail de Acesso</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent hover:border-slate-300"
                placeholder="exemplo@igreja.com"
                id="input_login_email"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Senha Eclesiástica</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Lock className="h-4 w-4" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent hover:border-slate-300"
                placeholder="******"
                id="input_login_password"
              />
            </div>
          </div>

          {signUpMode && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Nível de Acesso Solicitado</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                id="select_register_role"
              >
                <option value="Consulta">Consulta (Apenas Visualização)</option>
                <option value="Estoquista">Estoquista (Materiais/Inventário)</option>
                <option value="Tesoureiro">Tesoureiro (Finanças/Doações)</option>
                <option value="Administrador">Administrador (Controle Pleno)</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-medium py-2 px-4 rounded-lg text-sm shadow-sm transition-colors duration-150 flex justify-center items-center cursor-pointer"
            id="button_submit_auth"
          >
            {loading ? 'Processando...' : signUpMode ? 'Criar Conta e Acessar' : 'Entrar no Sistema'}
          </button>
        </form>

        <div className="relative my-6" id="login_separator">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-2 bg-white text-slate-400 font-semibold uppercase tracking-wider text-[9px]">Acesso Rápido para Auditoria</span>
          </div>
        </div>

        {/* Demo Accounts List - Perfect for evaluation testing! */}
        <div className="space-y-2" id="login_easy_demo_pills">
          <div className="grid grid-cols-2 gap-2">
            {demoUsers.map((u) => (
              <button
                key={u.role}
                type="button"
                onClick={() => handleDemoClick(u)}
                className="p-2 border border-slate-150 hover:bg-slate-50 hover:border-teal-200 rounded-lg text-left transition-colors cursor-pointer"
                id={`demo_pill_role_${u.role}`}
              >
                <div className="flex items-center gap-1">
                  <Shield className={`h-3 w-3 ${u.role === 'Administrador' ? 'text-red-500' : u.role === 'Tesoureiro' ? 'text-purple-500' : u.role === 'Estoquista' ? 'text-blue-500' : 'text-slate-500'}`} />
                  <span className="text-[11px] font-bold text-slate-800">{u.role}</span>
                </div>
                <div className="text-[9px] text-slate-500 truncate">{u.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="text-center pt-2 border-t border-slate-100" id="login_switch_mode_footer">
          <button
            type="button"
            onClick={() => setSignUpMode(!signUpMode)}
            className="text-xs text-teal-600 hover:text-teal-700 font-semibold focus:outline-none cursor-pointer"
            id="button_toggle_auth_mode"
          >
            {signUpMode ? '← Voltar para Tela de Entrada' : 'Solicitar Novo Cadastro de Operador'}
          </button>
        </div>

      </div>
    </div>
  );
}
