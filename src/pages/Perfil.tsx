import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CICLOS, MATERIAS } from '../data/matriz'
import { setEstado, useEstado, type Perfil as TPerfil } from '../lib/storage'
import { sairDaConta, useConta, useStatusSync } from '../lib/conta'

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

// Data provável do 1º dia do próximo ENEM; o aluno pode ajustar quando o INEP divulgar o edital.
const PADRAO: TPerfil = {
  nome: '',
  dataProva: '2027-11-07',
  horasSemana: 12,
  dias: [1, 2, 3, 4, 5, 6],
  materiasFracas: [],
  lingua: 'ingles',
}

export default function Perfil() {
  const { perfil } = useEstado()
  const { usuario } = useConta()
  const status = useStatusSync()
  const [p, setP] = useState<TPerfil>(perfil ?? { ...PADRAO, nome: usuario?.name ?? '' })
  const navegar = useNavigate()

  function salvar() {
    setEstado((e) => ({ ...e, perfil: p }))
    navegar('/')
  }

  return (
    <section>
      <h1>{perfil ? 'Seu perfil' : 'Vamos montar sua rotina'}</h1>
      <div className="cartao formulario">
        <label>Seu nome
          <input value={p.nome} onChange={(e) => setP({ ...p, nome: e.target.value })} placeholder="Como quer ser chamado" />
        </label>
        <label>Data da prova (1º dia)
          <input type="date" value={p.dataProva} onChange={(e) => setP({ ...p, dataProva: e.target.value })} />
        </label>
        <label>Horas de estudo por semana: <b>{p.horasSemana}h</b>
          <input type="range" min={2} max={40} value={p.horasSemana} onChange={(e) => setP({ ...p, horasSemana: Number(e.target.value) })} />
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
        <label>Ciclo de estudo
          <select value={p.ciclo ?? 'auto'} onChange={(e) => setP({ ...p, ciclo: e.target.value as TPerfil['ciclo'] })}>
            <option value="auto">Automático pela data da prova</option>
            {CICLOS.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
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
        <button className="botao-secundario" onClick={() => sairDaConta()}>Sair da conta</button>
      </div>
    </section>
  )
}
