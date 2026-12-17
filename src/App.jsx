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
  Zap,
  Sun,
  Moon,
  LogOut,
  Printer
} from 'lucide-react';
import {
  SESSION_KEY,
  THEME_KEY,
  DEFAULT_SETTINGS,
  DEFAULT_FILAMENTS,
  DEFAULT_PRINTERS
} from './constants/defaults';
import { calculateCosts } from './utils/calculations';
import { getOrderFilamentItems, sumFilamentGrams } from './utils/helpers';
import {
  registerCompany,
  loginCompany,
  fetchCompanyData,
  saveOrder,
  deleteOrder,
  saveModel,
  deleteModel,
  saveFilament,
  deleteFilament,
  savePrinter,
  deletePrinter,
  updateCompanySettings
} from './services/firebase';
import StoreAvatar from './components/ui/StoreAvatar';
import AuthScreen from './components/auth/AuthScreen';
import KanbanView from './components/kanban/KanbanView';
import OrderDrawer from './components/kanban/OrderDrawer';
import OrderCalculatorForm from './components/calculator/OrderCalculatorForm';
import LibraryView from './components/library/LibraryView';
import PrintersView from './components/printers/PrintersView';
import ModelPreviewModal from './components/library/ModelPreviewModal';
import ReportsView from './components/reports/ReportsView';
import SettingsModal from './components/settings/SettingsModal';

function getInitialData(user) {
  return {
    settings: {
      ...DEFAULT_SETTINGS,
      studioName: user?.storeName || DEFAULT_SETTINGS.studioName,
      logoDataUrl: user?.logoDataUrl || ''
    },
    filaments: DEFAULT_FILAMENTS,
    printers: DEFAULT_PRINTERS,
    models: [],
    orders: []
  };
}

function readSavedUser() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id) {
      return {
        id: parsed.id,
        storeName: parsed.storeName || 'PrintFlow 3D',
        email: parsed.email || '',
        logoDataUrl: parsed.logoDataUrl || ''
      };
    }
  } catch (e) {
    console.warn('Erro ao ler sessão salva:', e);
  }
  return null;
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) || 'light';
    } catch {
      return 'light';
    }
  });

  const [currentUser, setCurrentUser] = useState(readSavedUser);
  const [data, setData] = useState(() => getInitialData(readSavedUser()));
  const [loadingData, setLoadingData] = useState(false);

  const [activeTab, setActiveTab] = useState('kanban'); // kanban | calculator | library | reports
  const [libraryTab, setLibraryTab] = useState('models'); // models | filaments | printers
  const [selectedPrinterId, setSelectedPrinterId] = useState('all');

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
    if (!currentUser) return;
    let cancelled = false;
    setLoadingData(true);

    fetchCompanyData(currentUser)
      .then((companyData) => {
        if (!cancelled) {
          setData(companyData);
        }
      })
      .catch((err) => {
        console.error('Erro ao carregar dados do Firestore:', err);
        if (!cancelled) {
          showToast(err?.message || 'Erro ao carregar dados da loja.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingData(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  const persistSessionUser = (user) => {
    const cleanUser = {
      id: user.id,
      storeName: user.storeName,
      email: user.email,
      logoDataUrl: user.logoDataUrl || ''
    };
    setCurrentUser(cleanUser);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(cleanUser));
    } catch (e) {
      console.warn(e);
    }
    return cleanUser;
  };

  const handleLogin = async ({ email, password }) => {
    const user = await loginCompany({ email, password });
    persistSessionUser(user);
    setActiveTab('kanban');
    setSelectedPrinterId('all');
    setDrawerOrder(null);
  };

  const handleRegister = async ({ storeName, email, password }) => {
    const newUser = await registerCompany({ storeName, email, password });
    persistSessionUser(newUser);
    setActiveTab('kanban');
    setSelectedPrinterId('all');
    setDrawerOrder(null);
    showToast(`Loja "${newUser.storeName}" criada com sucesso!`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setData(getInitialData(null));
    setDrawerOrder(null);
    setShowSettings(false);
    setSelectedPrinterId('all');
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (e) {
      console.warn(e);
    }
  };

  // Helpers
  const getFilament = (id) =>
    data.filaments.find((f) => f.id === id) || data.filaments[0] || null;
  const getPrinter = (id) =>
    data.printers.find((p) => p.id === id) || data.printers[0] || null;
  const getModel = (id) => data.models.find((m) => m.id === id) || null;

  // CRUD Pedidos / Vendas
  const handleMoveOrder = async (orderId, newStatus) => {
    const existing = data.orders.find((o) => o.id === orderId);
    if (!existing || !currentUser) return;

    const updatedOrder = {
      ...existing,
      status: newStatus,
      completedAt: newStatus === 'done' ? new Date().toISOString() : existing.completedAt || null
    };

    setData((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? updatedOrder : o))
    }));
    setDrawerOrder((prev) =>
      prev && prev.id === orderId ? updatedOrder : prev
    );

    try {
      await saveOrder(currentUser.id, updatedOrder);
    } catch (err) {
      console.error('Erro ao mover pedido:', err);
      setData((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? existing : o))
      }));
      setDrawerOrder((prev) => (prev && prev.id === orderId ? existing : prev));
      showToast('Erro ao atualizar status no Firestore.');
    }
  };

  const handleSaveOrder = async (payload) => {
    if (!currentUser) return;
    try {
      if (payload.id) {
        const existing = data.orders.find((o) => o.id === payload.id) || {};
        const merged = { ...existing, ...payload };
        const saved = await saveOrder(currentUser.id, merged);
        setData((prev) => ({
          ...prev,
          orders: prev.orders.map((o) => (o.id === saved.id ? saved : o))
        }));
        setDrawerOrder((prev) =>
          prev && prev.id === saved.id ? saved : prev
        );
        showToast('Pedido atualizado.');
      } else {
        const saved = await saveOrder(currentUser.id, {
          ...payload,
          createdAt: new Date().toISOString()
        });
        setData((prev) => ({
          ...prev,
          orders: [saved, ...prev.orders]
        }));
        showToast('Venda / pedido adicionado ao Kanban.');
      }
      setShowOrderModal(false);
      setEditingOrder(null);
    } catch (err) {
      console.error('Erro ao salvar pedido:', err);
      showToast(err?.message || 'Erro ao salvar pedido.');
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!currentUser) return;
    try {
      await deleteOrder(currentUser.id, orderId);
      setData((prev) => ({
        ...prev,
        orders: prev.orders.filter((o) => o.id !== orderId)
      }));
      setDrawerOrder(null);
      showToast('Pedido removido.');
    } catch (err) {
      console.error('Erro ao excluir pedido:', err);
      showToast(err?.message || 'Erro ao remover pedido.');
    }
  };

  // CRUD Modelos
  const handleSaveModel = async (model) => {
    if (!currentUser) return;
    try {
      if (model.id) {
        const existing = data.models.find((m) => m.id === model.id) || {};
        const saved = await saveModel(currentUser.id, { ...existing, ...model });
        setData((prev) => ({
          ...prev,
          models: prev.models.map((m) => (m.id === saved.id ? saved : m))
        }));
        showToast('Modelo 3D atualizado.');
      } else {
        const saved = await saveModel(currentUser.id, {
          ...model,
          createdAt: new Date().toISOString()
        });
        setData((prev) => ({
          ...prev,
          models: [saved, ...prev.models]
        }));
        showToast('Modelo 3D salvo na biblioteca.');
      }
    } catch (err) {
      console.error('Erro ao salvar modelo:', err);
      showToast(err?.message || 'Erro ao salvar modelo.');
    }
  };

  const handleDeleteModel = async (id) => {
    if (!currentUser) return;
    try {
      await deleteModel(currentUser.id, id);
      setData((prev) => ({
        ...prev,
        models: prev.models.filter((m) => m.id !== id)
      }));
      showToast('Modelo removido.');
    } catch (err) {
      console.error('Erro ao remover modelo:', err);
      showToast(err?.message || 'Erro ao remover modelo.');
    }
  };

  // CRUD Filamentos
  const handleSaveFilament = async (fil) => {
    if (!currentUser) return;
    try {
      if (fil.id) {
        const saved = await saveFilament(currentUser.id, fil);
        setData((prev) => ({
          ...prev,
          filaments: prev.filaments.map((f) => (f.id === saved.id ? saved : f))
        }));
        showToast('Filamento atualizado.');
      } else {
        const saved = await saveFilament(currentUser.id, fil);
        setData((prev) => ({
          ...prev,
          filaments: [saved, ...prev.filaments]
        }));
        showToast('Filamento adicionado ao estoque.');
      }
    } catch (err) {
      console.error('Erro ao salvar filamento:', err);
      showToast(err?.message || 'Erro ao salvar filamento.');
    }
  };

  const handleDeleteFilament = async (id) => {
    if (!currentUser) return;
    if (data.filaments.length <= 1) {
      showToast('Mantenha ao menos 1 filamento cadastrado.');
      return;
    }
    try {
      await deleteFilament(currentUser.id, id);
      setData((prev) => ({
        ...prev,
        filaments: prev.filaments.filter((f) => f.id !== id)
      }));
      showToast('Filamento removido.');
    } catch (err) {
      console.error('Erro ao remover filamento:', err);
      showToast(err?.message || 'Erro ao remover filamento.');
    }
  };

  // CRUD Impressoras
  const handleSavePrinter = async (printer) => {
    if (!currentUser) return;
    try {
      if (printer.id) {
        const saved = await savePrinter(currentUser.id, printer);
        setData((prev) => ({
          ...prev,
          printers: prev.printers.map((p) => (p.id === saved.id ? saved : p))
        }));
        showToast('Impressora atualizada.');
      } else {
        const saved = await savePrinter(currentUser.id, printer);
        setData((prev) => ({
          ...prev,
          printers: [...prev.printers, saved]
        }));
        showToast('Impressora cadastrada.');
      }
    } catch (err) {
      console.error('Erro ao salvar impressora:', err);
      showToast(err?.message || 'Erro ao salvar impressora.');
    }
  };

  const handleDeletePrinter = async (id) => {
    if (!currentUser) return;
    if (data.printers.length <= 1) {
      showToast('Mantenha ao menos 1 impressora cadastrada.');
      return;
    }
    try {
      await deletePrinter(currentUser.id, id);
      setData((prev) => ({
        ...prev,
        printers: prev.printers.filter((p) => p.id !== id)
      }));
      if (selectedPrinterId === id) {
        setSelectedPrinterId('all');
      }
      showToast('Impressora removida.');
    } catch (err) {
      console.error('Erro ao remover impressora:', err);
      showToast(err?.message || 'Erro ao remover impressora.');
    }
  };

  // Relatórios Financeiros
  const reportSummary = useMemo(() => {
    let revenue = 0;
    let totalCost = 0;
    let profit = 0;
    let totalGrams = 0;
    let totalHours = 0;

    const rows = data.orders.map((order) => {
      const orderItems = getOrderFilamentItems(order, data.filaments);
      const orderGrams = sumFilamentGrams(orderItems);
      const prt = data.printers.find((p) => p.id === order.printerId) || data.printers[0];

      const calc = calculateCosts({
        filamentItems: orderItems,
        filaments: data.filaments,
        printer: prt,
        printHours: order.printHours,
        extraCost: order.extraCost,
        salePrice: order.salePrice,
        settings: data.settings
      });

      revenue += Number(order.salePrice) || 0;
      totalCost += calc.totalCost;
      profit += calc.profit;
      totalGrams += orderGrams;
      totalHours += Number(order.printHours) || 0;

      return {
        ...order,
        totalGrams: orderGrams,
        calc
      };
    });

    const chartData = rows
      .slice(0, 8)
      .reverse()
      .map((r) => ({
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
  }, [data.orders, data.filaments, data.printers, data.settings]);

  const handleExportCSV = () => {
    const header = [
      'Pedido',
      'Cliente',
      'Status',
      'Gramas',
      'Horas',
      'Custo Filamento',
      'Custo Energia',
      'Mão de obra',
      'Custo Total',
      'Venda',
      'Lucro'
    ];
    const lines = reportSummary.rows.map((r) => [
      `"${(r.title || '').replace(/"/g, '""')}"`,
      `"${(r.customerName || '').replace(/"/g, '""')}"`,
      r.status === 'done' ? 'Feito' : r.status === 'doing' ? 'Fazendo' : 'A Fazer',
      r.totalGrams ?? r.filamentGrams,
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
    { id: 'printers', label: 'Impressoras', icon: Printer },
    { id: 'reports', label: 'Relatórios', icon: BarChart3 }
  ];

  // ==========================================================================
  // RENDERIZAÇÃO: TELA DE LOGIN / CADASTRO
  // ==========================================================================

  if (!currentUser) {
    return (
      <div className={theme === 'dark' ? 'dark' : ''}>
        <AuthScreen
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
        {/* SIDEBAR DESKTOP */}
        <aside className="no-print hidden md:flex md:flex-col md:w-56 lg:w-60 bg-white dark:bg-[#111113] border-r border-[#E4E4E7] dark:border-[#27272A] shrink-0 justify-between sticky top-0 h-screen transition-colors">
          <div>
            <div className="h-14 px-4 flex items-center justify-between gap-2 border-b border-[#E4E4E7] dark:border-[#27272A]">
              <div className="flex items-center gap-2.5 min-w-0">
                <StoreAvatar
                  name={data.settings.studioName}
                  logoDataUrl={data.settings.logoDataUrl}
                />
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
                    <Icon
                      className={`w-4 h-4 stroke-[1.75] ${
                        isActive ? 'text-[#18181B] dark:text-zinc-100' : 'text-zinc-400'
                      }`}
                    />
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
                {data.printers.length} imp. · R${' '}
                {Number(data.settings.kwhPrice).toFixed(2).replace('.', ',')}/kWh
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
                <StoreAvatar
                  name={data.settings.studioName}
                  logoDataUrl={data.settings.logoDataUrl}
                />
              </div>
              <h1 className="text-[15px] font-semibold tracking-tight text-[#18181B] dark:text-zinc-100 truncate">
                {activeTab === 'kanban' && 'Produção'}
                {activeTab === 'calculator' && 'Nova Venda & Calculadora'}
                {activeTab === 'library' && 'Modelos & Filamentos'}
                {activeTab === 'printers' && 'Impressoras'}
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
            {loadingData ? (
              <div className="py-16 text-center text-[13px] text-zinc-400">
                Carregando dados da loja...
              </div>
            ) : (
              <>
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
                    filaments={data.filaments}
                    printers={data.printers}
                    selectedPrinterId={selectedPrinterId}
                    onSelectPrinter={setSelectedPrinterId}
                    getPrinter={getPrinter}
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
                        Calcule o custo real de filamento e energia elétrica com base na
                        impressora escolhida e registre a venda direto no Kanban.
                      </p>
                    </div>
                    <OrderCalculatorForm
                      models={data.models}
                      filaments={data.filaments}
                      printers={data.printers}
                      settings={data.settings}
                      onSave={async (payload) => {
                        await handleSaveOrder(payload);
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

                {activeTab === 'printers' && (
                  <PrintersView
                    printers={data.printers}
                    orders={data.orders}
                    settings={data.settings}
                    onSavePrinter={handleSavePrinter}
                    onDeletePrinter={handleDeletePrinter}
                    onOpenKanban={(printerId) => {
                      setSelectedPrinterId(printerId);
                      setActiveTab('kanban');
                    }}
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
              </>
            )}
          </main>
        </div>

        {/* BARRA INFERIOR MOBILE */}
        <nav className="no-print md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md border-t border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-around px-1 py-2 z-30">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-md text-[10px] font-medium transition-colors ${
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
                  printers={data.printers}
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
            filaments={data.filaments}
            printer={getPrinter()}
            settings={data.settings}
            onClose={() => setPreviewModel(null)}
          />
        )}

        {/* DRAWER LATERAL: DETALHES DO PEDIDO */}
        {drawerOrder && (
          <OrderDrawer
            order={drawerOrder}
            model={getModel(drawerOrder.modelId)}
            filaments={data.filaments}
            printer={getPrinter(drawerOrder.printerId)}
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
            onSave={async (newSettings) => {
              if (!currentUser) return;
              try {
                await updateCompanySettings(currentUser.id, newSettings);
                setData((prev) => ({ ...prev, settings: newSettings }));
                persistSessionUser({
                  ...currentUser,
                  storeName: newSettings.studioName,
                  logoDataUrl: newSettings.logoDataUrl || ''
                });
                setShowSettings(false);
                showToast('Configurações salvas. Custos atualizados.');
              } catch (err) {
                console.error('Erro ao salvar configurações:', err);
                showToast(err?.message || 'Erro ao salvar configurações.');
              }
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
