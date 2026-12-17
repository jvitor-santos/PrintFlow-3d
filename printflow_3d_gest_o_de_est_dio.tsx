import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutGrid,
  Calculator,
  Layers,
  BarChart3,
  Settings,
  Plus,
  Search,
  X,
  Check,
  ExternalLink,
  Trash2,
  Edit3,
  ChevronLeft,
  ChevronRight,
  Zap,
  Clock,
  Scale,
  Box,
  Download,
  Printer,
  Sparkles,
  ArrowUpRight,
  Sun,
  Moon,
  LogOut,
  Eye,
  Upload,
  Cog,
  Lamp,
  Laptop,
  Flower2,
  Shapes,
  Grid3X3,
  Link2
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

// ============================================================================
// UTILITÁRIOS E DADOS INICIAIS REALISTAS
// ============================================================================

const USERS_KEY = 'printflow_3d_users_v2';
const SESSION_KEY = 'printflow_3d_session_v2';
const THEME_KEY = 'printflow_3d_theme_v2';

const MODEL_ICONS = [
  { id: 'box', label: 'Cubo / Geral', Icon: Box },
  { id: 'flower', label: 'Vaso / Decoração', Icon: Flower2 },
  { id: 'laptop', label: 'Suporte / Tech', Icon: Laptop },
  { id: 'grid', label: 'Organizador', Icon: Grid3X3 },
  { id: 'lamp', label: 'Luminária', Icon: Lamp },
  { id: 'cog', label: 'Peça Mecânica', Icon: Cog },
  { id: 'shapes', label: 'Miniatura / Arte', Icon: Shapes }
];

function getModelIconComponent(iconId) {
  const found = MODEL_ICONS.find((i) => i.id === iconId);
  return found ? found.Icon : Box;
}

function getDomainFromUrl(url) {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function formatBRL(value) {
  const num = Number(value) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function calculateCosts({ filament, filamentGrams, printHours, extraCost, salePrice, settings }) {
  const grams = Math.max(0, Number(filamentGrams) || 0);
  const hours = Math.max(0, Number(printHours) || 0);
  const extra = Math.max(0, Number(extraCost) || 0);
  const price = Math.max(0, Number(salePrice) || 0);

  const spoolWeight = filament?.spoolWeightGrams > 0 ? filament.spoolWeightGrams : 1000;
  const spoolPrice = filament?.spoolPrice >= 0 ? filament.spoolPrice : 110;
  const filamentCost = (spoolPrice / spoolWeight) * grams;

  const watts = Math.max(0, Number(settings?.printerWatts) || 0);
  const kwhPrice = Math.max(0, Number(settings?.kwhPrice) || 0);
  const energyCost = (watts / 1000) * hours * kwhPrice;

  const totalCost = filamentCost + energyCost + extra;
  const profit = price - totalCost;
  const marginPercent = price > 0 ? (profit / price) * 100 : 0;

  return {
    filamentCost,
    energyCost,
    extraCost: extra,
    totalCost,
    profit,
    marginPercent
  };
}

const DEFAULT_SETTINGS = {
  kwhPrice: 0.95,
  printerWatts: 150,
  studioName: 'PrintFlow 3D',
  logoDataUrl: ''
};

const DEFAULT_FILAMENTS = [
  {
    id: 'fil-1',
    name: 'Preto Matte',
    brand: 'Voolt3D',
    material: 'PLA',
    colorHex: '#18181B',
    spoolWeightGrams: 1000,
    spoolPrice: 115
  },
  {
    id: 'fil-2',
    name: 'Branco Neve',
    brand: 'eSUN',
    material: 'PLA+',
    colorHex: '#F4F4F5',
    spoolWeightGrams: 1000,
    spoolPrice: 129
  },
  {
    id: 'fil-3',
    name: 'Cinza Grafite',
    brand: 'Bambu Lab',
    material: 'PETG',
    colorHex: '#52525B',
    spoolWeightGrams: 1000,
    spoolPrice: 139
  },
  {
    id: 'fil-4',
    name: 'Terracota',
    brand: 'Voolt3D',
    material: 'PLA',
    colorHex: '#C26D4A',
    spoolWeightGrams: 1000,
    spoolPrice: 125
  }
];

const DEFAULT_MODELS = [
  {
    id: 'mod-1',
    name: 'Vaso Espiral Minimalista 18cm',
    externalUrl: 'https://makerworld.com',
    previewImageUrl: '',
    iconType: 'flower',
    defaultGrams: 145,
    defaultPrintHours: 4.5,
    defaultFilamentId: 'fil-4',
    notes: 'Altura de camada 0.20mm, modo vaso ou 3 paredes.'
  },
  {
    id: 'mod-2',
    name: 'Suporte Vertical para MacBook',
    externalUrl: 'https://www.printables.com',
    previewImageUrl: '',
    iconType: 'laptop',
    defaultGrams: 210,
    defaultPrintHours: 6.2,
    defaultFilamentId: 'fil-1',
    notes: 'PETG ou PLA+ com 25% de preenchimento giroide.'
  },
  {
    id: 'mod-3',
    name: 'Organizador de Mesa Gridfinity 3x2',
    externalUrl: 'https://www.printables.com',
    previewImageUrl: '',
    iconType: 'grid',
    defaultGrams: 115,
    defaultPrintHours: 3.1,
    defaultFilamentId: 'fil-3',
    notes: 'Imprimir sem suporte. Adicionar ímãs 6x2mm na base.'
  },
  {
    id: 'mod-4',
    name: 'Luminária Cogumelo Plissada',
    externalUrl: 'https://makerworld.com',
    previewImageUrl: '',
    iconType: 'lamp',
    defaultGrams: 280,
    defaultPrintHours: 9.5,
    defaultFilamentId: 'fil-2',
    notes: 'Usar bico 0.4mm e lâmpada LED fria.'
  }
];

const DEFAULT_ORDERS = [
  {
    id: 'ord-1',
    title: 'Vaso Espiral Minimalista 18cm',
    customerName: 'Camila Rocha',
    status: 'todo',
    modelId: 'mod-1',
    modelUrl: 'https://makerworld.com',
    filamentId: 'fil-4',
    filamentGrams: 145,
    printHours: 4.5,
    extraCost: 5,
    salePrice: 79,
    notes: 'Entregar em embalagem kraft.',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
  },
  {
    id: 'ord-2',
    title: 'Suporte Vertical para MacBook',
    customerName: 'Lucas Mendes',
    status: 'doing',
    modelId: 'mod-2',
    modelUrl: 'https://www.printables.com',
    filamentId: 'fil-1',
    filamentGrams: 210,
    printHours: 6.2,
    extraCost: 4,
    salePrice: 95,
    notes: 'Cliente pediu versão com fita antiderrapante na base.',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    id: 'ord-3',
    title: 'Luminária Cogumelo Plissada',
    customerName: 'Ana Paula Silva',
    status: 'done',
    modelId: 'mod-4',
    modelUrl: 'https://makerworld.com',
    filamentId: 'fil-2',
    filamentGrams: 280,
    printHours: 9.5,
    extraCost: 18,
    salePrice: 149,
    notes: 'Inclui soquete E27 e cabo com interruptor.',
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    completedAt: new Date().toISOString()
  }
];

function getCompanyStorageKey(companyId) {
  return `printflow_3d_data_${companyId}_v2`;
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Erro ao ler usuários:', e);
  }
  return [
    {
      id: 'demo-studio',
      storeName: 'PrintFlow 3D',
      email: 'demo@printflow.app',
      password: 'demo',
      logoDataUrl: ''
    }
  ];
}

function loadCompanyData(company) {
  try {
    const raw = localStorage.getItem(getCompanyStorageKey(company.id));
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        settings: {
          ...DEFAULT_SETTINGS,
          studioName: company.storeName,
          logoDataUrl: company.logoDataUrl || '',
          ...(parsed.settings || {})
        },
        filaments:
          Array.isArray(parsed.filaments) && parsed.filaments.length
            ? parsed.filaments
            : DEFAULT_FILAMENTS,
        models: Array.isArray(parsed.models) ? parsed.models : DEFAULT_MODELS,
        orders: Array.isArray(parsed.orders) ? parsed.orders : DEFAULT_ORDERS
      };
    }
  } catch (e) {
    console.warn('Erro ao ler dados da empresa:', e);
  }

  const isDemo = company.id === 'demo-studio';
  return {
    settings: {
      ...DEFAULT_SETTINGS,
      studioName: company.storeName,
      logoDataUrl: company.logoDataUrl || ''
    },
    filaments: DEFAULT_FILAMENTS,
    models: isDemo ? DEFAULT_MODELS : [],
    orders: isDemo ? DEFAULT_ORDERS : []
  };
}

function StoreAvatar({ name, logoDataUrl, size = 'sm' }) {
  const dims = size === 'lg' ? 'w-12 h-12 text-[16px]' : 'w-7 h-7 text-[11px]';
  const initials = (name || '3D')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  if (logoDataUrl) {
    return (
      <img
        src={logoDataUrl}
        alt={name}
        className={`${dims} rounded-md object-cover border border-zinc-200 dark:border-zinc-700 shrink-0 bg-white`}
      />
    );
  }

  return (
    <div
      className={`${dims} rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center font-semibold shrink-0`}
    >
      {initials || <Box className="w-4 h-4" />}
    </div>
  );
}

function ModelThumb({ model, size = 'sm' }) {
  const Icon = getModelIconComponent(model?.iconType);
  const dims =
    size === 'lg'
      ? 'w-20 h-20 rounded-xl'
      : size === 'md'
        ? 'w-10 h-10 rounded-lg'
        : 'w-7 h-7 rounded-md';
  const iconDims =
    size === 'lg' ? 'w-8 h-8' : size === 'md' ? 'w-5 h-5' : 'w-3.5 h-3.5';

  if (model?.previewImageUrl) {
    return (
      <img
        src={model.previewImageUrl}
        alt={model.name}
        className={`${dims} object-cover border border-[#E4E4E7] dark:border-[#27272A] shrink-0 bg-zinc-100 dark:bg-zinc-800`}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    );
  }

  return (
    <div
      className={`${dims} bg-[#F4F4F5] dark:bg-[#1C1C1F] border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center text-zinc-500 dark:text-zinc-400 shrink-0`}
    >
      <Icon className={`${iconDims} stroke-[1.6]`} />
    </div>
  );
}

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) || 'light';
    } catch {
      return 'light';
    }
  });
  const [users, setUsers] = useState(loadUsers);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const savedId = localStorage.getItem(SESSION_KEY);
      if (savedId) {
        const list = loadUsers();
        return list.find((u) => u.id === savedId) || null;
      }
    } catch {
      return null;
    }
    return null;
  });

  const [data, setData] = useState(() =>
    currentUser ? loadCompanyData(currentUser) : loadCompanyData(loadUsers()[0])
  );
  const [activeTab, setActiveTab] = useState('kanban'); // kanban | calculator | library | reports
  const [libraryTab, setLibraryTab] = useState('models'); // models | filaments

  // UI Overlays
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [drawerOrder, setDrawerOrder] = useState(null);
  const [previewModel, setPreviewModel] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState(null);
  const [draggedOrderId, setDraggedOrderId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {
      console.warn(e);
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch (e) {
      console.warn(e);
    }
  }, [users]);

  useEffect(() => {
    if (!currentUser) return;
    try {
      localStorage.setItem(getCompanyStorageKey(currentUser.id), JSON.stringify(data));
    } catch (e) {
      console.warn('Erro ao salvar dados da empresa:', e);
    }
  }, [data, currentUser]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  const handleLogin = (user) => {
    setCurrentUser(user);
    setData(loadCompanyData(user));
    setActiveTab('kanban');
    setDrawerOrder(null);
    try {
      localStorage.setItem(SESSION_KEY, user.id);
    } catch (e) {
      console.warn(e);
    }
  };

  const handleRegister = ({ storeName, email, password, logoDataUrl }) => {
    const newUser = {
      id: 'store-' + Date.now(),
      storeName: storeName.trim(),
      email: email.trim().toLowerCase(),
      password,
      logoDataUrl: logoDataUrl || ''
    };
    setUsers((prev) => [...prev, newUser]);
    handleLogin(newUser);
    showToast(`Loja "${newUser.storeName}" criada com sucesso!`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setDrawerOrder(null);
    setShowSettings(false);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (e) {
      console.warn(e);
    }
  };

  // Helpers
  const getFilament = (id) =>
    data.filaments.find((f) => f.id === id) || data.filaments[0] || null;
  const getModel = (id) => data.models.find((m) => m.id === id) || null;

  // CRUD Pedidos / Vendas
  const handleMoveOrder = (orderId, newStatus) => {
    setData((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: newStatus,
              completedAt: newStatus === 'done' ? new Date().toISOString() : o.completedAt
            }
          : o
      )
    }));
    setDrawerOrder((prev) =>
      prev && prev.id === orderId ? { ...prev, status: newStatus } : prev
    );
  };

  const handleSaveOrder = (payload) => {
    if (payload.id) {
      setData((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === payload.id ? { ...o, ...payload } : o))
      }));
      setDrawerOrder((prev) =>
        prev && prev.id === payload.id ? { ...prev, ...payload } : prev
      );
      showToast('Pedido atualizado.');
    } else {
      const newOrder = {
        ...payload,
        id: 'ord-' + Date.now(),
        createdAt: new Date().toISOString()
      };
      setData((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders]
      }));
      showToast('Venda / pedido adicionado ao Kanban.');
    }
    setShowOrderModal(false);
    setEditingOrder(null);
  };

  const handleDeleteOrder = (orderId) => {
    setData((prev) => ({
      ...prev,
      orders: prev.orders.filter((o) => o.id !== orderId)
    }));
    setDrawerOrder(null);
    showToast('Pedido removido.');
  };

  // CRUD Modelos
  const handleSaveModel = (model) => {
    if (model.id) {
      setData((prev) => ({
        ...prev,
        models: prev.models.map((m) => (m.id === model.id ? model : m))
      }));
      showToast('Modelo 3D atualizado.');
    } else {
      setData((prev) => ({
        ...prev,
        models: [{ ...model, id: 'mod-' + Date.now() }, ...prev.models]
      }));
      showToast('Modelo 3D salvo na biblioteca.');
    }
  };

  const handleDeleteModel = (id) => {
    setData((prev) => ({
      ...prev,
      models: prev.models.filter((m) => m.id !== id)
    }));
    showToast('Modelo removido.');
  };

  // CRUD Filamentos
  const handleSaveFilament = (fil) => {
    if (fil.id) {
      setData((prev) => ({
        ...prev,
        filaments: prev.filaments.map((f) => (f.id === fil.id ? fil : f))
      }));
      showToast('Filamento atualizado.');
    } else {
      setData((prev) => ({
        ...prev,
        filaments: [{ ...fil, id: 'fil-' + Date.now() }, ...prev.filaments]
      }));
      showToast('Filamento adicionado ao estoque.');
    }
  };

  const handleDeleteFilament = (id) => {
    if (data.filaments.length <= 1) {
      showToast('Mantenha ao menos 1 filamento cadastrado.');
      return;
    }
    setData((prev) => ({
      ...prev,
      filaments: prev.filaments.filter((f) => f.id !== id)
    }));
    showToast('Filamento removido.');
  };

  // Relatórios Financeiros
  const reportSummary = useMemo(() => {
    let revenue = 0;
    let totalCost = 0;
    let profit = 0;
    let totalGrams = 0;
    let totalHours = 0;

    const rows = data.orders.map((order) => {
      const fil = data.filaments.find((f) => f.id === order.filamentId) || data.filaments[0];
      const calc = calculateCosts({
        filament: fil,
        filamentGrams: order.filamentGrams,
        printHours: order.printHours,
        extraCost: order.extraCost,
        salePrice: order.salePrice,
        settings: data.settings
      });

      revenue += Number(order.salePrice) || 0;
      totalCost += calc.totalCost;
      profit += calc.profit;
      totalGrams += Number(order.filamentGrams) || 0;
      totalHours += Number(order.printHours) || 0;

      return {
        ...order,
        calc
      };
    });

    const chartData = rows.slice(0, 8).reverse().map((r) => ({
      name: r.title.length > 14 ? r.title.slice(0, 14) + '…' : r.title,
      Faturamento: Number((Number(r.salePrice) || 0).toFixed(2)),
      Custo: Number(r.calc.totalCost.toFixed(2)),
      Lucro: Number(r.calc.profit.toFixed(2))
    }));

    return {
      revenue,
      totalCost,
      profit,
      totalGrams,
      totalHours,
      count: rows.length,
      rows,
      chartData
    };
  }, [data.orders, data.filaments, data.settings]);

  const handleExportCSV = () => {
    const header = [
      'Pedido',
      'Cliente',
      'Status',
      'Gramas',
      'Horas',
      'Custo Filamento',
      'Custo Energia',
      'Extras',
      'Custo Total',
      'Venda',
      'Lucro'
    ];
    const lines = reportSummary.rows.map((r) => [
      `"${(r.title || '').replace(/"/g, '""')}"`,
      `"${(r.customerName || '').replace(/"/g, '""')}"`,
      r.status === 'done' ? 'Feito' : r.status === 'doing' ? 'Fazendo' : 'A Fazer',
      r.filamentGrams,
      r.printHours,
      r.calc.filamentCost.toFixed(2),
      r.calc.energyCost.toFixed(2),
      r.calc.extraCost.toFixed(2),
      r.calc.totalCost.toFixed(2),
      (Number(r.salePrice) || 0).toFixed(2),
      r.calc.profit.toFixed(2)
    ]);

    const csv = [header.join(';'), ...lines.map((l) => l.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-${(data.settings.studioName || 'printflow').toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Relatório CSV exportado.');
  };

  // Navegação
  const navItems = [
    { id: 'kanban', label: 'Produção', icon: LayoutGrid },
    { id: 'calculator', label: 'Calculadora', icon: Calculator },
    { id: 'library', label: 'Biblioteca', icon: Layers },
    { id: 'reports', label: 'Relatórios', icon: BarChart3 }
  ];

  // ==========================================================================
  // RENDERIZAÇÃO: TELA DE LOGIN / CADASTRO
  // ==========================================================================

  if (!currentUser) {
    return (
      <div className={theme === 'dark' ? 'dark' : ''}>
        <AuthScreen
          users={users}
          theme={theme}
          onToggleTheme={toggleTheme}
          onLogin={handleLogin}
          onRegister={handleRegister}
        />
      </div>
    );
  }

  // ==========================================================================
  // RENDERIZAÇÃO: APLICAÇÃO LOGADA
  // ==========================================================================

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 flex flex-col md:flex-row font-sans antialiased selection:bg-zinc-900 selection:text-white dark:selection:bg-zinc-100 dark:selection:text-zinc-900 transition-colors">
        <style>{`
          @media print {
            .no-print { display: none !important; }
            body { background: #FFFFFF !important; color: #18181B !important; }
            .print-area { width: 100% !important; max-width: 100% !important; padding: 0 !important; margin: 0 !important; }
          }
          .thin-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
          .thin-scroll::-webkit-scrollbar-track { background: transparent; }
          .thin-scroll::-webkit-scrollbar-thumb { background: #D4D4D8; border-radius: 999px; }
          .dark .thin-scroll::-webkit-scrollbar-thumb { background: #27272A; }
        `}</style>

        {/* SIDEBAR DESKTOP */}
        <aside className="no-print hidden md:flex md:flex-col md:w-56 lg:w-60 bg-white dark:bg-[#111113] border-r border-[#E4E4E7] dark:border-[#27272A] shrink-0 justify-between sticky top-0 h-screen transition-colors">
          <div>
            <div className="h-14 px-4 flex items-center justify-between gap-2 border-b border-[#E4E4E7] dark:border-[#27272A]">
              <div className="flex items-center gap-2.5 min-w-0">
                <StoreAvatar name={data.settings.studioName} logoDataUrl={data.settings.logoDataUrl} />
                <div className="leading-none min-w-0">
                  <span className="font-semibold text-[13px] tracking-tight text-[#18181B] dark:text-zinc-100 block truncate">
                    {data.settings.studioName}
                  </span>
                  <span className="text-[10px] text-zinc-400 tracking-wide uppercase">
                    Studio Manager
                  </span>
                </div>
              </div>
              <button
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
                className="p-1.5 rounded-md text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] transition-colors cursor-pointer shrink-0"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            <nav className="p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#F4F4F5] dark:bg-[#1C1C1F] text-[#18181B] dark:text-zinc-100'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 hover:bg-[#FAFAFA] dark:hover:bg-[#18181B]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 stroke-[1.75] ${isActive ? 'text-[#18181B] dark:text-zinc-100' : 'text-zinc-400'}`} />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-3 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-1.5">
            <div className="px-3 py-2 rounded-md bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-between mb-1">
              <span className="flex items-center gap-1.5 truncate">
                <Zap className="w-3 h-3 text-zinc-400 shrink-0" />
                {data.settings.printerWatts}W · R$ {Number(data.settings.kwhPrice).toFixed(2).replace('.', ',')}/kWh
              </span>
            </div>
            <button
              onClick={() => setShowSettings(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 hover:bg-[#FAFAFA] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 stroke-[1.75] text-zinc-400" />
              Configurações
            </button>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50/60 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 stroke-[1.75]" />
              Sair da loja
            </button>
          </div>
        </aside>

        {/* CONTEÚDO PRINCIPAL */}
        <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
          <header className="no-print h-14 bg-white/80 dark:bg-[#111113]/85 backdrop-blur-md border-b border-[#E4E4E7] dark:border-[#27272A] px-4 md:px-8 flex items-center justify-between sticky top-0 z-20 transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <div className="md:hidden">
                <StoreAvatar name={data.settings.studioName} logoDataUrl={data.settings.logoDataUrl} />
              </div>
              <h1 className="text-[15px] font-semibold tracking-tight text-[#18181B] dark:text-zinc-100 truncate">
                {activeTab === 'kanban' && 'Produção'}
                {activeTab === 'calculator' && 'Nova Venda & Calculadora'}
                {activeTab === 'library' && 'Modelos & Filamentos'}
                {activeTab === 'reports' && 'Relatórios Financeiros'}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              {activeTab === 'kanban' && (
                <div className="hidden sm:flex items-center relative mr-1">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar peça ou cliente..."
                    className="pl-8 pr-3 py-1.5 text-[12px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md w-48 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600 transition-colors placeholder:text-zinc-400"
                  />
                </div>
              )}

              <button
                onClick={toggleTheme}
                className="md:hidden p-2 rounded-md text-zinc-500 dark:text-zinc-400 hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] transition-colors"
                title="Alternar tema"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                onClick={() => setShowSettings(true)}
                className="md:hidden p-2 rounded-md text-zinc-500 dark:text-zinc-400 hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] transition-colors"
                title="Configurações"
              >
                <Settings className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  setEditingOrder(null);
                  setShowOrderModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#18181B] dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-900 text-[12px] font-medium rounded-md transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.2]" />
                <span className="hidden sm:inline">Novo Pedido / Venda</span>
                <span className="sm:hidden">Novo</span>
              </button>
            </div>
          </header>

          <main className="print-area flex-1 p-4 md:p-8 max-w-[1400px] w-full mx-auto">
            {activeTab === 'kanban' && (
              <KanbanView
                orders={data.orders.filter((o) => {
                  if (!searchQuery.trim()) return true;
                  const q = searchQuery.toLowerCase();
                  return (
                    o.title.toLowerCase().includes(q) ||
                    (o.customerName || '').toLowerCase().includes(q)
                  );
                })}
                getFilament={getFilament}
                getModel={getModel}
                settings={data.settings}
                onMoveOrder={handleMoveOrder}
                onSelectOrder={setDrawerOrder}
                onPreviewModel={setPreviewModel}
                draggedOrderId={draggedOrderId}
                setDraggedOrderId={setDraggedOrderId}
                dragOverCol={dragOverCol}
                setDragOverCol={setDragOverCol}
              />
            )}

            {activeTab === 'calculator' && (
              <div className="max-w-4xl mx-auto">
                <div className="mb-6">
                  <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
                    Calcule o custo real de filamento e energia elétrica com base nas configurações da sua impressora e registre a venda direto no Kanban.
                  </p>
                </div>
                <OrderCalculatorForm
                  models={data.models}
                  filaments={data.filaments}
                  settings={data.settings}
                  onSave={(payload) => {
                    handleSaveOrder(payload);
                    setActiveTab('kanban');
                  }}
                />
              </div>
            )}

            {activeTab === 'library' && (
              <LibraryView
                libraryTab={libraryTab}
                setLibraryTab={setLibraryTab}
                models={data.models}
                filaments={data.filaments}
                onSaveModel={handleSaveModel}
                onDeleteModel={handleDeleteModel}
                onSaveFilament={handleSaveFilament}
                onDeleteFilament={handleDeleteFilament}
                onPreviewModel={setPreviewModel}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                summary={reportSummary}
                getFilament={getFilament}
                settings={data.settings}
                theme={theme}
                onExportCSV={handleExportCSV}
              />
            )}
          </main>
        </div>

        {/* BARRA INFERIOR MOBILE */}
        <nav className="no-print md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md border-t border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-around px-2 py-2 z-30">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-md text-[10px] font-medium transition-colors ${
                  isActive ? 'text-[#18181B] dark:text-zinc-100' : 'text-zinc-400'
                }`}
              >
                <Icon className="w-4 h-4 stroke-[1.9]" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* MODAL: NOVO PEDIDO / EDITAR */}
        {showOrderModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl w-full max-w-4xl shadow-xl overflow-hidden my-auto">
              <div className="px-6 py-4 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#18181B] dark:text-zinc-100">
                    {editingOrder ? 'Editar Pedido / Venda' : 'Novo Pedido / Venda'}
                  </h2>
                  <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
                    Cálculo automático de filamento, energia e lucro líquido.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowOrderModal(false);
                    setEditingOrder(null);
                  }}
                  className="p-1.5 rounded-md text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 max-h-[80vh] overflow-y-auto thin-scroll">
                <OrderCalculatorForm
                  initialOrder={editingOrder}
                  models={data.models}
                  filaments={data.filaments}
                  settings={data.settings}
                  onCancel={() => {
                    setShowOrderModal(false);
                    setEditingOrder(null);
                  }}
                  onSave={handleSaveOrder}
                />
              </div>
            </div>
          </div>
        )}

        {/* MODAL: PRÉ-VISUALIZAÇÃO DO MODELO 3D */}
        {previewModel && (
          <ModelPreviewModal
            model={previewModel}
            filament={getFilament(previewModel.defaultFilamentId)}
            settings={data.settings}
            onClose={() => setPreviewModel(null)}
          />
        )}

        {/* DRAWER LATERAL: DETALHES DO PEDIDO */}
        {drawerOrder && (
          <OrderDrawer
            order={drawerOrder}
            model={getModel(drawerOrder.modelId)}
            filament={getFilament(drawerOrder.filamentId)}
            settings={data.settings}
            onClose={() => setDrawerOrder(null)}
            onMove={handleMoveOrder}
            onPreviewModel={setPreviewModel}
            onEdit={() => {
              setEditingOrder(drawerOrder);
              setShowOrderModal(true);
            }}
            onDelete={() => handleDeleteOrder(drawerOrder.id)}
          />
        )}

        {/* MODAL: CONFIGURAÇÕES */}
        {showSettings && (
          <SettingsModal
            settings={data.settings}
            onClose={() => setShowSettings(false)}
            onSave={(newSettings) => {
              setData((prev) => ({ ...prev, settings: newSettings }));
              setUsers((prev) =>
                prev.map((u) =>
                  u.id === currentUser.id
                    ? { ...u, storeName: newSettings.studioName, logoDataUrl: newSettings.logoDataUrl || '' }
                    : u
                )
              );
              setCurrentUser((prev) =>
                prev
                  ? { ...prev, storeName: newSettings.studioName, logoDataUrl: newSettings.logoDataUrl || '' }
                  : prev
              );
              setShowSettings(false);
              showToast('Configurações salvas. Custos atualizados.');
            }}
          />
        )}

        {/* TOAST DISCRETO */}
        {toast && (
          <div className="no-print fixed bottom-16 md:bottom-6 right-6 z-50 bg-[#18181B] dark:bg-zinc-100 text-white dark:text-zinc-900 text-[12px] font-medium px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 0. TELA DE LOGIN / CADASTRO DE NOVA EMPRESA
// ============================================================================

function AuthScreen({ users, theme, onToggleTheme, onLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'login') {
      const found = users.find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
      );
      if (!found) {
        setError('E-mail ou senha inválidos.');
        return;
      }
      onLogin(found);
    } else {
      if (!storeName.trim()) {
        setError('Informe o nome da sua loja ou estúdio.');
        return;
      }
      if (password !== confirmPassword) {
        setError('As senhas não coincidem. Verifique e tente novamente.');
        return;
      }
      const exists = users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (exists) {
        setError('Já existe uma loja cadastrada com este e-mail.');
        return;
      }
      onRegister({ storeName, email, password, logoDataUrl: '' });
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 flex flex-col items-center justify-center p-4 transition-colors">
      <button
        onClick={onToggleTheme}
        title={theme === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
        className="fixed top-4 right-4 p-2 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 transition-colors cursor-pointer"
      >
        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="w-10 h-10 rounded-xl bg-[#18181B] dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center mx-auto mb-3 shadow-xs">
            <Box className="w-5 h-5" />
          </div>
          <h1 className="text-[18px] font-semibold tracking-tight">PrintFlow 3D</h1>
          <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-0.5">
            {mode === 'login' ? 'Acesse o painel da sua loja' : 'Crie a conta da sua empresa'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-6 shadow-xs">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F4F5] dark:bg-[#1C1C1F] rounded-lg mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-1.5 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-1.5 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
              }`}
            >
              Criar conta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-[12px] font-medium mb-1">Nome da loja</label>
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="Ex: Studio Camada 3D"
                  className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
                />
              </div>
            )}

            <div>
              <label className="block text-[12px] font-medium mb-1">E-mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contato@sualoja.com"
                className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium mb-1">Senha</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-[12px] font-medium mb-1">Confirmar senha</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
                />
              </div>
            )}

            {error && (
              <p className="text-[12px] text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-[13px] font-medium text-white dark:text-zinc-900 bg-[#18181B] dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md transition-colors cursor-pointer"
            >
              {mode === 'login' ? 'Entrar no painel' : 'Criar minha loja'}
            </button>
          </form>
        </div>

        <p className="text-center text-[11px] text-zinc-400 mt-5">
          Dados salvos localmente por loja (pronto para conectar no Firebase Auth/Firestore).
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// 1. KANBAN DE PRODUÇÃO
// ============================================================================

function KanbanView({
  orders,
  getFilament,
  getModel,
  settings,
  onMoveOrder,
  onSelectOrder,
  onPreviewModel,
  draggedOrderId,
  setDraggedOrderId,
  dragOverCol,
  setDragOverCol
}) {
  const columns = [
    { id: 'todo', label: 'A Fazer', dot: 'bg-zinc-400' },
    { id: 'doing', label: 'Fazendo', dot: 'bg-amber-500' },
    { id: 'done', label: 'Feito', dot: 'bg-emerald-500' }
  ];

  const colOrder = ['todo', 'doing', 'done'];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
      {columns.map((col) => {
        const colOrders = orders.filter((o) => o.status === col.id);
        const isOver = dragOverCol === col.id;

        return (
          <div
            key={col.id}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverCol(col.id);
            }}
            onDragLeave={() => setDragOverCol(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOverCol(null);
              if (draggedOrderId) {
                onMoveOrder(draggedOrderId, col.id);
                setDraggedOrderId(null);
              }
            }}
            className={`rounded-xl border transition-colors min-h-[300px] flex flex-col ${
              isOver
                ? 'bg-[#F4F4F5] dark:bg-[#1C1C1F] border-zinc-400 dark:border-zinc-500 border-dashed'
                : 'bg-[#F4F4F5]/60 dark:bg-[#111113]/60 border-[#E4E4E7] dark:border-[#27272A]'
            }`}
          >
            <div className="px-4 py-3 flex items-center justify-between border-b border-[#E4E4E7]/70 dark:border-[#27272A]">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                <h2 className="text-[12px] font-semibold tracking-tight text-[#18181B] dark:text-zinc-100">
                  {col.label}
                </h2>
              </div>
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] px-1.5 py-0.5 rounded-md">
                {colOrders.length}
              </span>
            </div>

            <div className="p-3 space-y-2.5 flex-1">
              {colOrders.length === 0 ? (
                <div className="text-center py-8 text-[12px] text-zinc-400">
                  Nenhum pedido aqui
                </div>
              ) : (
                colOrders.map((order) => {
                  const fil = getFilament(order.filamentId);
                  const model = getModel(order.modelId);
                  const calc = calculateCosts({
                    filament: fil,
                    filamentGrams: order.filamentGrams,
                    printHours: order.printHours,
                    extraCost: order.extraCost,
                    salePrice: order.salePrice,
                    settings
                  });
                  const colIdx = colOrder.indexOf(col.id);

                  return (
                    <div
                      key={order.id}
                      draggable
                      onDragStart={() => setDraggedOrderId(order.id)}
                      onDragEnd={() => {
                        setDraggedOrderId(null);
                        setDragOverCol(null);
                      }}
                      onClick={() => onSelectOrder(order)}
                      className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] hover:border-zinc-300 dark:hover:border-zinc-600 rounded-lg p-3.5 cursor-pointer transition-all shadow-[0_1px_2px_rgba(0,0,0,0.03)] group"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <h3 className="text-[13px] font-medium text-[#18181B] dark:text-zinc-100 leading-snug truncate">
                            {order.title}
                          </h3>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                            {order.customerName || 'Cliente não informado'}
                          </p>
                        </div>
                        {model && (
                          <button
                            type="button"
                            title="Pré-visualizar modelo 3D"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPreviewModel(model);
                            }}
                            className="p-1 rounded-md text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] transition-colors shrink-0 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400 mb-3">
                        {fil && (
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="w-2 h-2 rounded-full border border-zinc-300 dark:border-zinc-600"
                              style={{ backgroundColor: fil.colorHex }}
                            />
                            {fil.material}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Scale className="w-3 h-3 text-zinc-400" />
                          {order.filamentGrams}g
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-zinc-400" />
                          {order.printHours}h
                        </span>
                      </div>

                      <div className="pt-2.5 border-t border-[#F4F4F5] dark:border-[#27272A] flex items-center justify-between">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="font-semibold text-[#18181B] dark:text-zinc-100">
                            {formatBRL(order.salePrice)}
                          </span>
                          <span
                            className={`font-medium ${
                              calc.profit >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-red-500'
                            }`}
                          >
                            {calc.profit >= 0 ? '+' : ''}
                            {formatBRL(calc.profit)}
                          </span>
                        </div>

                        <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100">
                          {colIdx > 0 && (
                            <button
                              type="button"
                              title="Mover para coluna anterior"
                              onClick={(e) => {
                                e.stopPropagation();
                                onMoveOrder(order.id, colOrder[colIdx - 1]);
                              }}
                              className="p-1 rounded hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {colIdx < colOrder.length - 1 && (
                            <button
                              type="button"
                              title="Avançar para próxima coluna"
                              onClick={(e) => {
                                e.stopPropagation();
                                onMoveOrder(order.id, colOrder[colIdx + 1]);
                              }}
                              className="p-1 rounded hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ============================================================================
// 2. CALCULADORA DE VENDA & FORMULÁRIO DE PEDIDO
// ============================================================================

function OrderCalculatorForm({ initialOrder, models, filaments, settings, onSave, onCancel }) {
  const [modelId, setModelId] = useState(initialOrder?.modelId || '');
  const [title, setTitle] = useState(initialOrder?.title || '');
  const [customerName, setCustomerName] = useState(initialOrder?.customerName || '');
  const [filamentId, setFilamentId] = useState(initialOrder?.filamentId || filaments[0]?.id || '');
  const [status, setStatus] = useState(initialOrder?.status || 'todo');
  const [filamentGrams, setFilamentGrams] = useState(initialOrder?.filamentGrams ?? 120);
  const [printHours, setPrintHours] = useState(initialOrder?.printHours ?? 3.5);
  const [extraCost, setExtraCost] = useState(initialOrder?.extraCost ?? 0);
  const [salePrice, setSalePrice] = useState(initialOrder?.salePrice ?? 65);
  const [modelUrl, setModelUrl] = useState(initialOrder?.modelUrl || '');
  const [notes, setNotes] = useState(initialOrder?.notes || '');

  const selectedFilament = filaments.find((f) => f.id === filamentId) || filaments[0];
  const calc = calculateCosts({
    filament: selectedFilament,
    filamentGrams,
    printHours,
    extraCost,
    salePrice,
    settings
  });

  const handleSelectModel = (id) => {
    setModelId(id);
    const found = models.find((m) => m.id === id);
    if (found) {
      if (!title) setTitle(found.name);
      setFilamentGrams(found.defaultGrams);
      setPrintHours(found.defaultPrintHours);
      if (found.defaultFilamentId) setFilamentId(found.defaultFilamentId);
      if (found.externalUrl) setModelUrl(found.externalUrl);
      if (found.notes && !notes) setNotes(found.notes);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...(initialOrder?.id ? { id: initialOrder.id } : {}),
      modelId,
      title: title.trim(),
      customerName: customerName.trim(),
      filamentId,
      status,
      filamentGrams: Number(filamentGrams) || 0,
      printHours: Number(printHours) || 0,
      extraCost: Number(extraCost) || 0,
      salePrice: Number(salePrice) || 0,
      modelUrl: modelUrl.trim(),
      notes: notes.trim()
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-5 space-y-4">
        <div>
          <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-1.5">
            Preencher com Modelo 3D Salvo
          </label>
          <select
            value={modelId}
            onChange={(e) => handleSelectModel(e.target.value)}
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
          >
            <option value="">Selecionar modelo (opcional)...</option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.defaultGrams}g · {m.defaultPrintHours}h)
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12px] font-medium mb-1">Nome da peça / pedido</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Vaso Espiral 18cm"
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Cliente</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Ex: João Silva"
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12px] font-medium mb-1">Filamento</label>
            <select
              value={filamentId}
              onChange={(e) => setFilamentId(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            >
              {filaments.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.material}) — {formatBRL(f.spoolPrice)}/{f.spoolWeightGrams}g
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Etapa no Kanban</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            >
              <option value="todo">A Fazer</option>
              <option value="doing">Fazendo</option>
              <option value="done">Feito</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[12px] font-medium mb-1">Filamento (g)</label>
            <input
              type="number"
              min="0"
              step="1"
              value={filamentGrams}
              onChange={(e) => setFilamentGrams(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Tempo (h)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={printHours}
              onChange={(e) => setPrintHours(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Extras (R$)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={extraCost}
              onChange={(e) => setExtraCost(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Venda (R$)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              className="w-full px-3 py-2 text-[13px] font-semibold bg-[#FAFAFA] dark:bg-[#09090B] border border-zinc-400 dark:border-zinc-500 rounded-md focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">
            Link do modelo 3D (MakerWorld, Printables, Drive...)
          </label>
          <input
            type="url"
            value={modelUrl}
            onChange={(e) => setModelUrl(e.target.value)}
            placeholder="https://..."
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
          />
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">Observações</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Acabamento, prazo, detalhes de entrega..."
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600 resize-none"
          />
        </div>
      </div>

      {/* Resumo Financeiro em tempo real */}
      <div className="lg:col-span-5 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-5 flex flex-col justify-between space-y-5 lg:sticky lg:top-20">
        <div>
          <h3 className="text-[12px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-4">
            Resumo do Cálculo
          </h3>
          <div className="space-y-2.5 text-[13px]">
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">Custo de filamento ({filamentGrams}g)</span>
              <span className="font-medium">{formatBRL(calc.filamentCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">Custo de energia ({printHours}h)</span>
              <span className="font-medium">{formatBRL(calc.energyCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">Custos extras</span>
              <span className="font-medium">{formatBRL(calc.extraCost)}</span>
            </div>
            <div className="pt-2.5 border-t border-[#E4E4E7] dark:border-[#27272A] flex justify-between">
              <span className="font-medium">Custo total</span>
              <span className="font-semibold">{formatBRL(calc.totalCost)}</span>
            </div>
          </div>

          <div className="mt-5 p-4 rounded-xl bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A]">
            <div className="flex items-center justify-between text-[12px] text-zinc-500 dark:text-zinc-400 mb-1">
              <span>Lucro líquido estimado</span>
              <span className={calc.marginPercent >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-red-500 font-medium'}>
                Margem {calc.marginPercent.toFixed(1)}%
              </span>
            </div>
            <div
              className={`text-[24px] font-semibold tracking-tight ${
                calc.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
              }`}
            >
              {formatBRL(calc.profit)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-2.5 text-[13px] font-medium text-zinc-600 dark:text-zinc-300 border border-[#E4E4E7] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] rounded-md cursor-pointer transition-colors"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            className="flex-1 py-2.5 text-[13px] font-medium text-white dark:text-zinc-900 bg-[#18181B] dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md cursor-pointer transition-colors"
          >
            {initialOrder?.id ? 'Salvar alterações' : 'Registrar pedido'}
          </button>
        </div>
      </div>
    </form>
  );
}

// ============================================================================
// 3. BIBLIOTECA (MODELOS 3D & FILAMENTOS)
// ============================================================================

function LibraryView({
  libraryTab,
  setLibraryTab,
  models,
  filaments,
  onSaveModel,
  onDeleteModel,
  onSaveFilament,
  onDeleteFilament,
  onPreviewModel
}) {
  const [showModelForm, setShowModelForm] = useState(false);
  const [editingModel, setEditingModel] = useState(null);
  const [showFilForm, setShowFilForm] = useState(false);
  const [editingFil, setEditingFil] = useState(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-[#F4F4F5] dark:bg-[#1C1C1F] rounded-lg border border-[#E4E4E7] dark:border-[#27272A]">
          <button
            onClick={() => setLibraryTab('models')}
            className={`px-3.5 py-1.5 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
              libraryTab === 'models'
                ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
            }`}
          >
            Modelos 3D ({models.length})
          </button>
          <button
            onClick={() => setLibraryTab('filaments')}
            className={`px-3.5 py-1.5 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
              libraryTab === 'filaments'
                ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
            }`}
          >
            Filamentos ({filaments.length})
          </button>
        </div>

        <button
          onClick={() => {
            if (libraryTab === 'models') {
              setEditingModel(null);
              setShowModelForm(true);
            } else {
              setEditingFil(null);
              setShowFilForm(true);
            }
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium bg-[#18181B] dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-md hover:bg-zinc-800 dark:hover:bg-white cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {libraryTab === 'models' ? 'Novo Modelo' : 'Novo Filamento'}
        </button>
      </div>

      {libraryTab === 'models' ? (
        models.length === 0 ? (
          <div className="bg-white dark:bg-[#111113] border border-dashed border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-10 text-center text-[13px] text-zinc-400">
            Nenhum modelo 3D salvo ainda. Clique em "Novo Modelo" para começar.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {models.map((mod) => {
              const fil = filaments.find((f) => f.id === mod.defaultFilamentId);
              const domain = getDomainFromUrl(mod.externalUrl);
              return (
                <div
                  key={mod.id}
                  className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <ModelThumb model={mod} size="md" />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-[13px] font-semibold text-[#18181B] dark:text-zinc-100 truncate">
                        {mod.name}
                      </h3>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                        <span>{mod.defaultGrams}g</span>
                        <span>·</span>
                        <span>{mod.defaultPrintHours}h</span>
                        {fil && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <span
                                className="w-2 h-2 rounded-full border border-zinc-300 dark:border-zinc-600"
                                style={{ backgroundColor: fil.colorHex }}
                              />
                              {fil.material}
                            </span>
                          </>
                        )}
                      </div>
                      {domain && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400 mt-1.5">
                          <Link2 className="w-2.5 h-2.5" />
                          {domain}
                        </span>
                      )}
                    </div>
                  </div>

                  {mod.notes && (
                    <p className="text-[12px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                      {mod.notes}
                    </p>
                  )}

                  <div className="pt-2.5 border-t border-[#F4F4F5] dark:border-[#27272A] flex items-center justify-between">
                    <button
                      onClick={() => onPreviewModel(mod)}
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-zinc-600 dark:text-zinc-300 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Pré-visualizar
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingModel(mod);
                          setShowModelForm(true);
                        }}
                        className="p-1.5 text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 rounded-md hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteModel(mod.id)}
                        className="p-1.5 text-zinc-400 hover:text-red-500 rounded-md hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filaments.map((fil) => (
            <div
              key={fil.id}
              className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shrink-0"
                  style={{ backgroundColor: fil.colorHex }}
                />
                <div className="min-w-0">
                  <h3 className="text-[13px] font-semibold truncate">{fil.name}</h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {fil.brand} · {fil.material} · {fil.spoolWeightGrams}g
                  </p>
                  <p className="text-[12px] font-medium mt-0.5">{formatBRL(fil.spoolPrice)}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setEditingFil(fil);
                    setShowFilForm(true);
                  }}
                  className="p-1.5 text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 rounded-md hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onDeleteFilament(fil.id)}
                  className="p-1.5 text-zinc-400 hover:text-red-500 rounded-md hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModelForm && (
        <ModelFormModal
          initialModel={editingModel}
          filaments={filaments}
          onClose={() => {
            setShowModelForm(false);
            setEditingModel(null);
          }}
          onSave={(m) => {
            onSaveModel(m);
            setShowModelForm(false);
            setEditingModel(null);
          }}
        />
      )}

      {showFilForm && (
        <FilamentFormModal
          initialFil={editingFil}
          onClose={() => {
            setShowFilForm(false);
            setEditingFil(null);
          }}
          onSave={(f) => {
            onSaveFilament(f);
            setShowFilForm(false);
            setEditingFil(null);
          }}
        />
      )}
    </div>
  );
}

function ModelFormModal({ initialModel, filaments, onClose, onSave }) {
  const [name, setName] = useState(initialModel?.name || '');
  const [externalUrl, setExternalUrl] = useState(initialModel?.externalUrl || '');
  const [previewImageUrl, setPreviewImageUrl] = useState(initialModel?.previewImageUrl || '');
  const [iconType, setIconType] = useState(initialModel?.iconType || 'box');
  const [defaultGrams, setDefaultGrams] = useState(initialModel?.defaultGrams ?? 100);
  const [defaultPrintHours, setDefaultPrintHours] = useState(initialModel?.defaultPrintHours ?? 3);
  const [defaultFilamentId, setDefaultFilamentId] = useState(
    initialModel?.defaultFilamentId || filaments[0]?.id || ''
  );
  const [notes, setNotes] = useState(initialModel?.notes || '');

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            ...(initialModel?.id ? { id: initialModel.id } : {}),
            name: name.trim(),
            externalUrl: externalUrl.trim(),
            previewImageUrl: previewImageUrl.trim(),
            iconType,
            defaultGrams: Number(defaultGrams) || 0,
            defaultPrintHours: Number(defaultPrintHours) || 0,
            defaultFilamentId,
            notes: notes.trim()
          });
        }}
        className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl w-full max-w-md shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto thin-scroll"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold">
            {initialModel ? 'Editar Modelo 3D' : 'Novo Modelo 3D'}
          </h3>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">Nome do modelo</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          />
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">Link externo (MakerWorld, Printables, Drive)</label>
          <input
            type="url"
            value={externalUrl}
            onChange={(e) => setExternalUrl(e.target.value)}
            placeholder="https://..."
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          />
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">URL da imagem de preview (opcional)</label>
          <input
            type="url"
            value={previewImageUrl}
            onChange={(e) => setPreviewImageUrl(e.target.value)}
            placeholder="https://.../foto.jpg"
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          />
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1.5">Ícone do modelo</label>
          <div className="flex flex-wrap gap-1.5">
            {MODEL_ICONS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                title={label}
                onClick={() => setIconType(id)}
                className={`p-2 rounded-md border transition-colors cursor-pointer ${
                  iconType === id
                    ? 'bg-[#18181B] dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent'
                    : 'bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-500 border-[#E4E4E7] dark:border-[#27272A]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium mb-1">Peso padrão (g)</label>
            <input
              type="number"
              min="0"
              value={defaultGrams}
              onChange={(e) => setDefaultGrams(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Tempo padrão (h)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={defaultPrintHours}
              onChange={(e) => setDefaultPrintHours(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">Filamento padrão</label>
          <select
            value={defaultFilamentId}
            onChange={(e) => setDefaultFilamentId(e.target.value)}
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          >
            {filaments.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.material})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">Notas de impressão</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md resize-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[13px] text-zinc-600 dark:text-zinc-300 border border-[#E4E4E7] dark:border-[#27272A] rounded-md cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-[13px] font-medium text-white dark:text-zinc-900 bg-[#18181B] dark:bg-zinc-100 rounded-md cursor-pointer"
          >
            Salvar modelo
          </button>
        </div>
      </form>
    </div>
  );
}

function FilamentFormModal({ initialFil, onClose, onSave }) {
  const [name, setName] = useState(initialFil?.name || '');
  const [brand, setBrand] = useState(initialFil?.brand || '');
  const [material, setMaterial] = useState(initialFil?.material || 'PLA');
  const [colorHex, setColorHex] = useState(initialFil?.colorHex || '#18181B');
  const [spoolWeightGrams, setSpoolWeightGrams] = useState(initialFil?.spoolWeightGrams ?? 1000);
  const [spoolPrice, setSpoolPrice] = useState(initialFil?.spoolPrice ?? 115);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            ...(initialFil?.id ? { id: initialFil.id } : {}),
            name: name.trim(),
            brand: brand.trim(),
            material,
            colorHex,
            spoolWeightGrams: Math.max(1, Number(spoolWeightGrams) || 1000),
            spoolPrice: Math.max(0, Number(spoolPrice) || 0)
          });
        }}
        className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl w-full max-w-sm shadow-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold">
            {initialFil ? 'Editar Filamento' : 'Novo Filamento'}
          </h3>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium mb-1">Nome / Cor</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Preto Matte"
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Marca</label>
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Ex: Voolt3D"
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium mb-1">Material</label>
            <select
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            >
              <option value="PLA">PLA</option>
              <option value="PLA+">PLA+</option>
              <option value="PETG">PETG</option>
              <option value="ABS">ABS</option>
              <option value="TPU">TPU</option>
              <option value="ASA">ASA</option>
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Cor visual</label>
            <input
              type="color"
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value)}
              className="w-full h-[38px] p-1 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium mb-1">Peso do rolo (g)</label>
            <input
              type="number"
              min="1"
              value={spoolWeightGrams}
              onChange={(e) => setSpoolWeightGrams(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Preço do rolo (R$)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={spoolPrice}
              onChange={(e) => setSpoolPrice(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[13px] text-zinc-600 dark:text-zinc-300 border border-[#E4E4E7] dark:border-[#27272A] rounded-md cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-[13px] font-medium text-white dark:text-zinc-900 bg-[#18181B] dark:bg-zinc-100 rounded-md cursor-pointer"
          >
            Salvar
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// 4. RELATÓRIOS FINANCEIROS
// ============================================================================

function ReportsView({ summary, theme, onExportCSV }) {
  const isDark = theme === 'dark';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
          Visão consolidada de {summary.count} pedido(s) registrado(s).
        </p>
        <div className="no-print flex items-center gap-2">
          <button
            onClick={onExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] hover:border-zinc-400 dark:hover:border-zinc-600 rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium bg-[#18181B] dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-md cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
            Faturamento
          </span>
          <p className="text-[22px] font-semibold mt-1 tracking-tight">{formatBRL(summary.revenue)}</p>
        </div>
        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
            Custo Total
          </span>
          <p className="text-[22px] font-semibold mt-1 tracking-tight">{formatBRL(summary.totalCost)}</p>
        </div>
        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
            Lucro Líquido
          </span>
          <p className={`text-[22px] font-semibold mt-1 tracking-tight ${summary.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
            {formatBRL(summary.profit)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
            Filamento Gasto
          </span>
          <p className="text-[22px] font-semibold mt-1 tracking-tight">
            {(summary.totalGrams / 1000).toFixed(2)} kg
          </p>
        </div>
      </div>

      {/* Gráfico */}
      {summary.chartData.length > 0 && (
        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-5">
          <h3 className="text-[13px] font-semibold mb-4">Faturamento vs Custo vs Lucro</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.chartData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#27272A' : '#E4E4E7'} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: isDark ? '#A1A1AA' : '#71717A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: isDark ? '#A1A1AA' : '#71717A' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => formatBRL(v)}
                  contentStyle={{
                    backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                    borderColor: isDark ? '#27272A' : '#E4E4E7',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="Faturamento" fill={isDark ? '#E4E4E7' : '#18181B'} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Custo" fill={isDark ? '#52525B' : '#A1A1AA'} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Lucro" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tabela */}
      <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl overflow-hidden">
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-[#FAFAFA] dark:bg-[#09090B] border-b border-[#E4E4E7] dark:border-[#27272A] text-zinc-500 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-medium">Peça</th>
                <th className="px-4 py-3 font-medium">Cliente</th>
                <th className="px-4 py-3 font-medium text-right">Filamento</th>
                <th className="px-4 py-3 font-medium text-right">Energia</th>
                <th className="px-4 py-3 font-medium text-right">Venda</th>
                <th className="px-4 py-3 font-medium text-right">Lucro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5] dark:divide-[#27272A]">
              {summary.rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-zinc-400">
                    Nenhuma venda registrada ainda.
                  </td>
                </tr>
              ) : (
                summary.rows.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAFAFA] dark:hover:bg-[#18181B]/60">
                    <td className="px-4 py-3 font-medium">{r.title}</td>
                    <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400">{r.customerName || '—'}</td>
                    <td className="px-4 py-3 text-right">{formatBRL(r.calc.filamentCost)}</td>
                    <td className="px-4 py-3 text-right">{formatBRL(r.calc.energyCost)}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatBRL(r.salePrice)}</td>
                    <td className={`px-4 py-3 text-right font-semibold ${r.calc.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                      {formatBRL(r.calc.profit)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODAL: PRÉ-VISUALIZAÇÃO DO MODELO 3D
// ============================================================================

function ModelPreviewModal({ model, filament, settings, onClose }) {
  const domain = getDomainFromUrl(model.externalUrl);
  const est = calculateCosts({
    filament,
    filamentGrams: model.defaultGrams,
    printHours: model.defaultPrintHours,
    extraCost: 0,
    salePrice: 0,
    settings
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl w-full max-w-md shadow-xl p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <ModelThumb model={model} size="lg" />
            <div className="min-w-0">
              <h3 className="text-[16px] font-semibold leading-snug">{model.name}</h3>
              {domain && (
                <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 mt-1">
                  <Link2 className="w-3 h-3" />
                  {domain}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
            <span className="block text-[10px] text-zinc-400 uppercase">Filamento</span>
            <span className="text-[13px] font-semibold">{model.defaultGrams}g</span>
          </div>
          <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
            <span className="block text-[10px] text-zinc-400 uppercase">Tempo</span>
            <span className="text-[13px] font-semibold">{model.defaultPrintHours}h</span>
          </div>
          <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
            <span className="block text-[10px] text-zinc-400 uppercase">Custo est.</span>
            <span className="text-[13px] font-semibold">{formatBRL(est.totalCost)}</span>
          </div>
        </div>

        {model.notes && (
          <div className="text-[12px] text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-3">
            {model.notes}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-[12px] font-medium text-zinc-600 dark:text-zinc-300 border border-[#E4E4E7] dark:border-[#27272A] rounded-md cursor-pointer"
          >
            Fechar
          </button>
          {model.externalUrl && (
            <a
              href={model.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-medium text-white dark:text-zinc-900 bg-[#18181B] dark:bg-zinc-100 rounded-md hover:bg-zinc-800 dark:hover:bg-white"
            >
              Abrir modelo externo
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// DRAWER DE DETALHES DO PEDIDO
// ============================================================================

function OrderDrawer({ order, model, filament, settings, onClose, onMove, onPreviewModel, onEdit, onDelete }) {
  const calc = calculateCosts({
    filament,
    filamentGrams: order.filamentGrams,
    printHours: order.printHours,
    extraCost: order.extraCost,
    salePrice: order.salePrice,
    settings
  });

  const statusSteps = [
    { id: 'todo', label: 'A Fazer' },
    { id: 'doing', label: 'Fazendo' },
    { id: 'done', label: 'Feito' }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex justify-end" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#111113] border-l border-[#E4E4E7] dark:border-[#27272A] h-full shadow-2xl flex flex-col"
      >
        <div className="px-6 py-4 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold truncate">{order.title}</h2>
            <p className="text-[12px] text-zinc-500 dark:text-zinc-400 truncate">
              {order.customerName || 'Cliente não informado'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto thin-scroll p-6 space-y-5">
          {/* Status */}
          <div>
            <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-2">
              Status de Produção
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F4F4F5] dark:bg-[#1C1C1F] rounded-lg">
              {statusSteps.map((st) => (
                <button
                  key={st.id}
                  onClick={() => onMove(order.id, st.id)}
                  className={`py-1.5 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
                    order.status === st.id
                      ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Financeiro */}
          <div className="p-4 rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] space-y-2 text-[13px]">
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">Filamento ({order.filamentGrams}g)</span>
              <span>{formatBRL(calc.filamentCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">Energia ({order.printHours}h)</span>
              <span>{formatBRL(calc.energyCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">Extras</span>
              <span>{formatBRL(calc.extraCost)}</span>
            </div>
            <div className="pt-2 border-t border-[#E4E4E7] dark:border-[#27272A] flex justify-between font-medium">
              <span>Venda</span>
              <span>{formatBRL(order.salePrice)}</span>
            </div>
            <div className="flex justify-between font-semibold">
              <span>Lucro líquido</span>
              <span className={calc.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}>
                {formatBRL(calc.profit)}
              </span>
            </div>
          </div>

          {order.notes && (
            <div className="text-[12px] text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-3">
              {order.notes}
            </div>
          )}

          {/* Link do Modelo */}
          {(order.modelUrl || model) && (
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  onPreviewModel(
                    model || {
                      name: order.title,
                      externalUrl: order.modelUrl,
                      defaultGrams: order.filamentGrams,
                      defaultPrintHours: order.printHours,
                      defaultFilamentId: order.filamentId,
                      notes: order.notes,
                      iconType: 'box'
                    }
                  )
                }
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors text-[12px] font-medium cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-zinc-500" />
                Pré-visualizar
              </button>
              {order.modelUrl && (
                <a
                  href={order.modelUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors text-[12px] font-medium"
                >
                  Abrir link
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
                </a>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#E4E4E7] dark:border-[#27272A] flex items-center gap-2">
          <button
            onClick={onEdit}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[12px] font-medium bg-[#18181B] dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-md cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Editar
          </button>
          <button
            onClick={onDelete}
            className="px-3 py-2 text-[12px] font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. MODAL DE CONFIGURAÇÕES
// ============================================================================

function SettingsModal({ settings, onClose, onSave }) {
  const [studioName, setStudioName] = useState(settings.studioName);
  const [logoDataUrl, setLogoDataUrl] = useState(settings.logoDataUrl || '');
  const [kwhPrice, setKwhPrice] = useState(settings.kwhPrice);
  const [printerWatts, setPrinterWatts] = useState(settings.printerWatts);

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => setLogoDataUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            studioName: studioName.trim() || 'PrintFlow 3D',
            logoDataUrl,
            kwhPrice: Math.max(0, Number(kwhPrice) || 0),
            printerWatts: Math.max(0, Number(printerWatts) || 0)
          });
        }}
        className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl w-full max-w-sm shadow-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-semibold text-[#18181B] dark:text-zinc-100">Configurações</h3>
            <p className="text-[12px] text-zinc-500 dark:text-zinc-400">Loja e custo energético</p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3.5">
          <StoreAvatar name={studioName} logoDataUrl={logoDataUrl} size="lg" />
          <div className="flex-1">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] hover:border-zinc-400 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-zinc-400" />
              {logoDataUrl ? 'Trocar logo' : 'Enviar logo'}
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
            {logoDataUrl && (
              <button
                type="button"
                onClick={() => setLogoDataUrl('')}
                className="block text-[11px] text-red-500 mt-1 hover:underline cursor-pointer"
              >
                Remover logo
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">
            Nome do estúdio / loja
          </label>
          <input
            type="text"
            value={studioName}
            onChange={(e) => setStudioName(e.target.value)}
            className="w-full px-3 py-2 text-[13px] bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium mb-1">
              Valor do kWh (R$)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={kwhPrice}
              onChange={(e) => setKwhPrice(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">
              Potência média (W)
            </label>
            <input
              type="number"
              min="0"
              step="5"
              value={printerWatts}
              onChange={(e) => setPrinterWatts(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
        </div>

        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md p-3">
          Custo/hora atual:{' '}
          <strong className="text-[#18181B] dark:text-zinc-100">
            {formatBRL((Number(printerWatts) / 1000) * Number(kwhPrice))}
          </strong>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[13px] text-zinc-600 dark:text-zinc-300 border border-[#E4E4E7] dark:border-[#27272A] rounded-md cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-[13px] font-medium text-white dark:text-zinc-900 bg-[#18181B] dark:bg-zinc-100 rounded-md cursor-pointer"
          >
            Salvar
          </button>
        </div>
      </form>
    </div>
  );
}