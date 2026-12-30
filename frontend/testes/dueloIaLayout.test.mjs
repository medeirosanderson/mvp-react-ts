import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import { carregarComponente } from './auxiliares/carregarComponente.mjs'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'
import { iniciarDuelo, confirmarPreparacao } from '../src/dados/dueloIaPartida.mjs'

const TelaDueloIA = await carregarComponente('/src/componentes/TelaDueloIA.tsx')

test('duelo usa faixa e navegação da mão Solo, com clima consultável por clique', () => {
    const inicial = iniciarDuelo(cartasCaatinga, () => .1)
    const estado = confirmarPreparacao(inicial, inicial.preparacao.ofertaJogador.slice(0, 3).map(c => c.idDaCopia), () => .1, {}, false)
    estado.vez = 'jogador'
    const chave = 'biosdeck.dueloIa.conta-teste.teste-layout'
    const armazenamento = globalThis.localStorage
    globalThis.localStorage = { getItem: nome => nome === chave ? JSON.stringify(estado) : null, setItem() {} }
    try {
        const html = renderToStaticMarkup(createElement(TelaDueloIA, { contaId: 'conta-teste', perfilId: 'teste-layout', aoVoltar() {} }))
        assert.match(html, /class="mesa-topo"/)
        assert.match(html, /class="mesa-periodo"/)
        assert.match(html, /class="mesa-recursos"/)
        assert.match(html, /class="mesa-acoes" aria-label="Objetivos e ações da mão"/)
        assert.match(html, /class="navegacao-mao(?: |")/)
        assert.match(html, /class="fileira-mao"/)
        assert.match(html, /Seu baralho: 45 · SábIA: 45/)
        assert.doesNotMatch(html, /Pilha compartilhada/)
        assert.match(html, /aria-controls="janela-detalhes-clima-duelo"/)
        assert.match(html, /id="janela-detalhes-clima-duelo"/)
        assert.match(html, /Clima atual/)
        assert.match(html, /aria-controls="janela-detalhes-clima-duelo"/)
        assert.doesNotMatch(html, /Passe o mouse ou foque para ver detalhes/)
        assert.doesNotMatch(html, /class="duelo-predador"/)
        assert.doesNotMatch(html, /Descartar selecionada/)
        const botaoTroca = html.match(/<button[^>]*class="[^"]*botao-trocar-cartas[^"]*"[^>]*>[\s\S]*?<\/button>/)?.[0]
        assert.ok(botaoTroca, 'a troca aparece na faixa de ações da mão')
        assert.match(botaoTroca, /Trocar duas cartas por uma/)
        assert.doesNotMatch(botaoTroca, /<small>|Sem energia|renovável/)
        const css = readFileSync(new URL('../src/componentes/TelaDueloIA.css', import.meta.url), 'utf8')
        assert.match(css, /\.duelo-ia-em-jogo \.navegacao-mao \.fileira-mao \{[\s\S]*?--largura-leque:[^;]+;[\s\S]*?display: flex;/)
        assert.match(css, /\.duelo-ia-em-jogo \.navegacao-mao \.fileira-mao > \.carta-mao-com-acoes \+[\s\S]*?margin-left: calc\(-\.49 \* var\(--largura-leque\)\)/)
        assert.match(css, /\.navegacao-mao\.modo-troca-mao \.fileira-mao > \.carta-mao-com-acoes[\s\S]*?flex: 0 1 var\(--largura-leque\)/)
        assert.match(css, /\.carta-mao-com-acoes:not\(:hover, :has\(:focus-visible\)\) \.carta-visual:not\(\.carta-selecionada\)[\s\S]*?\.carta-rodape-nome, & \.indicadores-carta-horizontal/)
        assert.match(css, /\.duelo-ia-em-jogo \.navegacao-mao\.modo-troca-mao \.detalhes-carta\{display:none\}/)
        assert.match(css, /\.duelo-ia-tela \.carta-com-detalhes \.detalhes-carta\{visibility:hidden;opacity:0;pointer-events:none\}/)
        assert.match(css, /\.duelo-ia-tela \.carta-com-detalhes:has\(> \.carta-visual:focus-visible\) \.detalhes-carta/)
        const componente = readFileSync(new URL('../src/componentes/TelaDueloIA.tsx', import.meta.url), 'utf8')
        assert.match(componente, /estado\.expulsaoPendente && createPortal\([\s\S]*?Escolha uma presa para fugir/)
        assert.match(componente, /resolverExpulsaoPredador\(estado, entrada\.copia\.idDaCopia\)/)
        assert.match(componente, /inert=\{!!jogador\?\.ofertaHabitat\.length \|\| !!estado\.expulsaoPendente/)
        assert.match(componente, /carta-troca-escolhida/)
        assert.match(componente, /marca-carta-troca/)
        assert.match(componente, /trocaAtiva \? 'modo-troca-mao' : ''/)
        assert.match(componente, /selecionada=\{trocaAtiva \? troca\.includes\(c\.idDaCopia\) : selecionada\?\.idDaCopia === c\.idDaCopia\}/)
        assert.doesNotMatch(componente, /Escolha um espaço (vazio|de vegetação|de animal)/)
        assert.doesNotMatch(componente, /Escolha duas cartas para trocar/)
    } finally {
        globalThis.localStorage = armazenamento
    }
})

test('preparação e resultado do duelo ocupam a tela sem margem branca', () => {
    const css = readFileSync(new URL('../src/componentes/TelaDueloIA.css', import.meta.url), 'utf8')
    assert.match(css, /\.duelo-ia-tela:not\(\.duelo-ia-em-jogo\)\{[^}]*width:calc\(100% \+ 16px\);[^}]*margin:-8px;/)
    assert.match(css, /\.duelo-preparacao-grid\{[^}]*grid-template-columns:/)
    assert.match(css, /\.diario-paginas\{[^}]*grid-template-columns:/)
})

test('resultado aberto pelo histórico reutiliza a composição completa do caderno', () => {
    const componente = readFileSync(new URL('../src/componentes/TelaHistoricoDueloIA.tsx', import.meta.url), 'utf8')
    const cssHistorico = readFileSync(new URL('../src/componentes/TelaHistoricoDueloIA.css', import.meta.url), 'utf8')
    const cssDuelo = readFileSync(new URL('../src/componentes/TelaDueloIA.css', import.meta.url), 'utf8')
    assert.match(componente, /className="duelo-historico-cena duelo-ia-tela duelo-ia-resultado"/)
    assert.match(componente, /<div className="duelo-ia-conteudo">[\s\S]*?<ResultadoDuelo/)
    assert.match(cssDuelo, /\.duelo-ia-tela\.duelo-ia-resultado\{[^}]*diario-campo-aberto\.webp/)
    assert.match(cssHistorico, /\.duelo-historico-recompensa\{[^}]*position:fixed/)
})

test('preparação exibe cinco opções e dificuldade e resultado separa placar das estatísticas', () => {
    const chave = 'biosdeck.dueloIa.conta-teste.teste-telas'
    const armazenamento = globalThis.localStorage
    let estado = iniciarDuelo(cartasCaatinga, () => .1)
    globalThis.localStorage = { getItem: nome => nome === chave ? JSON.stringify(estado) : null, setItem() {} }
    try {
        const preparacao = renderToStaticMarkup(createElement(TelaDueloIA, { contaId: 'conta-teste', perfilId: 'teste-telas', aoVoltar() {} }))
        assert.equal((preparacao.match(/aria-pressed=/g) ?? []).length, 5)
        assert.match(preparacao, /Sua mão inicial/)
        assert.match(preparacao, /Opções da fileira/)
        assert.equal((preparacao.match(/type="radio"/g) ?? []).length, 4)
        estado = confirmarPreparacao(estado, estado.preparacao.ofertaJogador.slice(0, 3).map(c => c.idDaCopia), () => .1, {}, false)
        estado.fase = 'resultado'
        estado.resultado = { vencedor: 'jogador', criterio: 'pontuação' }
        estado.jogador.pontos = 68
        estado.ia.pontos = 11
        const resultado = renderToStaticMarkup(createElement(TelaDueloIA, { contaId: 'conta-teste', perfilId: 'teste-telas', aoVoltar() {} }))
        assert.match(resultado, /class="diario-paginas"/)
        assert.match(resultado, /Pontuação final/)
        assert.match(resultado, /Habitat mais usado/)
        assert.match(resultado, /Carta que mais pontuou/)
        assert.match(resultado, /Desafios concluídos/)
        assert.match(resultado, />68<|>68<!-- -->/)
        assert.match(resultado, />11<|>11<!-- -->/)
    } finally {
        globalThis.localStorage = armazenamento
    }
})
