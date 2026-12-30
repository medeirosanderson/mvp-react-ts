import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { carregarModulo } from './auxiliares/carregarComponente.mjs'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'
import { iniciarDuelo, confirmarPreparacao } from '../src/dados/dueloIaPartida.mjs'

test('painel oferece Loja no menu e Biblioteca no topo e arte própria para o histórico', async () => {
    const { default: Cabecalho } = await carregarModulo('/src/componentes/CabecalhoPerfilSolo.tsx')
    const html = renderToStaticMarkup(createElement(Cabecalho, { aoVoltar() {}, aoAbrirBiblioteca() {} }))
    assert.match(html, /Biblioteca/)
    assert.doesNotMatch(html, /Loja/)
    const painel = readFileSync('src/componentes/TelaPainelPerfilSolo.tsx', 'utf8')
    assert.match(painel, /<ul className="painel-solo-secoes">\s*<Atalho rotulo="Loja"[^>]*aoAbrir=\{atalhos\?\.loja\}/)
    assert.match(painel, /imagem="historico.png" aoAbrir=\{atalhos\?\.historico\}/)
    assert.equal(readFileSync('public/perfis-solo/painel/historico.png').toString('ascii', 1, 4), 'PNG')
})

test('menu usa a moldura da mesa e a cor de retorno não se aplica a Sair', () => {
    const mesa = readFileSync('src/componentes/MesaCompacta.css', 'utf8')
    assert.ok(mesa.includes('.painel-solo-menu :is(.painel-solo-principal, .painel-solo-secao)::before'))
    const estilos = readFileSync('src/index.css', 'utf8')
    assert.ok(estilos.includes('.cabecalho-perfil-solo-voltar:not(.cabecalho-perfil-solo-sair)'))
    assert.ok(estilos.includes('--verde-retorno: #294b32'))
})

test('somente o relatório arquivado troca as ações do rodapé por Voltar ao histórico', async () => {
    const { ResultadoDuelo } = await carregarModulo('/src/componentes/TelaDueloIA.tsx')
    const inicio = iniciarDuelo(cartasCaatinga, () => .1)
    const estado = confirmarPreparacao(inicio, inicio.preparacao.ofertaJogador.slice(0, 3).map(c => c.idDaCopia))
    const render = aoJogarNovamente => renderToStaticMarkup(createElement(ResultadoDuelo, {
        estado, jogador: estado.jogador, ia: estado.ia, aoVoltar() {}, aoJogarNovamente,
    }))
    assert.match(render(), /<footer[^>]*>.*Voltar ao histórico.*<\/footer>/)
    assert.doesNotMatch(render(), /Jogar novamente|Modos de jogo/)
    assert.match(render(() => {}), /Jogar novamente.*Modos de jogo/)
    assert.doesNotMatch(readFileSync('src/componentes/TelaHistoricoDueloIA.tsx', 'utf8'), /Partida registrada sem bônus|aoJogarNovamente/)
})
