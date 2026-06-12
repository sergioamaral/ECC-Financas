import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { 
  DatabaseStore, 
  Doador, 
  Evento, 
  ReceitaFinanceira, 
  DoacaoMaterial, 
  ItemEstoque, 
  Despesa, 
  AuditLog, 
  UserRole,
  User 
} from './src/types';

const app = express();
const PORT = 3000;

// Enable JSON parser with larger limit for receipt image uploads
app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ limit: '30mb', extended: true }));

// Setup safe directories for data and file uploads
const DATA_DIR = path.join(process.cwd(), 'data');
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
const DB_FILE = path.join(DATA_DIR, 'data-store.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Serve uploads folder statically
app.use('/uploads', express.static(UPLOADS_DIR));

// Standard seeding data for Church Casal Finanças group
const initialDb: DatabaseStore = {
  doadores: [
    {
      id: 'd1',
      name: 'João de Souza e Silva',
      email: 'joao.souza@fiel.com',
      phone: '(11) 98765-4321',
      document: '123.456.789-00',
      category: 'Membro',
      createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000
    },
    {
      id: 'd2',
      name: 'Maria Helena Santos',
      email: 'maria.helena@fiel.com',
      phone: '(11) 97654-3210',
      document: '987.654.321-11',
      category: 'Frequenta',
      createdAt: Date.now() - 28 * 24 * 60 * 60 * 1000
    },
    {
      id: 'd3',
      name: 'Supermercado Central de Bairro',
      email: 'adm@supercentral.com',
      phone: '(11) 3456-7890',
      document: '12.345.678/0001-99',
      category: 'Empresa',
      createdAt: Date.now() - 25 * 24 * 60 * 60 * 1000
    },
    {
      id: 'd4',
      name: 'Anônimo',
      email: '',
      phone: '',
      document: '',
      category: 'Anônimo',
      createdAt: Date.now() - 20 * 24 * 60 * 60 * 1000
    }
  ],
  eventos: [
    {
      id: 'e1',
      title: 'Encontro de Casais 2026',
      date: '2026-06-25',
      description: 'Retiro especial de casais com foco em finanças e espiritualidade do lar.',
      status: 'Ativo',
      budget: 5000,
      targetAmount: 9500,
      createdAt: Date.now() - 15 * 24 * 60 * 60 * 1000
    },
    {
      id: 'e2',
      title: 'Jantar Romântico de Namorados',
      date: '2026-06-12',
      description: 'Comemoração especial no salão social da paróquia.',
      status: 'Concluido',
      budget: 3000,
      targetAmount: 4500,
      createdAt: Date.now() - 10 * 24 * 60 * 60 * 1000
    },
    {
      id: 'e3',
      title: 'Bazar Missionário de Inverno',
      date: '2026-07-15',
      description: 'Arrecadação de agasalhos e vendas de roupas usadas para fins beneficentes.',
      status: 'Planejado',
      budget: 1500,
      targetAmount: 6000,
      createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000
    }
  ],
  receitas: [
    {
      id: 'r1',
      donorId: 'd1',
      donorName: 'João de Souza e Silva',
      eventId: null,
      eventTitle: null,
      amount: 450,
      date: '2026-06-05',
      description: 'Dízimo referente ao mês de Maio',
      category: 'Dízimo',
      paymentMethod: 'Pix',
      status: 'Confirmada',
      receiptUrl: null,
      recordedBy: 'tesoureiro@financas.com',
      createdAt: Date.now() - 7 * 24 * 60 * 60 * 1000
    },
    {
      id: 'r2',
      donorId: 'd2',
      donorName: 'Maria Helena Santos',
      eventId: 'e1',
      eventTitle: 'Encontro de Casais 2026',
      amount: 300,
      date: '2026-06-08',
      description: 'Inscrição para o retiro Encontro de Casais 2026',
      category: 'Ingresso Evento',
      paymentMethod: 'Pix',
      status: 'Confirmada',
      receiptUrl: null,
      recordedBy: 'tesoureiro@financas.com',
      createdAt: Date.now() - 4 * 24 * 60 * 60 * 1000
    },
    {
      id: 'r3',
      donorId: 'd4',
      donorName: 'Oferta Geral do Culto',
      eventId: null,
      eventTitle: null,
      amount: 125.50,
      date: '2026-06-07',
      description: 'Ofertas recolhidas no culto de domingo à noite',
      category: 'Oferta',
      paymentMethod: 'Dinheiro',
      status: 'Confirmada',
      receiptUrl: null,
      recordedBy: 'admin@financas.com',
      createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000
    },
    {
      id: 'r4',
      donorId: 'd1',
      donorName: 'João de Souza e Silva',
      eventId: 'e1',
      eventTitle: 'Encontro de Casais 2026',
      amount: 500,
      date: '2026-06-11',
      description: 'Patrocínio adicional para folders e materiais',
      category: 'Doação Voluntária',
      paymentMethod: 'Pix',
      status: 'Pendente',
      receiptUrl: null,
      recordedBy: 'tesoureiro@financas.com',
      createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000
    }
  ],
  materiais: [
    {
      id: 'm1',
      donorId: 'd3',
      donorName: 'Supermercado Central de Bairro',
      description: '10 fardos de arroz de 5kg para cesta básica',
      category: 'Alimentos',
      quantity: 10,
      unit: 'fardos',
      condition: 'Novo',
      date: '2026-06-05',
      location: 'Sala de Assistência Social',
      status: 'Em estoque',
      eventId: null,
      eventTitle: null,
      recordedBy: 'estoquista@financas.com',
      createdAt: Date.now() - 7 * 24 * 60 * 60 * 1000
    },
    {
      id: 'm2',
      donorId: 'd2',
      donorName: 'Maria Helena Santos',
      description: 'Projetor Epson PowerLite antigo funcionando',
      category: 'Equipamentos e Eletrônicos',
      quantity: 1,
      unit: 'un',
      condition: 'Bom estado',
      date: '2026-06-06',
      location: 'Secretaria do Ministério',
      status: 'Integrado ao Patrimônio',
      eventId: null,
      eventTitle: null,
      recordedBy: 'admin@financas.com',
      createdAt: Date.now() - 6 * 24 * 60 * 60 * 1000
    },
    {
      id: 'm3',
      donorId: 'd1',
      donorName: 'João de Souza e Silva',
      description: 'Arruda de flores artificiais para ornamentação',
      category: 'Decoração e Flores',
      quantity: 5,
      unit: 'pacotes',
      condition: 'Novo',
      date: '2026-06-11',
      location: 'Salão de Festas',
      status: 'Consumido',
      eventId: 'e2',
      eventTitle: 'Jantar Romântico de Namorados',
      recordedBy: 'estoquista@financas.com',
      createdAt: Date.now() - 12 * 60 * 60 * 1000
    }
  ],
  estoque: [
    {
      id: 's1',
      name: 'Arroz Prato Fino 5kg',
      category: 'Alimentos',
      quantity: 10,
      minQuantity: 5,
      unit: 'fardos',
      location: 'Sala de Assistência Social',
      description: 'Doação de supermercado para assistência às famílias carentes',
      lastUpdated: Date.now() - 7 * 24 * 60 * 60 * 1000,
      lastUpdatedBy: 'estoquista@financas.com'
    },
    {
      id: 's2',
      name: 'Sabão em Pó Omo 1kg',
      category: 'Limpeza e Higiene',
      quantity: 3,
      minQuantity: 8,
      unit: 'pacotes',
      location: 'Armário de Limpeza',
      description: 'Material de limpeza geral para o salão e banheiros',
      lastUpdated: Date.now() - 5 * 24 * 60 * 60 * 1000,
      lastUpdatedBy: 'estoquista@financas.com'
    },
    {
      id: 's3',
      name: 'Açúcar Refinado Caravelas',
      category: 'Alimentos',
      quantity: 12,
      minQuantity: 4,
      unit: 'kg',
      location: 'Cozinha Social',
      description: 'Estoque geral da copa para eventos e reuniões de casais',
      lastUpdated: Date.now() - 2 * 24 * 60 * 60 * 1000,
      lastUpdatedBy: 'estoquista@financas.com'
    }
  ],
  despesas: [
    {
      id: 'dp1',
      description: 'Aluguel do sítio Recanto Verde (Sábado e Domingo)',
      category: 'Aluguel e Serviços',
      amount: 1500,
      dueDate: '2026-06-20',
      paymentDate: '2026-06-10',
      status: 'Paga',
      receiptUrl: '/uploads/contract_sito.png',
      eventId: 'e1',
      eventTitle: 'Encontro de Casais 2026',
      recordedBy: 'tesoureiro@financas.com',
      createdAt: Date.now() - 9 * 24 * 60 * 60 * 1000
    },
    {
      id: 'dp2',
      description: 'Ingredientes para jantar de namorados (Carnes e massas)',
      category: 'Alimentação e Cozinha',
      amount: 980.40,
      dueDate: '2026-06-11',
      paymentDate: '2026-06-11',
      status: 'Paga',
      receiptUrl: null,
      eventId: 'e2',
      eventTitle: 'Jantar Romântico de Namorados',
      recordedBy: 'tesoureiro@financas.com',
      createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000
    },
    {
      id: 'dp3',
      description: 'Panfletos e flyers promocionais de casais',
      category: 'Material Didático/Impressão',
      amount: 350.00,
      dueDate: '2026-06-30',
      paymentDate: null,
      status: 'Pendente',
      receiptUrl: null,
      eventId: 'e1',
      eventTitle: 'Encontro de Casais 2026',
      recordedBy: 'admin@financas.com',
      createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000
    }
  ],
  auditLogs: [
    {
      id: 'log_1',
      timestamp: Date.now() - 10 * 24 * 60 * 60 * 1000,
      userId: 'admin_id',
      userName: 'Sérgio Amaral',
      userRole: 'Administrador',
      actionType: 'CREATE',
      entityType: 'EVENTO',
      entityId: 'e2',
      detailsName: 'Criou Evento Jantar dos Namorados',
      previousState: '{}',
      newState: '{"title":"Jantar Romântico de Namorados","budget":3000}'
    },
    {
      id: 'log_2',
      timestamp: Date.now() - 7 * 24 * 60 * 60 * 1000,
      userId: 'tes_id',
      userName: 'Cláudio Leitão',
      userRole: 'Tesoureiro',
      actionType: 'CREATE',
      entityType: 'RECEITA',
      entityId: 'r1',
      detailsName: 'Lançou Dízimo João de Souza',
      previousState: '{}',
      newState: '{"amount":450,"category":"Dízimo"}'
    },
    {
      id: 'log_3',
      timestamp: Date.now() - 5 * 24 * 60 * 60 * 1000,
      userId: 'est_id',
      userName: 'Marcia Fonseca',
      userRole: 'Estoquista',
      actionType: 'UPDATE',
      entityType: 'ESTOQUE',
      entityId: 's2',
      detailsName: 'Atualizou Estoque Sabão em Pó',
      previousState: '{"quantity":5}',
      newState: '{"quantity":3}'
    }
  ],
  lastUpdated: Date.now()
};

// Create default example files so uploader path references are clean
const createDummyReceipts = () => {
  const dummyFile = path.join(UPLOADS_DIR, 'example_receipt.png');
  const contractFile = path.join(UPLOADS_DIR, 'contract_sito.png');
  
  // Create a minimal 1x1 transparent png representation inside physical files if they do not exist
  const base64Pixel = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const buffer = Buffer.from(base64Pixel, 'base64');
  
  if (!fs.existsSync(dummyFile)) {
    fs.writeFileSync(dummyFile, buffer);
  }
  if (!fs.existsSync(contractFile)) {
    fs.writeFileSync(contractFile, buffer);
  }
};

// Start or load JSON Database
const loadDb = (): DatabaseStore => {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error loading database, seeding baseline.', err);
  }
  
  // If file does not exist, save the initialized mock database
  saveDb(initialDb);
  createDummyReceipts();
  return initialDb;
};

const saveDb = (data: DatabaseStore) => {
  try {
    data.lastUpdated = Date.now();
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving database.', err);
  }
};

// Real-time synchronization log addition helper
const appendAuditLog = (
  dbObj: DatabaseStore,
  userId: string,
  userName: string,
  userRole: UserRole,
  actionType: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN',
  entityType: 'DOADOR' | 'EVENTO' | 'RECEITA' | 'DOACAO_MATERIAL' | 'ESTOQUE' | 'DESPESA' | 'AUTH',
  entityId: string,
  detailsName: string,
  previousState = '{}',
  newState = '{}'
) => {
  const newLog: AuditLog = {
    id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    timestamp: Date.now(),
    userId,
    userName,
    userRole,
    actionType,
    entityType,
    entityId,
    detailsName,
    previousState,
    newState
  };
  dbObj.auditLogs.unshift(newLog); // Put new logs first
  // Constrain total memory log size to avoid file bloat
  if (dbObj.auditLogs.length > 500) {
    dbObj.auditLogs = dbObj.auditLogs.slice(0, 500);
  }
};

// Express REST API
// Get the entire database (fully synchronized dynamically)
app.get('/api/db', (req: Request, res: Response) => {
  const dbStore = loadDb();
  res.json(dbStore);
});

// Sync Check Endpoint - highly optimized for client real-time loops
app.get('/api/sync-check', (req: Request, res: Response) => {
  const clientTime = parseInt(req.query.lastTimestamp as string) || 0;
  const dbStore = loadDb();
  if (dbStore.lastUpdated > clientTime) {
    res.json({ updated: true, db: dbStore, timestamp: dbStore.lastUpdated });
  } else {
    res.json({ updated: false, timestamp: dbStore.lastUpdated });
  }
});

// File upload endpoint (write Base64 to physical uploads folder)
app.post('/api/upload', (req: Request, res: Response) => {
  const { name, type, data } = req.body;
  if (!name || !data) {
    return res.status(400).json({ error: 'Ausência de dados para upload' });
  }

  try {
    // strip standard base64 meta scheme (e.g. data:image/png;base64,) if present
    const cleanData = data.includes(';base64,') ? data.split(';base64,')[1] : data;
    const buffer = Buffer.from(cleanData, 'base64');
    
    // Prevent directory traversal attacks on filename
    const safeName = Date.now() + '_' + name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const filePath = path.join(UPLOADS_DIR, safeName);
    
    fs.writeFileSync(filePath, buffer);
    const returnUrl = `/uploads/${safeName}`;
    res.json({ success: true, url: returnUrl });
  } catch (error) {
    console.error('Error handling uploaded file:', error);
    res.status(500).json({ error: 'Erro ao processar o arquivo no servidor' });
  }
});

// Audited Actions Dispatch Endpoint (Centralized action runner for unified safety and audit compliance)
app.post('/api/action', (req: Request, res: Response) => {
  const { user, action, entityType, entity, prevEntity } = req.body;
  
  if (!user || !action || !entityType || !entity) {
    return res.status(400).json({ error: 'Assinatura da ação incompleta' });
  }

  const dbStore = loadDb();
  const userId = user.id || 'system';
  const userName = user.name || user.email || 'Usuário';
  const userRole = (user.role as UserRole) || 'Consulta';

  // Role permissions gate
  if (userRole === 'Consulta' && action !== 'LOGIN') {
    return res.status(403).json({ error: 'Nível de acesso Consulta não possui autorização de escrita.' });
  }

  if (userRole === 'Estoquista') {
    // Stockists can ONLY write to STOCK & MATERIAL DONATIONS
    if (entityType !== 'ESTOQUE' && entityType !== 'DOACAO_MATERIAL') {
      return res.status(403).json({ error: 'Perfil de Estoquista possui permissão somente para controle patrimonial e estoque.' });
    }
  }

  if (userRole === 'Tesoureiro') {
    // Treasurers can manage finances & donors but NOT delete events or modify core systems
    if (entityType === 'EVENTO' && action === 'DELETE') {
      return res.status(403).json({ error: 'Tesoureiros não possuem permissão para excluir eventos.' });
    }
  }

  const timestamp = Date.now();
  let detailsText = '';

  switch (entityType) {
    case 'DOADOR': {
      const collection = dbStore.doadores;
      if (action === 'CREATE') {
        entity.id = entity.id || `doador_${Date.now()}`;
        entity.createdAt = timestamp;
        collection.push(entity);
        detailsText = `Cadastrou doador: ${entity.name}`;
      } else if (action === 'UPDATE') {
        const index = collection.findIndex(i => i.id === entity.id);
        if (index !== -1) {
          collection[index] = { ...collection[index], ...entity };
          detailsText = `Editou doador: ${entity.name}`;
        }
      } else if (action === 'DELETE') {
        dbStore.doadores = collection.filter(i => i.id !== entity.id);
        // Clean up linked fields if necessary
        detailsText = `Removeu doador: ${entity.name}`;
      }
      break;
    }

    case 'EVENTO': {
      const collection = dbStore.eventos;
      if (action === 'CREATE') {
        entity.id = entity.id || `evento_${Date.now()}`;
        entity.createdAt = timestamp;
        collection.push(entity);
        detailsText = `Criou evento: ${entity.title}`;
      } else if (action === 'UPDATE') {
        const index = collection.findIndex(i => i.id === entity.id);
        if (index !== -1) {
          collection[index] = { ...collection[index], ...entity };
          detailsText = `Atualizou evento: ${entity.title}`;
          // Sync event title changes to related finances/donations
          const updatedEventTitle = entity.title;
          const oldEventTitle = collection[index].title;
          if (updatedEventTitle !== oldEventTitle) {
            dbStore.receitas.forEach(r => { if (r.eventId === entity.id) r.eventTitle = updatedEventTitle; });
            dbStore.materiais.forEach(m => { if (m.eventId === entity.id) m.eventTitle = updatedEventTitle; });
            dbStore.despesas.forEach(d => { if (d.eventId === entity.id) d.eventTitle = updatedEventTitle; });
          }
        }
      } else if (action === 'DELETE') {
        dbStore.eventos = collection.filter(i => i.id !== entity.id);
        // Reset link in recipes, materials, expenses
        dbStore.receitas.forEach(r => { if (r.eventId === entity.id) { r.eventId = null; r.eventTitle = null; } });
        dbStore.materiais.forEach(m => { if (m.eventId === entity.id) { m.eventId = null; m.eventTitle = null; } });
        dbStore.despesas.forEach(d => { if (d.eventId === entity.id) { d.eventId = null; d.eventTitle = null; } });
        detailsText = `Removeu evento: ${entity.title}`;
      }
      break;
    }

    case 'RECEITA': {
      const collection = dbStore.receitas;
      if (action === 'CREATE') {
        entity.id = entity.id || `receita_${Date.now()}`;
        entity.createdAt = timestamp;
        collection.unshift(entity);
        detailsText = `Lançou Receita: R$ ${Number(entity.amount).toFixed(2)} (${entity.category}) de ${entity.donorName}`;
      } else if (action === 'UPDATE') {
        const index = collection.findIndex(i => i.id === entity.id);
        if (index !== -1) {
          collection[index] = { ...collection[index], ...entity };
          detailsText = `Alterou Receita: R$ ${Number(entity.amount).toFixed(2)} - ${entity.donorName}`;
        }
      } else if (action === 'DELETE') {
        dbStore.receitas = collection.filter(i => i.id !== entity.id);
        detailsText = `Excluiu Receita: R$ ${Number(entity.amount).toFixed(2)} de ${entity.donorName}`;
      }
      break;
    }

    case 'DOACAO_MATERIAL': {
      const collection = dbStore.materiais;
      if (action === 'CREATE') {
        entity.id = entity.id || `material_${Date.now()}`;
        entity.createdAt = timestamp;
        collection.unshift(entity);
        detailsText = `Lançou Doação de Material: ${entity.quantity} ${entity.unit} de "${entity.description}"`;
        
        // AUTOMATIC STOCK SYNC: If creating inventory items, add or update them automatically to the church stock
        if (entity.status === 'Em estoque') {
          const itemInEstoque = dbStore.estoque.find(s => s.name.toLowerCase() === entity.description.toLowerCase());
          if (itemInEstoque) {
            itemInEstoque.quantity += Number(entity.quantity);
            itemInEstoque.lastUpdated = timestamp;
            itemInEstoque.lastUpdatedBy = userName;
          } else {
            dbStore.estoque.push({
              id: `stock_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
              name: entity.description,
              category: entity.category,
              quantity: Number(entity.quantity),
              minQuantity: 2, // default threshold alert
              unit: entity.unit,
              location: entity.location || 'Depósito Principal',
              description: `Estoque oriundo de doação de ${entity.donorName}`,
              lastUpdated: timestamp,
              lastUpdatedBy: userName
            });
          }
        }
      } else if (action === 'UPDATE') {
        const index = collection.findIndex(i => i.id === entity.id);
        if (index !== -1) {
          const old = collection[index];
          collection[index] = { ...old, ...entity };
          detailsText = `Alterou Doação de Material ID ${entity.id.substring(0, 6)}`;
        }
      } else if (action === 'DELETE') {
        dbStore.materiais = collection.filter(i => i.id !== entity.id);
        detailsText = `Removeu Doação de Material: ${entity.description}`;
      }
      break;
    }

    case 'ESTOQUE': {
      const collection = dbStore.estoque;
      if (action === 'CREATE') {
        entity.id = entity.id || `stock_${Date.now()}`;
        entity.lastUpdated = timestamp;
        entity.lastUpdatedBy = userName;
        collection.push(entity);
        detailsText = `Criou item no Estoque: ${entity.name}`;
      } else if (action === 'UPDATE') {
        const index = collection.findIndex(i => i.id === entity.id);
        if (index !== -1) {
          collection[index] = { ...collection[index], ...entity, lastUpdated: timestamp, lastUpdatedBy: userName };
          detailsText = `Alterou Estoque de ${entity.name} para ${entity.quantity} ${entity.unit}`;
        }
      } else if (action === 'DELETE') {
        dbStore.estoque = collection.filter(i => i.id !== entity.id);
        detailsText = `Excluiu item do Estoque: ${entity.name}`;
      }
      break;
    }

    case 'DESPESA': {
      const collection = dbStore.despesas;
      if (action === 'CREATE') {
        entity.id = entity.id || `despesa_${Date.now()}`;
        entity.createdAt = timestamp;
        collection.unshift(entity);
        detailsText = `Lançou Despesa: R$ ${Number(entity.amount).toFixed(2)} (${entity.description})`;
      } else if (action === 'UPDATE') {
        const index = collection.findIndex(i => i.id === entity.id);
        if (index !== -1) {
          collection[index] = { ...collection[index], ...entity };
          detailsText = `Editou Despesa: R$ ${Number(entity.amount).toFixed(2)} (${entity.description})`;
        }
      } else if (action === 'DELETE') {
        dbStore.despesas = collection.filter(i => i.id !== entity.id);
        detailsText = `Removeu Despesa: R$ ${Number(entity.amount).toFixed(2)} (${entity.description})`;
      }
      break;
    }

    case 'AUTH': {
      if (action === 'LOGIN') {
        detailsText = `Login efetuado com sucesso como ${userRole}`;
      } else {
        detailsText = `Ação de autenticação: ${action}`;
      }
      break;
    }

    default:
      return res.status(400).json({ error: 'Entidade de auditoria desconhecida.' });
  }

  // Register the Audit Log
  appendAuditLog(
    dbStore,
    userId,
    userName,
    userRole,
    action,
    entityType,
    entity.id || 'none',
    detailsText,
    JSON.stringify(prevEntity || {}),
    JSON.stringify(entity)
  );

  // Write changes to JSON files for 100% cloud durability
  saveDb(dbStore);
  res.json({ success: true, db: dbStore });
});

// App server activation with dev and production setup middleware
async function startServer() {
  // If running in development, mount Vite dev server as middleware to route HMR and asset streams
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production state
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Bind to host 0.0.0.0 and Port 3000 as strictly requested by container proxy environment
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running successfully on port ${PORT}`);
  });
}

startServer();
