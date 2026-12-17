import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where
} from 'firebase/firestore';
import {
  DEFAULT_FILAMENTS,
  DEFAULT_PRINTERS,
  DEFAULT_SETTINGS
} from '../constants/defaults';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
};

const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

const app = initializeApp(
  isFirebaseConfigured
    ? firebaseConfig
    : {
        apiKey: 'unconfigured',
        projectId: 'unconfigured'
      }
);

export const db = getFirestore(app);

function ensureFirebaseConfigured() {
  if (!isFirebaseConfigured) {
    throw new Error(
      'Firebase não configurado. Defina as variáveis VITE_FIREBASE_* no arquivo .env.'
    );
  }
}

async function hashPassword(password) {
  const data = new TextEncoder().encode(String(password));
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function sanitizeCompanyUser(id, data) {
  return {
    id,
    storeName: data.storeName || data.settings?.studioName || 'PrintFlow 3D',
    email: data.email || '',
    logoDataUrl: data.logoDataUrl || data.settings?.logoDataUrl || ''
  };
}

function sortByCreatedAtDesc(items) {
  return [...items].sort((a, b) => {
    const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const dbTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return dbTime - da;
  });
}

async function saveSubcollectionDoc(companyId, subcollectionName, item, withCreatedAt = false) {
  ensureFirebaseConfigured();
  const colRef = collection(db, 'users', companyId, subcollectionName);
  const docId = item.id || doc(colRef).id;
  const payload = {
    ...item,
    id: docId,
    ...(withCreatedAt ? { createdAt: item.createdAt || new Date().toISOString() } : {})
  };
  await setDoc(doc(db, 'users', companyId, subcollectionName, docId), payload, {
    merge: true
  });
  return payload;
}

async function deleteSubcollectionDoc(companyId, subcollectionName, docId) {
  ensureFirebaseConfigured();
  await deleteDoc(doc(db, 'users', companyId, subcollectionName, docId));
}

export async function registerCompany({ storeName, email, password }) {
  ensureFirebaseConfigured();
  const normalizedEmail = email.trim().toLowerCase();
  const trimmedName = storeName.trim();

  const usersRef = collection(db, 'users');
  const existingQuery = query(usersRef, where('email', '==', normalizedEmail));
  const existingSnap = await getDocs(existingQuery);

  if (!existingSnap.empty) {
    throw new Error('Já existe uma loja cadastrada com este e-mail.');
  }

  const passwordHash = await hashPassword(password);
  const companyRef = doc(usersRef);
  const companyId = companyRef.id;
  const initialSettings = {
    ...DEFAULT_SETTINGS,
    studioName: trimmedName,
    logoDataUrl: ''
  };

  await setDoc(companyRef, {
    storeName: trimmedName,
    email: normalizedEmail,
    passwordHash,
    logoDataUrl: '',
    settings: initialSettings,
    createdAt: new Date().toISOString()
  });

  await Promise.all([
    ...DEFAULT_FILAMENTS.map((fil) =>
      setDoc(doc(db, 'users', companyId, 'filaments', fil.id), fil)
    ),
    ...DEFAULT_PRINTERS.map((prt) =>
      setDoc(doc(db, 'users', companyId, 'printers', prt.id), prt)
    )
  ]);

  return sanitizeCompanyUser(companyId, {
    storeName: trimmedName,
    email: normalizedEmail,
    logoDataUrl: ''
  });
}

export async function loginCompany({ email, password }) {
  ensureFirebaseConfigured();
  const normalizedEmail = email.trim().toLowerCase();
  const usersRef = collection(db, 'users');
  const userQuery = query(usersRef, where('email', '==', normalizedEmail));
  const snapshot = await getDocs(userQuery);

  if (snapshot.empty) {
    throw new Error('E-mail ou senha inválidos.');
  }

  const userDoc = snapshot.docs[0];
  const userData = userDoc.data();
  const passwordHash = await hashPassword(password);

  if (userData.passwordHash !== passwordHash) {
    throw new Error('E-mail ou senha inválidos.');
  }

  return sanitizeCompanyUser(userDoc.id, userData);
}

export async function fetchCompanyData(companyOrId) {
  ensureFirebaseConfigured();
  const companyId = typeof companyOrId === 'string' ? companyOrId : companyOrId?.id;
  const fallbackStoreName =
    typeof companyOrId === 'object' ? companyOrId?.storeName : undefined;
  const fallbackLogo =
    typeof companyOrId === 'object' ? companyOrId?.logoDataUrl : undefined;

  if (!companyId) {
    throw new Error('ID da empresa não informado.');
  }

  const companyRef = doc(db, 'users', companyId);
  const [companySnap, filamentsSnap, printersSnap, modelsSnap, ordersSnap] = await Promise.all([
    getDoc(companyRef),
    getDocs(collection(db, 'users', companyId, 'filaments')),
    getDocs(collection(db, 'users', companyId, 'printers')),
    getDocs(collection(db, 'users', companyId, 'models')),
    getDocs(collection(db, 'users', companyId, 'orders'))
  ]);

  const companyData = companySnap.exists() ? companySnap.data() : {};
  const settings = {
    ...DEFAULT_SETTINGS,
    studioName: companyData.storeName || fallbackStoreName || DEFAULT_SETTINGS.studioName,
    logoDataUrl: companyData.logoDataUrl || fallbackLogo || '',
    ...(companyData.settings || {})
  };

  let filaments = filamentsSnap.docs.map((d) => ({ ...d.data(), id: d.id }));
  if (filaments.length === 0) {
    filaments = DEFAULT_FILAMENTS;
    await Promise.all(
      DEFAULT_FILAMENTS.map((fil) =>
        setDoc(doc(db, 'users', companyId, 'filaments', fil.id), fil)
      )
    );
  }

  let printers = printersSnap.docs.map((d) => ({ ...d.data(), id: d.id }));
  if (printers.length === 0) {
    const initialPrinter = {
      id: DEFAULT_PRINTERS[0].id,
      name: DEFAULT_PRINTERS[0].name,
      watts: Number(settings.printerWatts) || DEFAULT_PRINTERS[0].watts
    };
    printers = [initialPrinter];
    await setDoc(doc(db, 'users', companyId, 'printers', initialPrinter.id), initialPrinter);
  }

  const models = sortByCreatedAtDesc(
    modelsSnap.docs.map((d) => ({ ...d.data(), id: d.id }))
  );
  const orders = sortByCreatedAtDesc(
    ordersSnap.docs.map((d) => ({ ...d.data(), id: d.id }))
  );

  return {
    settings,
    filaments,
    printers,
    models,
    orders
  };
}

export function saveOrder(companyId, order) {
  return saveSubcollectionDoc(companyId, 'orders', order, true);
}

export function deleteOrder(companyId, orderId) {
  return deleteSubcollectionDoc(companyId, 'orders', orderId);
}

export function saveModel(companyId, model) {
  return saveSubcollectionDoc(companyId, 'models', model, true);
}

export function deleteModel(companyId, modelId) {
  return deleteSubcollectionDoc(companyId, 'models', modelId);
}

export function saveFilament(companyId, filament) {
  return saveSubcollectionDoc(companyId, 'filaments', filament, false);
}

export function deleteFilament(companyId, filamentId) {
  return deleteSubcollectionDoc(companyId, 'filaments', filamentId);
}

export function savePrinter(companyId, printer) {
  return saveSubcollectionDoc(companyId, 'printers', printer, false);
}

export function deletePrinter(companyId, printerId) {
  return deleteSubcollectionDoc(companyId, 'printers', printerId);
}

export async function updateCompanySettings(companyId, newSettings) {
  ensureFirebaseConfigured();
  const companyRef = doc(db, 'users', companyId);
  await setDoc(
    companyRef,
    {
      storeName: newSettings.studioName,
      logoDataUrl: newSettings.logoDataUrl || '',
      settings: newSettings
    },
    { merge: true }
  );
  return newSettings;
}
