import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { seedLooks, seedPecas, seedUsos, seedUsuaria } from '../data/seed';
import { clearData, loadData, saveData, type AppData } from '../lib/storage';
import { carregarDoSupabase, sincronizarComSupabase } from '../lib/supabase';
import { toISODate } from '../lib/dates';
import type { Look, Peca, Usuaria } from '../types';
import { useAuth } from './AuthContext';

export const COTA_MENSAL: Record<Usuaria['plano'], number> = {
  gratuito: 5,
  premium: 60,
};

interface AppContextValue extends AppData {
  pronto: boolean;
  sincronizando: boolean;
  nuvemAtiva: boolean;
  cotaMontagens: number;
  montagensRestantes: number;
  updateUsuaria: (patch: Partial<Usuaria>) => void;
  addPeca: (peca: Peca) => void;
  updatePeca: (id: string, patch: Partial<Peca>) => void;
  removePeca: (id: string) => void;
  toggleFavoritaPeca: (id: string) => void;
  registrarUsoPeca: (pecaId: string, data?: string) => void;
  addLook: (look: Look) => void;
  updateLook: (id: string, patch: Partial<Look>) => void;
  removeLook: (id: string) => void;
  toggleFavoritoLook: (id: string) => void;
  registrarUsoLook: (lookId: string, data?: string, planejado?: boolean) => void;
  removerUso: (id: string) => void;
  consumirMontagemIA: () => boolean;
  resetarDemo: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function dadosIniciais(): AppData {
  return {
    usuaria: seedUsuaria,
    pecas: seedPecas,
    looks: seedLooks,
    usos: seedUsos,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;

  const [data, setData] = useState<AppData>(dadosIniciais);
  const [pronto, setPronto] = useState(false);
  const [nuvemCarregadaPara, setNuvemCarregadaPara] = useState<string | null>(null);
  const [sincronizando, setSincronizando] = useState(false);
  const [versaoSync, setVersaoSync] = useState(0);

  const nuvemPronta = Boolean(userId) && nuvemCarregadaPara === userId;
  const dadosRef = useRef(data);
  const emSync = useRef(false);
  const novaSyncPendente = useRef(false);

  useEffect(() => {
    dadosRef.current = data;
  }, [data]);

  useEffect(() => {
    let ativo = true;
    loadData().then((saved) => {
      if (!ativo) return;
      if (saved) {
        const mesAtual = toISODate(new Date()).slice(0, 7);
        const usuaria =
          saved.usuaria.mes_cota === mesAtual
            ? saved.usuaria
            : { ...saved.usuaria, mes_cota: mesAtual, montagens_usadas: 0 };
        setData({ ...saved, usuaria });
      }
      setPronto(true);
    });
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (pronto) saveData(data);
  }, [data, pronto]);

  // Hidratação do Supabase: carrega os dados da conta ou cria um guarda-roupas vazio no primeiro login.
  useEffect(() => {
    if (!userId) return;
    let ativo = true;
    carregarDoSupabase(userId)
      .then(async (nuvem) => {
        if (!ativo) return;
        if (nuvem) {
          setData(nuvem);
        } else {
          const mesAtual = toISODate(new Date()).slice(0, 7);
          const nome = String(session?.user.user_metadata?.nome ?? session?.user.email?.split('@')[0] ?? 'Você');
          const inicio: AppData = {
            usuaria: {
              ...seedUsuaria,
              id: userId,
              nome,
              foto_perfil: null,
              foto_base: null,
              plano: 'gratuito',
              montagens_usadas: 0,
              mes_cota: mesAtual,
              onboarding_concluido: false,
            },
            pecas: [],
            looks: [],
            usos: [],
          };
          const enviado = await sincronizarComSupabase(inicio, userId);
          if (ativo) setData(enviado);
        }
        if (ativo) setNuvemCarregadaPara(userId);
      })
      .catch(() => {
        if (ativo) setNuvemCarregadaPara(userId);
      });
    return () => {
      ativo = false;
    };
  }, [userId, session?.user.email, session?.user.user_metadata?.nome]);

  useEffect(() => {
    if (!userId || !pronto || !nuvemPronta) return;
    if (emSync.current) {
      novaSyncPendente.current = true;
      return;
    }
    const timer = setTimeout(async () => {
      emSync.current = true;
      setSincronizando(true);
      try {
        const atualizado = await sincronizarComSupabase(dadosRef.current, userId);
        if (JSON.stringify(atualizado) !== JSON.stringify(dadosRef.current)) {
          setData(atualizado);
        }
      } finally {
        emSync.current = false;
        setSincronizando(false);
        if (novaSyncPendente.current) {
          novaSyncPendente.current = false;
          setVersaoSync((v) => v + 1);
        }
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [data, userId, pronto, nuvemPronta, versaoSync]);

  const updateUsuaria = useCallback((patch: Partial<Usuaria>) => {
    setData((d) => ({ ...d, usuaria: { ...d.usuaria, ...patch } }));
  }, []);

  const addPeca = useCallback((peca: Peca) => {
    setData((d) => ({ ...d, pecas: [peca, ...d.pecas] }));
  }, []);

  const updatePeca = useCallback((id: string, patch: Partial<Peca>) => {
    setData((d) => ({
      ...d,
      pecas: d.pecas.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const removePeca = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      pecas: d.pecas.filter((p) => p.id !== id),
      looks: d.looks.map((l) => ({
        ...l,
        camadas: l.camadas.filter((c) => c.peca_id !== id),
      })),
    }));
  }, []);

  const toggleFavoritaPeca = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      pecas: d.pecas.map((p) => (p.id === id ? { ...p, favorita: !p.favorita } : p)),
    }));
  }, []);

  const registrarUsoPeca = useCallback((pecaId: string, dataUso = toISODate(new Date())) => {
    setData((d) => ({
      ...d,
      pecas: d.pecas.map((p) =>
        p.id === pecaId
          ? { ...p, vezes_usada: p.vezes_usada + 1, ultimo_uso: dataUso }
          : p,
      ),
    }));
  }, []);

  const addLook = useCallback((look: Look) => {
    setData((d) => ({ ...d, looks: [look, ...d.looks] }));
  }, []);

  const updateLook = useCallback((id: string, patch: Partial<Look>) => {
    setData((d) => ({
      ...d,
      looks: d.looks.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  }, []);

  const removeLook = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      looks: d.looks.filter((l) => l.id !== id),
      usos: d.usos.filter((u) => u.look_id !== id),
    }));
  }, []);

  const toggleFavoritoLook = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      looks: d.looks.map((l) => (l.id === id ? { ...l, favorito: !l.favorito } : l)),
    }));
  }, []);

  const registrarUsoLook = useCallback(
    (lookId: string, dataUso = toISODate(new Date()), planejado = false) => {
      setData((d) => {
        const jaExiste = d.usos.some((u) => u.look_id === lookId && u.data === dataUso);
        if (jaExiste) return d;
        const look = d.looks.find((l) => l.id === lookId);
        const ids = new Set(look?.camadas.map((c) => c.peca_id) ?? []);
        return {
          ...d,
          usos: [...d.usos, { id: `u-${Date.now()}`, look_id: lookId, data: dataUso, planejado }],
          pecas: d.pecas.map((p) =>
            ids.has(p.id)
              ? { ...p, vezes_usada: p.vezes_usada + 1, ultimo_uso: dataUso }
              : p,
          ),
        };
      });
    },
    [],
  );

  const removerUso = useCallback((id: string) => {
    setData((d) => ({ ...d, usos: d.usos.filter((u) => u.id !== id) }));
  }, []);

  const consumirMontagemIA = useCallback(() => {
    const mesAtual = toISODate(new Date()).slice(0, 7);
    const usuaria =
      data.usuaria.mes_cota === mesAtual
        ? data.usuaria
        : { ...data.usuaria, mes_cota: mesAtual, montagens_usadas: 0 };
    if (usuaria.montagens_usadas >= COTA_MENSAL[usuaria.plano]) return false;
    setData({
      ...data,
      usuaria: { ...usuaria, montagens_usadas: usuaria.montagens_usadas + 1 },
    });
    return true;
  }, [data]);

  const resetarDemo = useCallback(async () => {
    await clearData();
    setData(dadosIniciais());
  }, []);

  const cotaMontagens = COTA_MENSAL[data.usuaria.plano];
  const montagensRestantes = Math.max(0, cotaMontagens - data.usuaria.montagens_usadas);

  const value = useMemo<AppContextValue>(
    () => ({
      ...data,
      pronto,
      sincronizando,
      nuvemAtiva: Boolean(userId),
      cotaMontagens,
      montagensRestantes,
      updateUsuaria,
      addPeca,
      updatePeca,
      removePeca,
      toggleFavoritaPeca,
      registrarUsoPeca,
      addLook,
      updateLook,
      removeLook,
      toggleFavoritoLook,
      registrarUsoLook,
      removerUso,
      consumirMontagemIA,
      resetarDemo,
    }),
    [
      data, pronto, sincronizando, userId, cotaMontagens, montagensRestantes,
      updateUsuaria, addPeca, updatePeca, removePeca, toggleFavoritaPeca, registrarUsoPeca,
      addLook, updateLook, removeLook, toggleFavoritoLook, registrarUsoLook, removerUso,
      consumirMontagemIA, resetarDemo,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp precisa estar dentro de AppProvider');
  return ctx;
}
