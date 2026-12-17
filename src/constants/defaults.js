import { Box, Flower2, Laptop, Grid3X3, Lamp, Cog, Shapes } from 'lucide-react';

export const SESSION_KEY = 'printflow_3d_session_v2';
export const THEME_KEY = 'printflow_3d_theme_v2';

export const MODEL_ICONS = [
  { id: 'box', label: 'Cubo / Geral', Icon: Box },
  { id: 'flower', label: 'Vaso / Decoração', Icon: Flower2 },
  { id: 'laptop', label: 'Suporte / Tech', Icon: Laptop },
  { id: 'grid', label: 'Organizador', Icon: Grid3X3 },
  { id: 'lamp', label: 'Luminária', Icon: Lamp },
  { id: 'cog', label: 'Peça Mecânica', Icon: Cog },
  { id: 'shapes', label: 'Miniatura / Arte', Icon: Shapes }
];

export const DEFAULT_SETTINGS = {
  kwhPrice: 0.95,
  printerWatts: 150,
  studioName: 'PrintFlow 3D',
  logoDataUrl: ''
};

export const DEFAULT_PRINTERS = [
  {
    id: 'prt-1',
    name: 'Impressora Principal',
    watts: 150
  }
];

export const DEFAULT_FILAMENTS = [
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

export const DEFAULT_MODELS = [
  {
    id: 'mod-1',
    name: 'Vaso Espiral Minimalista 18cm',
    externalUrl: 'https://makerworld.com',
    previewImageUrl: '',
    iconType: 'flower',
    defaultGrams: 145,
    defaultPrintHours: 4.5,
    defaultFilamentId: 'fil-4',
    defaultFilaments: [{ filamentId: 'fil-4', grams: 145 }],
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
    defaultFilaments: [{ filamentId: 'fil-1', grams: 210 }],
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
    defaultFilaments: [{ filamentId: 'fil-3', grams: 115 }],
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
    defaultFilaments: [{ filamentId: 'fil-2', grams: 280 }],
    notes: 'Usar bico 0.4mm e lâmpada LED fria.'
  }
];

export const DEFAULT_ORDERS = [
  {
    id: 'ord-1',
    title: 'Vaso Espiral Minimalista 18cm',
    customerName: 'Camila Rocha',
    status: 'todo',
    printerId: 'prt-1',
    modelId: 'mod-1',
    modelUrl: 'https://makerworld.com',
    filamentId: 'fil-4',
    filamentGrams: 145,
    filaments: [{ filamentId: 'fil-4', grams: 145 }],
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
    printerId: 'prt-1',
    modelId: 'mod-2',
    modelUrl: 'https://www.printables.com',
    filamentId: 'fil-1',
    filamentGrams: 210,
    filaments: [{ filamentId: 'fil-1', grams: 210 }],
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
    printerId: 'prt-1',
    modelId: 'mod-4',
    modelUrl: 'https://makerworld.com',
    filamentId: 'fil-2',
    filamentGrams: 280,
    filaments: [{ filamentId: 'fil-2', grams: 280 }],
    printHours: 9.5,
    extraCost: 18,
    salePrice: 149,
    notes: 'Inclui soquete E27 e cabo com interruptor.',
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    completedAt: new Date().toISOString()
  }
];
