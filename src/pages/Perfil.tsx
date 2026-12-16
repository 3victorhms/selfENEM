import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AREAS, MATERIAS } from '../data/matriz'
import { setEstado, useEstado, type Perfil as TPerfil } from '../lib/storage'
import { sairDaConta, useConta, useStatusSync } from '../lib/conta'
import { ehAdmin } from '../lib/autorais'
import { fimDo, formatarData, gerarPlano, isoDia, MODOS, type Modo } from '../lib/rotina'

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const nomeArea = (n: string) => n.split(',')[0].replace(' e suas Tecnologias', '')

// Data provável do 1º dia do próximo ENEM; o aluno pode ajustar quando o INEP divulgar o edital.
const PADRAO: TPerfil = {
  nome: '',
  dataProva: '2027-11-07',
  horasSemana: MODOS.equilibrado.horasSemana,
  dias: MODOS.equilibrado.dias,
  materiasFracas: [],
  lingua: 'ingles',
  modo: 'equilibrado',
  focos: [],
}

/** Diz se o plano cabe no tempo escolhido e o que mudar se não couber. */
function Viabilidade({ p }: { p: TPerfil }) {
  const plano = useMemo(() => gerarPlano(p), [p])
  const horas = Math.round(plano.minutosConteudo / 60)
  if (!plano.sessoes.length) return <div className="viabilidade ruim"><b>Escolha datas e dias de estudo para montar o plano.</b></div>
  if (plano.fimConteudo) {
    const folga = Math.round((new Date(plano.inicioRetaFinal).getTime() - new Date(plano.fimConteudo).getTime()) / 6048e5)
    return (
      <div className="viabilidade boa">
        <b>Dá tempo.</b> Você vê as {plano.aulasTotal} aulas ({horas} horas de conteúdo) até {formatarData(plano.fimConteudo, true)}
        {folga > 0 ? `, com ${folga} ${folga === 1 ? 'semana' : 'semanas'} de folga,` : ''} e a reta final de revisão e simulados começa em {formatarData(plano.inicioRetaFinal)}.
      </div>
    )
  }
  const faltam = plano.aulasTotal - plano.aulasAgendadas
  return (
    <div className="viabilidade ruim">
      <b>Não dá tempo de ver tudo.</b> Ficariam {faltam} de {plano.aulasTotal} aulas de fora. Para caber, estude cerca de {plano.horasNecessarias} horas por semana
      {p.modo !== 'leve' ? ', troque para o modo Leve (só o que mais cai)' : ''} ou aumente o período do plano.
    </div>
  )
}

export default function Perfil() {
  const { perfil } = useEstado()
  const { usuario } = useConta()
  const status = useStatusSync()
  const [p, setP] = useState<TPerfil>(() => {
    const base = perfil ?? { ...PADRAO, nome: usuario?.name ?? '' }
    return { ...base, modo: base.modo ?? 'equilibrado', focos: base.focos ?? [], dataInicio: base.dataInicio ?? isoDia(new Date()) }
  })
  const navegar = useNavigate()
  const meta = p.meta ?? { curso: '', faculdade: '' }

  function salvar() {
    setEstado((e) => ({ ...e, perfil: p }))
    navegar('/')
  }
  function escolherModo(m: Modo) {
    setP({ ...p, modo: m, horasSemana: MODOS[m].horasSemana, dias: MODOS[m].dias })
  }
  function alternarFoco(a: TPerfil['focos'] extends (infer T)[] | undefined ? T : never) {
    const f = p.focos ?? []
    if (f.includes(a)) setP({ ...p, focos: f.filter((x) => x !== a) })
    else if (f.length < 2) setP({ ...p, focos: [...f, a] })
    else setP({ ...p, focos: [f[1], a] })
  }

  return (
    <section>
      <h1>{perfil ? 'Seu perfil e sua rotina' : 'Vamos montar sua rotina'}</h1>

      <div className="cartao formulario">
        <h2>Sua meta</h2>
        <p className="dica">O curso que você quer aparece todo dia no Início, para lembrar por que você está estudando.</p>
        <label>Seu nome
          <input value={p.nome} onChange={(e) => setP({ ...p, nome: e.target.value })} placeholder="Como quer ser chamado" />
        </label>
        <div className="duas-colunas">
          <label>Curso dos sonhos
            <input value={meta.curso} onChange={(e) => setP({ ...p, meta: { ...meta, curso: e.target.value } })} placeholder="Ex.: Medicina" />
          </label>
          <label>Faculdade
            <input value={meta.faculdade} onChange={(e) => setP({ ...p, meta: { ...meta, faculdade: e.target.value } })} placeholder="Ex.: UFMG" />
          </label>
        </div>
        <label>Nota de corte que você quer alcançar (opcional)
          <input type="number" min={300} max={1000} value={meta.nota ?? ''} placeholder="Ex.: 780"
            onChange={(e) => setP({ ...p, meta: { ...meta, nota: e.target.value ? Number(e.target.value) : undefined } })} />
        </label>
      </div>

      <div className="cartao formulario">
        <h2>Ritmo de estudo</h2>
        <div className="modos" role="radiogroup" aria-label="Ritmo de estudo">
          {(Object.keys(MODOS) as Modo[]).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={p.modo === m} className={`modo ${p.modo === m ? 'ativo' : ''}`} onClick={() => escolherModo(m)}>
              <b>{MODOS[m].nome}</b>
              <span>{MODOS[m].resumo}</span>
              <small>{MODOS[m].horasSemana}h por semana</small>
            </button>
          ))}
        </div>
        <fieldset>
          <legend>Áreas de foco (até 2)</legend>
          <p className="dica">Elas andam mais rápido na rotina e, no modo Leve, entram mais completas.</p>
          <div className="chips">
            {AREAS.map((a) => (
              <label key={a.id} className="chip">
                <input type="checkbox" checked={p.focos?.includes(a.id) ?? false} onChange={() => alternarFoco(a.id)} />
                {nomeArea(a.nome)}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="duas-colunas">
          <label>Começar em
            <input type="date" value={p.dataInicio} onChange={(e) => setP({ ...p, dataInicio: e.target.value })} />
          </label>
          <label>Terminar até
            <input type="date" value={fimDo(p)} max={p.dataProva} onChange={(e) => setP({ ...p, dataFim: e.target.value })} />
          </label>
        </div>
        <label>Data da prova (1º dia)
          <input type="date" value={p.dataProva} onChange={(e) => setP({ ...p, dataProva: e.target.value })} />
        </label>
        <label>Horas de estudo por semana: <b>{p.horasSemana}h</b>
          <input type="range" min={2} max={50} value={p.horasSemana} onChange={(e) => setP({ ...p, horasSemana: Number(e.target.value) })} />
        </label>
        <fieldset>
          <legend>Dias em que você estuda</legend>
          <div className="chips">
            {DIAS.map((d, i) => (
              <label key={d} className="chip">
                <input type="checkbox" checked={p.dias.includes(i)}
                  onChange={() => setP({ ...p, dias: p.dias.includes(i) ? p.dias.filter((x) => x !== i) : [...p.dias, i] })} />
                {d}
              </label>
            ))}
          </div>
        </fieldset>
        <Viabilidade p={p} />
        <fieldset>
          <legend>Matérias em que você tem mais dificuldade</legend>
          <div className="chips">
            {MATERIAS.map((m) => (
              <label key={m.id} className="chip">
                <input type="checkbox" checked={p.materiasFracas.includes(m.id)}
                  onChange={() => setP({ ...p, materiasFracas: p.materiasFracas.includes(m.id) ? p.materiasFracas.filter((x) => x !== m.id) : [...p.materiasFracas, m.id] })} />
                {m.nome}
              </label>
            ))}
          </div>
        </fieldset>
        <label>Língua estrangeira
          <select value={p.lingua} onChange={(e) => setP({ ...p, lingua: e.target.value as TPerfil['lingua'] })}>
            <option value="ingles">Inglês</option>
            <option value="espanhol">Espanhol</option>
          </select>
        </label>
        <button className="botao-primario" disabled={p.dias.length === 0} onClick={salvar}>
          {perfil ? 'Salvar' : 'Criar minha rotina'}
        </button>
      </div>

      <div className="cartao formulario">
        <h2>Sua conta</h2>
        <p className="conta-linha"><span className="avatar pequeno" aria-hidden="true">{(usuario?.name || usuario?.email || '?')[0].toUpperCase()}</span>
          <span><b>{usuario?.name}</b><br /><small>{usuario?.email}</small></span></p>
        <p className="dica">{{ salvando: 'Salvando seu progresso…', salvo: 'Progresso salvo na sua conta. Entre em outro aparelho e ele estará lá.', erro: 'Não foi possível salvar agora. O progresso fica no aparelho e é enviado quando a internet voltar.', desligado: 'Sincronização desligada.' }[status]}</p>
        <LinkAdmin />
        <button className="botao-secundario" onClick={() => sairDaConta()}>Sair da conta</button>
      </div>
    </section>
  )
}

/** Atalho para o painel, visível só para a conta administradora. */
function LinkAdmin() {
  const [admin, setAdmin] = useState(false)
  useEffect(() => { ehAdmin().then(setAdmin).catch(() => {}) }, [])
  return admin ? <p><Link to="/admin">Abrir o painel do administrador</Link></p> : null
}
