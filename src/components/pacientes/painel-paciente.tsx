'use client';

// Cadastro e ficha do paciente. Novo: abre vazio. Com id: busca a ficha no
// servidor (dados + histórico de cobranças) e abre para editar.
import { useEffect, useRef, useState, useTransition } from 'react';
import { abrirFichaPaciente, excluirPaciente, salvarPaciente } from '@/app/acoes';
import { IconCobrancas, IconExcluir, IconWhatsapp } from '@/components/icons';
import { Vazio } from '@/components/ui/vazio';
import { resumoErros, validarPaciente, type CampoPaciente, type ErrosPaciente } from '@/lib/validacao-paciente';
import { EsqueletoFormulario } from '@/components/esqueletos';
import { Confirmar } from '@/components/ui/confirmar';
import {
  GradeEscolha,
  Grupo,
  Linha,
  LinhaData,
  LinhaInterruptor,
  LinhaMascara,
  LinhaNumero,
  LinhaTexto,
  LinhaTextoLongo,
  LinhaFoto,
  Segmentado,
} from '@/components/ui/linhas';
import { ErroFormulario, Painel, RodapePainel } from '@/components/ui/painel';
import { SeloSituacao } from '@/components/ui/selo';
import { descreverAgenda, proximosVencimentos } from '@/lib/agenda';
import { DIAS_SEMANA_CURTOS, DIAS_SEMANA_LONGOS, hoje } from '@/lib/calendario';
import { FREQUENCIAS, SEXOS, situacao, urlFoto, type Cobranca, type Frequencia, type Paciente, type Sexo } from '@/lib/dominio';
import {
  cpfValido,
  dataCurta,
  dataPilula,
  dataParaCampo,
  idade,
  lerDataBr,
  mascaraCep,
  mascaraCpf,
  mascaraData,
  mascaraTelefone,
  reais,
  soDigitos,
} from '@/lib/formato';

interface Formulario {
  nome: string;
  nascimento: string;
  cpf: string;
  telefone: string;
  sexo: Sexo | null;
  /** Data URL da foto nova, ou o endereço da foto atual; null sem foto. */
  foto: string | null;
  /** A foto foi trocada ou removida nesta edição (só então vai para o servidor). */
  fotoMudou: boolean;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
  valor: number | null;
  frequencia: Frequencia;
  dia: number | null;
  inicio: string;
  observacoes: string;
  ativo: boolean;
}

function vazio(): Formulario {
  return {
    nome: '',
    nascimento: '',
    cpf: '',
    telefone: '',
    sexo: null,
    foto: null,
    fotoMudou: false,
    cep: '',
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    uf: '',
    valor: null,
    frequencia: 'semanal',
    dia: null,
    inicio: hoje(),
    observacoes: '',
    ativo: true,
  };
}

function doPaciente(p: Paciente): Formulario {
  return {
    nome: p.nome,
    nascimento: dataParaCampo(p.nascimento),
    cpf: p.cpf ? mascaraCpf(p.cpf) : '',
    telefone: p.telefone ? mascaraTelefone(p.telefone) : '',
    sexo: p.sexo,
    foto: urlFoto(p.id, p.fotoVersao),
    fotoMudou: false,
    cep: p.cep ? mascaraCep(p.cep) : '',
    logradouro: p.logradouro ?? '',
    numero: p.numero ?? '',
    complemento: p.complemento ?? '',
    bairro: p.bairro ?? '',
    cidade: p.cidade ?? '',
    uf: p.uf ?? '',
    valor: p.valor,
    frequencia: p.frequencia,
    dia: p.dia,
    inicio: p.inicio,
    observacoes: p.observacoes ?? '',
    ativo: p.ativo,
  };
}

const OPCOES_SEMANA = DIAS_SEMANA_CURTOS.map((d, i) => ({ valor: i, rotulo: d, titulo: DIAS_SEMANA_LONGOS[i] }));
const OPCOES_MES = Array.from({ length: 31 }, (_, i) => ({ valor: i + 1, rotulo: String(i + 1), titulo: `Dia ${i + 1}` }));

/** Busca o endereço do CEP no ViaCEP (serviço público dos Correios). */
async function buscarCep(cep: string) {
  const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
  if (!r.ok) return null;
  const j = (await r.json()) as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
  if (j.erro) return null;
  return { logradouro: j.logradouro ?? '', bairro: j.bairro ?? '', cidade: j.localidade ?? '', uf: j.uf ?? '' };
}

export function PainelPaciente({
  aberto,
  id,
  aoFechar,
  aoRegistrarPagamento,
}: {
  aberto: boolean;
  id: string | null;
  aoFechar: () => void;
  aoRegistrarPagamento: (c: Cobranca) => void;
}) {
  const [form, setForm] = useState<Formulario>(vazio);
  const [carregando, setCarregando] = useState(!!id);
  const [historico, setHistorico] = useState<Cobranca[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  /** Erro de cada campo: a linha fica em vermelho com a mensagem embaixo. */
  const [erros, setErros] = useState<ErrosPaciente>({});
  const [cepEstado, setCepEstado] = useState<'parado' | 'buscando' | 'nao-achou' | 'erro'>('parado');
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [salvando, iniciarSalvar] = useTransition();
  const ultimoCep = useRef('');
  /** Conta os endereços que chegaram pelo CEP: cada um anima as linhas preenchidas. */
  const [cepChegou, setCepChegou] = useState(0);
  const hojeIso = hoje();

  useEffect(() => {
    if (!id) return;
    let vivo = true;
    abrirFichaPaciente(id).then(ficha => {
      if (!vivo) return;
      if (ficha) {
        setForm(doPaciente(ficha.paciente));
        setHistorico(ficha.cobrancas);
      } else setErro('Paciente não encontrado.');
      setCarregando(false);
    });
    return () => {
      vivo = false;
    };
  }, [id]);

  const mudar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => {
    setForm(f => ({ ...f, [campo]: valor }));
    // Mexeu no campo: o vermelho dele sai (e o resumo do topo, se era o último).
    if (campo in erros) {
      const resto = { ...erros };
      delete resto[campo as CampoPaciente];
      setErros(resto);
      setErro(resumoErros(resto));
    }
  };

  // A cada tentativa com erro, leva até o primeiro campo em vermelho e põe o cursor nele.
  useEffect(() => {
    if (!tentativa) return;
    const t = setTimeout(() => {
      const linha = document.querySelector<HTMLElement>('[role="dialog"] [data-erro="true"]');
      if (!linha) return;
      linha.scrollIntoView({ block: 'center', behavior: 'smooth' });
      linha.querySelector<HTMLElement>('input, button, [role="radio"]')?.focus({ preventScroll: true });
    }, 60);
    return () => clearTimeout(t);
  }, [tentativa]);

  const aoMudarCep = (cep: string) => {
    mudar('cep', cep);
    const d = soDigitos(cep);
    if (d.length !== 8 || d === ultimoCep.current) {
      if (d.length < 8) setCepEstado('parado');
      return;
    }
    ultimoCep.current = d;
    setCepEstado('buscando');
    // O ViaCEP costuma responder num piscar: segura o esqueleto um instante para a
    // troca ser vista (e não parecer que o campo "pulou").
    Promise.all([buscarCep(d), new Promise(r => setTimeout(r, 550))])
      .then(([end]) => {
        if (ultimoCep.current !== d) return;
        if (!end) return setCepEstado('nao-achou');
        setForm(f => ({ ...f, ...end }));
        setCepChegou(n => n + 1);
        setCepEstado('parado');
      })
      .catch(() => ultimoCep.current === d && setCepEstado('erro'));
  };

  const nascimentoIso = lerDataBr(form.nascimento);
  const anos = nascimentoIso ? idade(nascimentoIso, hojeIso) : null;
  const cpfCompleto = soDigitos(form.cpf).length === 11;
  const agendaPronta = form.frequencia === 'quinzenal' || form.dia != null;
  const agenda = { frequencia: form.frequencia, dia: form.frequencia === 'quinzenal' ? null : form.dia, inicio: form.inicio };
  const proximas = agendaPronta ? proximosVencimentos(agenda, form.inicio > hojeIso ? form.inicio : hojeIso, 3) : [];
  const anoAtual = Number(hojeIso.slice(0, 4));

  const mostrarErros = (novos: ErrosPaciente, geral?: string) => {
    setErros(novos);
    setErro(resumoErros(novos) ?? geral ?? null);
    setTentativa(t => t + 1);
  };

  const salvar = () => {
    // Confere no aparelho antes de enviar: o que falta fica em vermelho na hora.
    const faltando = validarPaciente(form);
    if (Object.keys(faltando).length) return mostrarErros(faltando);
    iniciarSalvar(async () => {
      const r = await salvarPaciente({
        id,
        nome: form.nome,
        nascimento: nascimentoIso,
        cpf: form.cpf,
        telefone: form.telefone,
        sexo: form.sexo,
        foto: form.fotoMudou ? form.foto : undefined,
        cep: form.cep,
        logradouro: form.logradouro,
        numero: form.numero,
        complemento: form.complemento,
        bairro: form.bairro,
        cidade: form.cidade,
        uf: form.uf,
        valor: form.valor ?? Number.NaN,
        frequencia: form.frequencia,
        dia: form.frequencia === 'quinzenal' ? null : form.dia,
        inicio: form.inicio,
        observacoes: form.observacoes,
        ativo: form.ativo,
      });
      if (r.ok) aoFechar();
      // O servidor também aponta o campo (mesmas regras); sem campo, só o aviso do topo.
      else mostrarErros(r.campos ?? {}, r.erro);
    });
  };

  const excluir = () => {
    if (!id) return;
    iniciarSalvar(async () => {
      await excluirPaciente(id);
      aoFechar();
    });
  };

  const pendentes = historico.filter(c => !c.pagoEm && !c.dispensada && c.vencimento <= hojeIso);

  return (
    <>
      <Painel
        aberto={aberto}
        aoFechar={aoFechar}
        titulo={id ? form.nome.trim() || 'Ficha do paciente' : 'Novo paciente'}
        descricao="Dados do paciente e a agenda de cobrança"
        rodape={
          carregando ? undefined : (
            <RodapePainel
              secundario={{ rotulo: 'Cancelar', acao: aoFechar }}
              primario={{ rotulo: id ? 'Salvar' : 'Cadastrar paciente', acao: salvar, ocupado: salvando }}
            />
          )
        }
        subtelas={{
          historico: {
            titulo: 'Histórico de cobranças',
            conteudo: (
              <Grupo>
                {historico.length ? (
                  historico.map(c => (
                    <div key={c.id} className="flex min-h-[54px] items-center gap-3 px-4 py-2">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium tabular-nums">{dataCurta(c.vencimento)}</span>
                        <span className="block text-[12.5px] text-tinta-2">
                          {c.pagoEm ? `pago em ${dataCurta(c.pagoEm)}` : reais(c.valor)}
                        </span>
                      </span>
                      {c.pagoEm && (
                        <span className="text-[14px] font-semibold tabular-nums">{reais(c.valorPago ?? c.valor)}</span>
                      )}
                      <SeloSituacao situacao={situacao(c, hojeIso)} />
                    </div>
                  ))
                ) : (
                  <Vazio
                    compacto
                    Icone={IconCobrancas}
                    titulo="Nenhuma cobrança ainda"
                    texto="As cobranças aparecem aqui conforme a agenda do paciente."
                  />
                )}
              </Grupo>
            ),
          },
        }}
      >
        {carregando ? (
          <EsqueletoFormulario grupos={[4, 7, 4]} />
        ) : (
          <>
            <ErroFormulario erro={erro} tentativa={tentativa} />

            {/* Em atraso: atalho para registrar o pagamento direto da ficha. */}
            {pendentes.length > 0 && (
              <div className="entra mt-2 rounded-cartao bg-tinta p-4 text-sobre-tinta shadow-escuro">
                <p className="text-[13px] text-tinta-escura-2">
                  {pendentes.length === 1 ? '1 cobrança em aberto' : `${pendentes.length} cobranças em aberto`}
                </p>
                <p className="mt-0.5 text-[24px] font-bold tracking-tight tabular-nums">
                  {reais(pendentes.reduce((s, c) => s + c.valor, 0))}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {pendentes.slice(0, 4).map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => aoRegistrarPagamento(c)}
                      className="foco aperta inline-flex h-[34px] items-center gap-1.5 rounded-pilula bg-superficie px-3.5 text-[13px] font-semibold text-tinta"
                    >
                      Recebi {dataPilula(c.vencimento, anoAtual)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <Grupo titulo="Dados">
              <LinhaFoto nome={form.nome} foto={form.foto} aoMudar={foto => setForm(f => ({ ...f, foto, fotoMudou: true }))} />
              <LinhaTexto
                rotulo="Nome"
                valor={form.nome}
                aoMudar={v => mudar('nome', v)}
                placeholder="Nome completo"
                autoFocus={!id}
                erro={erros.nome}
              />
              <LinhaMascara
                rotulo="Nascimento"
                valor={form.nascimento}
                aoMudar={v => mudar('nascimento', v)}
                mascara={mascaraData}
                placeholder="DD/MM/AAAA"
                dica={anos != null && anos >= 0 ? `${anos} anos` : form.nascimento.length === 10 ? 'Data inválida' : undefined}
                erro={erros.nascimento}
              />
              <Segmentado rotulo="Sexo" opcoes={SEXOS} valor={form.sexo} aoMudar={v => mudar('sexo', v)} />
              <LinhaMascara
                rotulo="CPF"
                valor={form.cpf}
                aoMudar={v => mudar('cpf', v)}
                mascara={mascaraCpf}
                placeholder="000.000.000-00"
                dica={cpfCompleto && !cpfValido(form.cpf) ? 'CPF inválido. Confira os números.' : undefined}
                erro={erros.cpf}
              />
              <LinhaMascara
                rotulo="WhatsApp"
                valor={form.telefone}
                aoMudar={v => mudar('telefone', v)}
                mascara={mascaraTelefone}
                modo="tel"
                placeholder="(00) 00000-0000"
                acessorio={<IconWhatsapp size={18} className="shrink-0 text-tinta-3" />}
                erro={erros.telefone}
              />
            </Grupo>

            <Grupo
              titulo="Endereço"
              rodape={
                cepEstado === 'nao-achou'
                  ? 'CEP não encontrado. Preencha o endereço à mão.'
                  : cepEstado === 'erro'
                    ? 'Sem conexão para buscar o CEP. Preencha à mão.'
                    : 'Digite o CEP e o endereço se preenche sozinho.'
              }
            >
              <LinhaMascara
                rotulo="CEP"
                valor={form.cep}
                aoMudar={aoMudarCep}
                mascara={mascaraCep}
                placeholder="00000-000"
                acessorio={cepEstado === 'buscando' ? <span className="spinner sm" /> : null}
              />
              {/* Buscando o CEP: esqueleto com brilho nas linhas que o CEP preenche; ao chegar,
                  os valores entram em cascata (rua, bairro, cidade, estado). */}
              <LinhaTexto
                rotulo="Rua"
                valor={form.logradouro}
                aoMudar={v => mudar('logradouro', v)}
                carregando={cepEstado === 'buscando'}
                chegou={cepChegou}
                larguraEsqueleto="62%"
              />
              <LinhaTexto rotulo="Número" valor={form.numero} aoMudar={v => mudar('numero', v)} maxLength={20} />
              <LinhaTexto
                rotulo="Complemento"
                valor={form.complemento}
                aoMudar={v => mudar('complemento', v)}
                placeholder="Opcional"
              />
              <LinhaTexto
                rotulo="Bairro"
                valor={form.bairro}
                aoMudar={v => mudar('bairro', v)}
                carregando={cepEstado === 'buscando'}
                chegou={cepChegou}
                atrasoChegada={70}
                larguraEsqueleto="40%"
              />
              <LinhaTexto
                rotulo="Cidade"
                valor={form.cidade}
                aoMudar={v => mudar('cidade', v)}
                carregando={cepEstado === 'buscando'}
                chegou={cepChegou}
                atrasoChegada={140}
                larguraEsqueleto="34%"
              />
              <LinhaTexto
                rotulo="Estado"
                valor={form.uf}
                aoMudar={v => mudar('uf', v.toUpperCase().slice(0, 2))}
                placeholder="UF"
                maxLength={2}
                carregando={cepEstado === 'buscando'}
                chegou={cepChegou}
                atrasoChegada={210}
                larguraEsqueleto="14%"
              />
            </Grupo>

            <Grupo
              titulo="Cobrança"
              rodape={
                agendaPronta && form.valor ? (
                  <span key={proximas.join()} className="troca block">
                    <strong className="font-semibold text-tinta">
                      {reais(form.valor)} {descreverAgenda(agenda)}.
                    </strong>{' '}
                    Próximas: {proximas.map(v => dataPilula(v, anoAtual)).join(', ')}.
                  </span>
                ) : (
                  'Cada paciente tem o próprio valor e a própria agenda.'
                )
              }
            >
              <LinhaNumero
                rotulo="Valor"
                valor={form.valor}
                aoMudar={v => mudar('valor', v)}
                prefixo="R$"
                moeda
                placeholder="R$ 0,00"
                erro={erros.valor}
              />
              <Segmentado
                rotulo="Frequência"
                opcoes={FREQUENCIAS}
                valor={form.frequencia}
                aoMudar={v => {
                  mudar('frequencia', v);
                  // Trocou a frequência: o dia escolhido (e o erro dele) recomeça.
                  mudar('dia', null);
                }}
              />
              {form.frequencia === 'semanal' && (
                <GradeEscolha rotulo="Dia do vencimento" opcoes={OPCOES_SEMANA} valor={form.dia} aoMudar={v => mudar('dia', v)} erro={erros.dia} />
              )}
              {form.frequencia === 'mensal' && (
                <GradeEscolha rotulo="Dia do vencimento" opcoes={OPCOES_MES} valor={form.dia} aoMudar={v => mudar('dia', v)} erro={erros.dia} />
              )}
              <LinhaData
                rotulo={form.frequencia === 'quinzenal' ? 'Primeiro vencimento' : 'Cobrar a partir de'}
                valor={form.inicio}
                aoMudar={v => v && mudar('inicio', v)}
                erro={erros.inicio}
              />
            </Grupo>

            <Grupo titulo="Observações">
              <LinhaTextoLongo
                rotulo="Anotações sobre pagamento"
                valor={form.observacoes}
                aoMudar={v => mudar('observacoes', v)}
                placeholder="Ex.: paga sempre por Pix, prefere lembrete na véspera"
              />
            </Grupo>

            {id && (
              <>
                <Grupo>
                  <Linha
                    rotulo="Histórico de cobranças"
                    valor={historico.length ? `${historico.length}` : null}
                    vazio="Nenhuma"
                    subtela="historico"
                  />
                  <LinhaInterruptor
                    rotulo="Paciente ativo"
                    dica="Inativo não gera cobranças novas."
                    ligado={form.ativo}
                    aoMudar={v => mudar('ativo', v)}
                  />
                </Grupo>
                <button
                  type="button"
                  onClick={() => setConfirmarExclusao(true)}
                  className="foco mt-5 inline-flex min-h-[var(--toque)] w-full items-center justify-center gap-2 rounded-pilula text-[14px] font-semibold text-risco transition-colors hover:bg-superficie"
                >
                  <IconExcluir size={18} /> Excluir paciente
                </button>
              </>
            )}
          </>
        )}
      </Painel>
      <Confirmar
        aberto={confirmarExclusao}
        aoFechar={() => setConfirmarExclusao(false)}
        titulo={`Excluir ${form.nome || 'paciente'}?`}
        texto={
          <>
            Apaga o cadastro e {historico.length ? `as ${historico.length} cobranças do histórico` : 'o histórico de cobranças'}.
            Não dá para desfazer. Para só parar de cobrar, deixe o paciente inativo.
          </>
        }
        aoConfirmar={excluir}
      />
    </>
  );
}
