'use client';

// Painéis do app, abertos de qualquer tela: paciente (novo ou ficha),
// registrar pagamento e ajustes. As telas chamam `useAcoesApp()`.
import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Cobranca } from '@/lib/dominio';
import { PainelAjustes } from './ajustes/painel-ajustes';
import { PainelPagamento } from './cobrancas/painel-pagamento';
import { PainelPaciente } from './pacientes/painel-paciente';

interface AcoesApp {
  /** Sem id: paciente novo. */
  abrirPaciente: (id?: string) => void;
  abrirPagamento: (c: Cobranca) => void;
  abrirAjustes: () => void;
}

const Contexto = createContext<AcoesApp | null>(null);

export function useAcoesApp() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useAcoesApp fora do ProvedorAcoes');
  return c;
}

export function ProvedorAcoes({ children }: { children: ReactNode }) {
  // `aberturas` muda a cada abertura: o formulário nasce limpo toda vez.
  const [paciente, setPaciente] = useState<{ aberto: boolean; id: string | null; aberturas: number }>({
    aberto: false,
    id: null,
    aberturas: 0,
  });
  const [pagamento, setPagamento] = useState<{ aberto: boolean; cobranca: Cobranca | null }>({ aberto: false, cobranca: null });
  const [ajustes, setAjustes] = useState(false);

  const acoes: AcoesApp = {
    abrirPaciente: id => setPaciente(p => ({ aberto: true, id: id ?? null, aberturas: p.aberturas + 1 })),
    abrirPagamento: cobranca => setPagamento({ aberto: true, cobranca }),
    abrirAjustes: () => setAjustes(true),
  };

  return (
    <Contexto.Provider value={acoes}>
      {children}
      {/* Montados só depois da primeira abertura: usam a data de hoje, que não
          pode entrar na casca estática pré-gerada. */}
      {paciente.aberturas > 0 && (
        <PainelPaciente
          key={paciente.aberturas}
          aberto={paciente.aberto}
          id={paciente.id}
          aoFechar={() => setPaciente(p => ({ ...p, aberto: false }))}
          aoRegistrarPagamento={acoes.abrirPagamento}
        />
      )}
      {pagamento.cobranca && (
        <PainelPagamento
          aberto={pagamento.aberto}
          cobranca={pagamento.cobranca}
          aoFechar={() => setPagamento(p => ({ ...p, aberto: false }))}
        />
      )}
      <PainelAjustes aberto={ajustes} aoFechar={() => setAjustes(false)} />
    </Contexto.Provider>
  );
}
