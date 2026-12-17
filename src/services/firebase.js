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
import { DEFAULT_FILAMENTS, DEFAULT_SETTINGS } from '../constants/defaults';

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

  await Promise.all(
    DEFAULT_FILAMENTS.map((fil) =>
      setDoc(doc(db, 'users', companyId, 'filaments', fil.id), fil)
    )
  );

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
  const [companySnap, filamentsSnap, modelsSnap, ordersSnap] = await Promise.all([
    getDoc(companyRef),
    getDocs(collection(db, 'users', companyId, 'filaments')),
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

  const models = sortByCreatedAtDesc(
    modelsSnap.docs.map((d) => ({ ...d.data(), id: d.id }))
  );
  const orders = sortByCreatedAtDesc(
    ordersSnap.docs.map((d) => ({ ...d.data(), id: d.id }))
  );

  return {
    settings,
    filaments,
    models,
    orders
  };
}

export async function saveOrder(companyId, order) {
  ensureFirebaseConfigured();
  const ordersRef = collection(db, 'users', companyId, 'orders');
  const orderId = order.id || doc(ordersRef).id;
  const payload = {
    ...order,
    id: orderId,
    createdAt: order.createdAt || new Date().toISOString()
  };

  await setDoc(doc(db, 'users', companyId, 'orders', orderId), payload, { merge: true });
  return payload;
}

export async function deleteOrder(companyId, orderId) {
  ensureFirebaseConfigured();
  await deleteDoc(doc(db, 'users', companyId, 'orders', orderId));
}

export async function saveModel(companyId, model) {
  ensureFirebaseConfigured();
  const modelsRef = collection(db, 'users', companyId, 'models');
  const modelId = model.id || doc(modelsRef).id;
  const payload = {
    ...model,
    id: modelId,
    createdAt: model.createdAt || new Date().toISOString()
  };

  await setDoc(doc(db, 'users', companyId, 'models', modelId), payload, { merge: true });
  return payload;
}

export async function deleteModel(companyId, modelId) {
  ensureFirebaseConfigured();
  await deleteDoc(doc(db, 'users', companyId, 'models', modelId));
}

export async function saveFilament(companyId, filament) {
  ensureFirebaseConfigured();
  const filamentsRef = collection(db, 'users', companyId, 'filaments');
  const filamentId = filament.id || doc(filamentsRef).id;
  const payload = {
    ...filament,
    id: filamentId
  };

  await setDoc(doc(db, 'users', companyId, 'filaments', filamentId), payload, {
    merge: true
  });
  return payload;
}

export async function deleteFilament(companyId, filamentId) {
  ensureFirebaseConfigured();
  await deleteDoc(doc(db, 'users', companyId, 'filaments', filamentId));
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
