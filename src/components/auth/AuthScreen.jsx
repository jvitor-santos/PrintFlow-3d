import React, { useState } from 'react';
import { Box, Sun, Moon } from 'lucide-react';

export default function AuthScreen({ theme, onToggleTheme, onLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (!storeName.trim()) {
        setError('Informe o nome da sua loja ou estúdio.');
        return;
      }
      if (password !== confirmPassword) {
        setError('As senhas não coincidem. Verifique e tente novamente.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onLogin({ email, password });
      } else {
        await onRegister({ storeName, email, password });
      }
    } catch (err) {
      setError(err?.message || 'Não foi possível concluir a operação.');
    } finally {
      setSubmitting(false);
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
              disabled={submitting}
              className="w-full py-2.5 px-4 text-[13px] font-medium text-white dark:text-zinc-900 bg-[#18181B] dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting
                ? mode === 'login'
                  ? 'Entrando...'
                  : 'Criando loja...'
                : mode === 'login'
                  ? 'Entrar no painel'
                  : 'Criar minha loja'}
            </button>
          </form>
        </div>

        <p className="text-center text-[11px] text-zinc-400 mt-5">
          Dados salvos por loja no Firebase Firestore.
        </p>
      </div>
    </div>
  );
}
