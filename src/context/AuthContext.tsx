import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, supabaseConfigurada } from '../lib/supabase';

interface AuthContextValue {
  session: Session | null;
  pronta: boolean;
  configurada: boolean;
  entrar: (email: string, senha: string) => Promise<void>;
  cadastrar: (email: string, senha: string, nome: string) => Promise<{ confirmarEmail: boolean }>;
  sair: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [pronta, setPronta] = useState(!supabaseConfigurada);

  useEffect(() => {
    if (!supabase) return;
    let ativo = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!ativo) return;
      setSession(data.session);
      setPronta(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_evente, proxima) => {
      setSession(proxima);
    });
    return () => {
      ativo = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const entrar = async (email: string, senha: string) => {
    if (!supabase) throw new Error('Supabase não configurado');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    if (error) throw new Error(traduzirErro(error.message));
  };

  const cadastrar = async (email: string, senha: string, nome: string) => {
    if (!supabase) throw new Error('Supabase não configurado');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: { data: { nome: nome.trim() } },
    });
    if (error) throw new Error(traduzirErro(error.message));
    return { confirmarEmail: !data.session };
  };

  const sair = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
  };

  const value = useMemo<AuthContextValue>(
    () => ({ session, pronta, configurada: supabaseConfigurada, entrar, cadastrar, sair }),
    [session, pronta],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de AuthProvider');
  return ctx;
}

function traduzirErro(mensagem: string): string {
  const m = mensagem.toLowerCase();
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.';
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar.';
  if (m.includes('user already registered')) return 'Este e-mail já tem conta. Faça login.';
  if (m.includes('password should be at least')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (m.includes('unable to validate email')) return 'Informe um e-mail válido.';
  return mensagem;
}
