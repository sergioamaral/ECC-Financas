/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'Administrador' | 'Tesoureiro' | 'Estoquista' | 'Consulta';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: number;
}

export interface Doador {
  id: string;
  name: string;
  email: string;
  phone: string;
  document: string; // CPF or CNPJ
  category: 'Membro' | 'Frequenta' | 'Parceiro' | 'Empresa' | 'Anônimo' | 'Outros';
  createdAt: number;
}

export interface Evento {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  description: string;
  status: 'Planejado' | 'Ativo' | 'Concluido' | 'Cancelado';
  budget: number;
  targetAmount: number;
  createdAt: number;
}

export interface ReceitaFinanceira {
  id: string;
  donorId: string; // can be "anon"
  donorName: string;
  eventId: string | null; // linked event, can be null (General budget)
  eventTitle: string | null;
  amount: number;
  date: string; // YYYY-MM-DD
  description: string;
  category: 'Dízimo' | 'Oferta' | 'Doação Voluntária' | 'Ingresso Evento' | 'Bazar' | 'Alimentos' | 'Outros';
  paymentMethod: 'Pix' | 'Dinheiro' | 'Cartão' | 'Transferência (TED/DOC)' | 'Depósito';
  status: 'Confirmada' | 'Pendente';
  receiptUrl: string | null; // URL to uploaded receipt photo/PDF
  recordedBy: string; // user name/email
  createdAt: number;
}

export interface DoacaoMaterial {
  id: string;
  donorId: string;
  donorName: string;
  description: string;
  category: 'Alimentos' | 'Limpeza e Higiene' | 'Material de Escritório' | 'Equipamentos e Eletrônicos' | 'Mobiliário' | 'Decoração e Flores' | 'Utensílios de Cozinha' | 'Brindes e Lembrancinhas' | 'Outros';
  quantity: number;
  unit: 'un' | 'kg' | 'litros' | 'caixas' | 'fardos' | 'metros' | 'pacotes';
  condition: 'Novo' | 'Bom estado' | 'Regular' | 'Não aplicável';
  date: string; // YYYY-MM-DD
  location: string; // e.g. "Sala de estoque", "Cozinha da igreja", "Salão principal"
  status: 'Em estoque' | 'Consumido' | 'Distribuído' | 'Integrado ao Patrimônio';
  eventId: string | null;
  eventTitle: string | null;
  recordedBy: string;
  createdAt: number;
}

export interface ItemEstoque {
  id: string;
  name: string;
  category: string;
  quantity: number;
  minQuantity: number;
  unit: string;
  location: string;
  description: string;
  lastUpdated: number;
  lastUpdatedBy: string;
}

export interface Despesa {
  id: string;
  description: string;
  category: 'Aluguel e Serviços' | 'Materiais de Consumo' | 'Equipamentos e Patrimônio' | 'Alimentação e Cozinha' | 'Infraestrutura e Obras' | 'Palestrantes/Convidados' | 'Material Didático/Impressão' | 'Outros';
  amount: number;
  dueDate: string; // YYYY-MM-DD
  paymentDate: string | null; // YYYY-MM-DD
  status: 'Paga' | 'Pendente' | 'Atrasada';
  receiptUrl: string | null; // URL to proof of payment
  eventId: string | null;
  eventTitle: string | null;
  recordedBy: string;
  createdAt: number;
}

export interface AuditLog {
  id: string;
  timestamp: number;
  userId: string;
  userName: string;
  userRole: UserRole;
  actionType: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN';
  entityType: 'DOADOR' | 'EVENTO' | 'RECEITA' | 'DOACAO_MATERIAL' | 'ESTOQUE' | 'DESPESA' | 'AUTH';
  entityId: string;
  detailsName: string; // clear name details like "Nova Doação de João Silva", "Registro de Despesa"
  previousState: string; // JSON string of old fields
  newState: string; // JSON string of new fields
}

export interface DatabaseStore {
  doadores: Doador[];
  eventos: Evento[];
  receitas: ReceitaFinanceira[];
  materiais: DoacaoMaterial[];
  estoque: ItemEstoque[];
  despesas: Despesa[];
  auditLogs: AuditLog[];
  lastUpdated: number;
}
