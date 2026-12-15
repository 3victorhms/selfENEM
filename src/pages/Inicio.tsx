import { Link } from 'react-router-dom'
import { AREAS, CICLOS, TODOS_TOPICOS } from '../data/matriz'
import { useEstado, dominioPorTopico, questoesPorDia } from '../lib/storage'
import { cicloAtual, gerarSemana, inicioDaSemana, isoDia, semanasAteProva } from '../lib/rotina'
import { chaveAula } from '../data/subtopicos'
import SessaoCard from './SessaoCard'
import Constancia from './Constancia'
import Icone, { Selo } from '../components/Icone'

export default function Inicio() {
  const { perfil, respostas, sessoesFeitas, minutosPorDia, aulasConcluidas } = useEstado()
  if (!perfil) return null
  const hoje = new Date()
  const hojeIso = isoDia(hoje)
  const dom = dominioPorTopico(respostas)
  const ini = inicioDaSemana(hoje)
  const semana = gerarSemana(perfil, ini, dom)
  const feita = (x: (typeof semana)[number]) => sessoesFeitas.includes(x.id) || (!!x.aula && aulasConcluidas.includes(chaveAula(x.topico!.id, x.aula.id)))
  const deHoje = semana.filter((s) => s.data === hojeIso)
  const feitasHoje = deHoje.filter(feita).length
  const ciclo = CICLOS.find((c) => c.id === cicloAtual(perfil, hoje))!
  const porDia = questoesPorDia(respostas)
  const diasEstudados = new Set([...Object.keys(minutosPorDia).filter((d) => minutosPorDia[d] > 0), ...Object.keys(porDia)]).size
  const iniIso = isoDia(ini)
  const daSemana = (d: string) => d >= iniIso && d <= hojeIso
  const aulasSemana = semana.filter((s) => (s.tipo === 'teoria' || s.tipo === 'revisao') && feita(s)).length
  const aulasMeta = semana.filter((s) => s.tipo === 'teoria' || s.tipo === 'revisao').length
  const questoesSemana = Object.entries(porDia).filter(([d]) => daSemana(d)).reduce((s, [, n]) => s + n, 0)
  const minutosSemana = Object.entries(minutosPorDia).filter(([d]) => daSemana(d)).reduce((s, [, n]) => s + n, 0)
  const dataProva = new Date(perfil.dataProva + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <section className="painel">
      <div className="resumo cartao">
        <div className="saudacao">
          <span className="avatar" aria-hidden="true">{(perfil.nome || 'V')[0].toUpperCase()}</span>
          <div>
            <h1>Olá{perfil.nome ? `, ${perfil.nome}` : ''}</h1>
            <p>Prova em {dataProva}</p>
          </div>
        </div>
        <div className="numeros">
          <div className="numero"><Selo nome="calendario" cor="var(--acao)" /><span><b>{semanasAteProva(perfil, hoje)}</b> semanas até a prova</span></div>
          <div className="numero"><Selo nome="check" cor="var(--a-natureza)" /><span><b>{diasEstudados}</b> {diasEstudados === 1 ? 'dia estudado' : 'dias estudados'}</span></div>
          <Link to="/estudar?ver=ciclos" className="numero"><Selo nome="ciclo" cor={ciclo.cor} /><span>Ciclo<b className="linha">{ciclo.nome}</b></span></Link>
        </div>
      </div>

      <Meta />

      <div className="painel-grade">
        <div className="cartao">
          <div className="cartao-topo">
            <h2><Icone nome="rotina" /> Metas de hoje</h2>
            {deHoje.length > 0 && <span className="contagem">{feitasHoje} de {deHoje.length}</span>}
          </div>
          {deHoje.length > 0 && <div className="barra" aria-hidden="true"><span style={{ width: `${(100 * feitasHoje) / deHoje.length}%` }} /></div>}
          {deHoje.length === 0 ? (
            <p className="vazio">Hoje não tem tarefa na sua rotina. Para adiantar, veja a <Link to="/rotina">rotina da semana</Link> ou <Link to="/questoes">resolva questões</Link>.</p>
          ) : deHoje.map((s) => <SessaoCard key={s.id} s={s} doDia={deHoje} />)}
          <Link to="/rotina" className="link-rodape">Ver a semana inteira <Icone nome="seta" tamanho={16} /></Link>
        </div>

        <Constancia minutos={minutosPorDia} questoes={porDia} />

        <div className="cartao">
          <h2><Icone nome="alvo" /> Esta semana</h2>
          <ul className="metas-semana">
            <li><Selo nome="play" cor="var(--a-matematica)" tamanho="p" /><span>Aulas concluídas</span><b>{aulasSemana}<small> / {aulasMeta}</small></b></li>
            <li><Selo nome="questoes" cor="var(--a-humanas)" tamanho="p" /><span>Questões respondidas</span><b>{questoesSemana}</b></li>
            <li><Selo nome="relogio" cor="var(--a-linguagens)" tamanho="p" /><span>Tempo de estudo</span><b>{Math.floor(minutosSemana / 60)}h{String(minutosSemana % 60).padStart(2, '0')}</b></li>
          </ul>
          <h3>Acerto por área</h3>
          {AREAS.map((a) => {
            const tps = TODOS_TOPICOS.filter((t) => t.materia.area === a.id && dom[t.id])
            const acertos = tps.reduce((s, t) => s + dom[t.id].acertos, 0)
            const total = tps.reduce((s, t) => s + dom[t.id].total, 0)
            const pct = total ? Math.round((100 * acertos) / total) : 0
            return (
              <div key={a.id} className="area-linha" style={{ '--cor': a.cor } as React.CSSProperties}>
                <div className="area-nome"><span>{a.nome.split(',')[0].replace(' e suas Tecnologias', '')}</span><span className="area-num">{total ? `${pct}%` : '–'}</span></div>
                <div className="barra fina"><span style={{ width: `${pct}%` }} /></div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// Frases curtas que mudam a cada dia, para a meta não virar paisagem.
const FRASES = [
  'Cada aula de hoje é um passo até lá.',
  'Constância vence intensidade. Faça a parte de hoje.',
  'Quem chega lá é quem continua estudando nos dias comuns.',
  'Uma questão a mais hoje é um ponto a mais em novembro.',
  'Errar agora é treino. Errar na prova é o que você está evitando.',
  'Seu eu de novembro vai agradecer pelo estudo de hoje.',
  'Não precisa ser perfeito, precisa ser feito.',
]

function Meta() {
  const { perfil } = useEstado()
  if (!perfil) return null
  const m = perfil.meta
  const dias = Math.max(0, Math.ceil((new Date(perfil.dataProva + 'T12:00:00').getTime() - Date.now()) / 864e5))
  const frase = FRASES[Math.floor(Date.now() / 864e5) % FRASES.length]
  if (!m?.curso) {
    return (
      <Link to="/perfil" className="cartao meta vazia">
        <Selo nome="alvo" cor="var(--acao)" />
        <span><b>Qual curso você quer?</b><br /><small>Coloque sua meta no perfil para vê-la aqui todo dia.</small></span>
      </Link>
    )
  }
  return (
    <div className="cartao meta">
      <Selo nome="alvo" cor="var(--acao)" />
      <div>
        <span className="tarefa-tipo">Sua meta</span>
        <p className="meta-curso">{m.curso}{m.faculdade ? ` na ${m.faculdade}` : ''}</p>
        <p className="dica">{m.nota ? `Nota de corte alvo: ${m.nota}. ` : ''}Faltam {dias} dias. {frase}</p>
      </div>
    </div>
  )
}
