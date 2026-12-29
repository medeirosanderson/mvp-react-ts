import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { carregarComponente } from './auxiliares/carregarComponente.mjs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { imagensMissao, cartaLiberadaNaVitoria, cartasLiberadasNaVitoria } from '../src/dados/apresentacaoMissoesHistoria.ts'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'

test('cada missão tem arte própria disponível', () => {
    const caminhos = Object.values(imagensMissao)
    assert.equal(new Set(caminhos).size, 19)
    for (const caminho of caminhos) {
        const imagem = readFileSync(new URL(`../public${caminho}`, import.meta.url))
        assert.equal(imagem.toString('ascii', 0, 4), 'RIFF', caminho)
        assert.equal(imagem.toString('ascii', 8, 12), 'WEBP', caminho)
    }
})

test('as cartas de recompensa existem e só aparecem na primeira vitória', () => {
    for (const [missao, id] of [['missao-4', 'onca-parda'], ['missao-7', 'pira-tamandua'], ['missao-9', 'arara-azul-de-lear']]) {
        assert.equal(cartaLiberadaNaVitoria(missao, true), id)
        assert.ok(cartasCaatinga.some(carta => carta.id === id))
        assert.equal(cartaLiberadaNaVitoria(missao, false), undefined)
    }
    assert.equal(cartaLiberadaNaVitoria('missao-6', true), undefined)
    assert.deepEqual(cartasLiberadasNaVitoria('missao-14', true), ['carcara', 'cobra-coral'])
    assert.deepEqual(cartasLiberadasNaVitoria('missao-17', true), ['faveleira', 'pereiro'])
    assert.deepEqual(cartasLiberadasNaVitoria('missao-19', true), ['pau-ferro', 'jacucaca'])
    assert.deepEqual(cartasLiberadasNaVitoria('missao-19', false), [])
})

const Resultado = await carregarComponente('/src/componentes/ResultadoCinematicoMissao.tsx')
const props = {
    titulo: 'Serra em Alerta', local: 'Serra do Sapoti', imagemFundo: imagensMissao['missao-9'],
    personagem: 'Joana', imagemPersonagem: '/joana.png', venceu: true, motivo: 'Objetivos cumpridos.',
    pontuacao: 24, pesquisaRecebida: 30, acoes: [{ rotulo: 'Voltar', executar() {}, principal: true }],
}

test('resultado mostra carta com arte e detalhes acessíveis ao foco', () => {
    const carta = cartasCaatinga.find(item => item.id === 'arara-azul-de-lear')
    const html = renderToStaticMarkup(React.createElement(Resultado, { ...props, cartasDesbloqueadas: [carta] }))
    for (const trecho of ['Carta liberada', 'Arara-azul-de-lear', '/cartas/guache-otimizada/arara-azul-de-lear.webp', 'detalhes-carta', 'tabindex="0"', '+30 PP', 'Voltar']) {
        assert.ok(html.includes(trecho), trecho)
    }
})

test('miniatura da recompensa usa a área liberada pelos marcadores ocultos para mostrar a arte', () => {
    const css = readFileSync(new URL('../src/componentes/ResultadoCinematicoMissao.css', import.meta.url), 'utf8')
    assert.match(css, /\.resultado-cena-carta \.carta-visual\s*\{[^}]*grid-template-rows:\s*auto minmax\(0,\s*1fr\) auto/s)
})

test('duas cartas desbloqueadas aparecem como miniaturas empilhadas ao lado da pontuação', () => {
    const html = renderToStaticMarkup(React.createElement(Resultado, {
        ...props,
        cartasDesbloqueadas: cartasCaatinga.filter(item => ['faveleira', 'pereiro'].includes(item.id)),
    }))
    assert.ok(html.includes('Cartas liberadas'))
    assert.ok(html.includes('resultado-cena-cartas-multiplas'))
    assert.ok(html.includes('Faveleira') && html.includes('Pereiro'))
    assert.equal((html.match(/class="resultado-cena-carta"/g) ?? []).length, 2)
    const css = readFileSync(new URL('../src/componentes/ResultadoCinematicoMissao.css', import.meta.url), 'utf8')
    assert.match(css, /resultado-cena-lista-cartas\s*\{[^}]*flex-direction:\s*column/s)
})

test('o selo fica logo acima e fora do registro tanto na vitória quanto na derrota', () => {
    for (const [venceu, classe, mensagem] of [
        [true, 'status-vitoria', 'Missão concluída'],
        [false, 'status-falha', 'Missão não concluída'],
    ]) {
        const html = renderToStaticMarkup(React.createElement(Resultado, { ...props, venceu }))
        assert.ok(html.includes(`<p class="resultado-cena-status ${classe}">${mensagem}</p><aside class="resultado-cena-registro"`))
        assert.equal((html.match(/class="resultado-cena-status /g) ?? []).length, 1)
    }
})

test('o rodapé da derrota mostra o rótulo e o motivo em sequência', () => {
    const motivo = 'O limite de 20 turnos terminou antes dos critérios serem cumpridos.'
    const html = renderToStaticMarkup(React.createElement(Resultado, { ...props, venceu: false, pesquisaRecebida: 0, motivo }))
    const [, rodape] = html.split('<section class="resultado-cena-dialogo"')
    assert.ok(rodape)
    assert.doesNotMatch(rodape, /resultado-cena-status/)
    assert.ok(rodape.includes(`Resultado da missão</span><p>${motivo}</p>`))
    assert.ok(!html.includes('Carta liberada'))
    const css = readFileSync(new URL('../src/componentes/ResultadoCinematicoMissao.css', import.meta.url), 'utf8')
    assert.match(css, /\.cena-falha \.resultado-cena-fundo\s*\{[^}]*grayscale\(1\)/)
    assert.match(css, /\.cena-falha \.resultado-cena-dialogo \.resultado-cena-rotulo\s*\{[^}]*#9b4637/)
})

test('o resultado não exibe número de missão e oferece retorno ao Hub de origem', () => {
    const html = renderToStaticMarkup(React.createElement(Resultado, {
        ...props,
        acoes: [{ rotulo: 'Voltar à Serra do Sapoti', executar() {} }],
    }))
    assert.ok(html.includes('Serra do Sapoti'))
    assert.ok(html.includes('Voltar à Serra do Sapoti'))
    assert.ok(!html.includes('Missão 09'))
})

test('a última missão do Centro avisa e encaminha às missões liberadas na Serra', () => {
    const historia = readFileSync(new URL('../src/componentes/ModoHistoria.tsx', import.meta.url), 'utf8')
    assert.match(historia, /'missao-5': \[[^\]]*Novas missões foram liberadas na Serra do Sapoti/s)
    assert.match(historia, /'missao-5': 'serra'/)
})

test('o armazenamento renovável tem identidade dourada e símbolo de energia separado do incêndio', () => {
    const jogo = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
    const css = readFileSync(new URL('../src/componentes/TelaJogoSolo.css', import.meta.url), 'utf8')
    assert.match(jogo, /className="botao botao-armazenar-energia"[^>]*>[\s\S]*?viewBox="0 0 24 24"[\s\S]*?Armazenar energia/)
    assert.match(css, /\.botao-armazenar-energia\s*\{[^}]*#f2c968/)
    assert.match(css, /\.botao-conter-incendio\s*\{[^}]*#963e28/)
})

test('as ações do encerramento ficam empilhadas', () => {
    const css = readFileSync(new URL('../src/componentes/ResultadoCinematicoMissao.css', import.meta.url), 'utf8')
    assert.match(css, /\.resultado-cena-acoes\s*\{[^}]*flex-direction:\s*column/s)
})

test('Centro de Pesquisa informa todos os critérios simultâneos da missão 4 e aceita 40 pontos', () => {
    const historia = readFileSync(new URL('../src/componentes/ModoHistoria.tsx', import.meta.url), 'utf8')
    assert.match(historia, /Alimente a Onça-parda quatro vezes, mantenha um combo de vegetação e alcance pelo menos 40 pontos/)
    assert.match(historia, /mantenha a Onça-parda no ecossistema, alimente-a 4 vezes, mantenha um combo de vegetação ativo e alcance pelo menos 40 pontos\. Todos os critérios precisam estar cumpridos ao mesmo tempo/)
})

