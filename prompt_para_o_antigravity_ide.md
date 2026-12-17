Atue como um engenheiro front-end sênior. Quero estruturar e refatorar o projeto **PrintFlow 3D** (Vite + React + Tailwind CSS + PWA + Firebase Firestore) dividindo o código em pastas modulares e conectando o front-end ao `src/services/firebase.js`.

### 1. Dependências necessárias
Se ainda não estiverem instaladas, rode no terminal:
```bash
npm install firebase lucide-react recharts
npm install -D tailwindcss @tailwindcss/vite vite-plugin-pwa
```

### 2. Estrutura de pastas desejada
Refatore o `src/App.jsx` atual dividindo exatamente nesta estrutura:

```text
src/
├── components/
│   ├── ui/
│   │   ├── StoreAvatar.jsx
│   │   └── ModelThumb.jsx
│   ├── auth/
│   │   └── AuthScreen.jsx
│   ├── kanban/
│   │   ├── KanbanView.jsx
│   │   └── OrderDrawer.jsx
│   ├── calculator/
│   │   └── OrderCalculatorForm.jsx
│   ├── library/
│   │   ├── LibraryView.jsx
│   │   ├── ModelFormModal.jsx
│   │   ├── FilamentFormModal.jsx
│   │   └── ModelPreviewModal.jsx
│   ├── reports/
│   │   └── ReportsView.jsx
│   └── settings/
│       └── SettingsModal.jsx
├── services/
│   └── firebase.js
├── utils/
│   ├── calculations.js
│   └── helpers.js
├── constants/
│   └── defaults.js
├── App.jsx
├── main.jsx
└── index.css
```

### 3. Regras de integração (IMPORTANTE)
- **Mantenha exatamente o mesmo layout, estética minimalista (Light/Dark), textos e funcionalidades** já existentes no `App.jsx`.
- **Autenticação SEM Firebase Auth:** Use as funções de `src/services/firebase.js` (`registerCompany`, `loginCompany`) que salvam o e-mail e o **hash SHA-256** da senha diretamente na coleção `users` do Firestore.
- **Tela de Login/Cadastro:** Mantenha apenas **e-mail e senha** (sem login social ou demo), sem upload de logo no cadastro (o upload de logo fica exclusivo em `SettingsModal`) e com validação de **Confirmar senha** no cadastro.
- **Persistência no Firestore:** Substitua as chamadas de `localStorage` para pedidos, modelos, filamentos e configurações pelas funções de `src/services/firebase.js` (`fetchCompanyData`, `saveOrder`, `deleteOrder`, `saveModel`, `deleteModel`, `saveFilament`, `deleteFilament`, `updateCompanySettings`). Mantenha apenas o `theme` (`light`/`dark`) e o `currentUser` (sem `passwordHash`) no `localStorage`.
- **PWA e Deploy na Vercel:** Configure o `vite.config.js` com `vite-plugin-pwa` (`registerType: 'autoUpdate'`, nome `PrintFlow 3D`, `theme_color: '#18181B'`) e o `@tailwindcss/vite`, além de um `vercel.json` com rewrite para `/index.html` caso ainda não exista.

Após concluir, faça uma verificação de imports e rode `npm run build` para garantir que não há nenhum erro de compilação.