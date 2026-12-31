import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/componentes/TelaBaralhosSolo.css', import.meta.url), 'utf8')
test('loja e baralhos compartilham as molduras dos painéis e das ações da mesa', () => {
    const estilos = readFileSync('src/index.css', 'utf8')
    const mesa = readFileSync('src/componentes/MesaCompacta.css', 'utf8')
    for (const classe of ['loja-solo-pagina', 'baralhos-solo-pagina-ampla', 'baralhos-solo-colecao']) {
        assert.ok(estilos.includes('.' + classe), classe)
    }
    for (const acao of ['loja-solo-compra', 'baralhos-solo-controles-modal', 'baralhos-solo-preset-numero', 'filtros-cartas-botao']) {
        assert.ok(mesa.includes('.' + acao), acao)
    }
})
const cssDesafios = readFileSync(new URL('../src/componentes/TelaDesafiosSolo.css', import.meta.url), 'utf8')
const componente = readFileSync(new URL('../src/componentes/TelaBaralhosSolo.tsx', import.meta.url), 'utf8')
const cabecalhoSolo = readFileSync(new URL('../src/componentes/CabecalhoPerfilSolo.tsx', import.meta.url), 'utf8')
const painelSolo = readFileSync(new URL('../src/componentes/TelaPainelPerfilSolo.tsx', import.meta.url), 'utf8')
const desafiosSolo = readFileSync(new URL('../src/componentes/TelaDesafiosSolo.tsx', import.meta.url), 'utf8')

test('o gerenciador fica preso ao viewport e limita rolagem às listas internas', () => {
    assert.match(css, /\.baralhos-solo-cena\s*\{[^}]*height:\s*100dvh/s)
    assert.match(css, /\.baralhos-solo-cena\s*\{[^}]*overflow:\s*hidden/s)
    assert.match(css, /\.baralhos-solo-lista\s*\{[^}]*overflow-y:\s*auto/s)
})

test('loja e preset exibem seis cartas por fileira em telas largas e mantêm as janelas', () => {
    const grade = css.match(/\.baralhos-solo-grade-cartas\s*\{([^}]*)\}/s)?.[1]
    assert.match(grade, /width:\s*100%;/, 'O baralho deve preencher a prateleira, independentemente da altura da janela')
    assert.doesNotMatch(grade, /cqh/, 'A altura disponível não deve encolher a largura das cartas')
    assert.match(css, /\.baralhos-solo-grade-cartas\s*\{[^}]*grid-template-columns:\s*repeat\(6,[^}]*gap:\s*12px/s)
    const cssLoja = readFileSync(new URL('../src/componentes/TelaLojaSolo.css', import.meta.url), 'utf8')
    assert.match(cssLoja, /\.loja-solo-grade-cartas\s*\{[^}]*grid-template-columns:\s*repeat\(6,[^}]*gap:\s*12px/s)
    const gradeLoja = cssLoja.match(/\.loja-solo-grade-cartas\s*\{([^}]*)\}/s)?.[1]
    assert.match(gradeLoja, /width:\s*100%;/, 'A loja deve preencher a prateleira também fora da tela cheia')
    assert.doesNotMatch(gradeLoja, /cqh/, 'A altura da janela não pode encolher a largura das cartas')
    assert.match(componente, /aria-label="Cartas no preset"/)
    assert.match(componente, /colecaoAberta && <JanelaSolo titulo="Adicionar cartas ao baralho"/)
    assert.match(componente, /cartaEmFoco && <JanelaSolo/)
    const janela = readFileSync(new URL('../src/componentes/JanelaSolo.tsx', import.meta.url), 'utf8')
    assert.match(janela, /onCancel=/)
    assert.match(janela, /className="janela-solo-fechar botao-fechar-padronizado"[^>]*onClick=\{aoFechar\}/)
})

test('presets são atalhos numéricos, o nome se edita pelo lápis e Voltar é um botão simples', () => {
    assert.match(componente, /baralhos-solo-preset-numero/)
    assert.match(componente, /className="baralhos-solo-editar-nome"/)
    assert.doesNotMatch(componente, /Presets do perfil/)
    assert.match(cabecalhoSolo, /aria-label=\{rotuloVoltar\}/)
    assert.doesNotMatch(cabecalhoSolo, /voltar\.svg/)
})

test('identificação do perfil cresce no canto e o aviso da coleção usa largura horizontal completa', () => {
    const regrasMobile = css.slice(css.indexOf('@media (max-width: 560px)'))
    assert.match(css, /\.baralhos-solo-identidade-perfil\s*\{[^}]*top:\s*30px;\s*left:\s*clamp\(18px,\s*2vw,\s*30px\)/s)
    assert.match(css, /\.baralhos-solo-identidade-perfil\s*\{[^}]*font-size:\s*1rem/s)
    assert.match(regrasMobile, /\.baralhos-solo-identidade-perfil\s*\{[^}]*grid-row:\s*1/s)
    assert.match(regrasMobile, /\.baralhos-solo-titulo-central\s*\{[^}]*grid-row:\s*2/s)
    assert.match(regrasMobile, /\.baralhos-solo-acoes-topo\s*\{[^}]*grid-row:\s*3/s)
    assert.match(css, /\.baralhos-solo-vazio\.colecao-vazia\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/s)
    assert.match(css, /\.baralhos-solo-vazio\.colecao-vazia\s*\{[^}]*width:\s*min\(100%,\s*680px\)/s)
})

test('o título Desafio fica centralizado ao lado da identificação do perfil', () => {
    assert.match(desafiosSolo, /<p className="desafios-solo-sobretitulo">[\s\S]*<h1 id="titulo-desafios-solo">Desafio<\/h1>/)
    assert.match(cssDesafios, /\.desafios-solo-titulo\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s*auto\s*minmax\(0,\s*1fr\)/s)
    assert.match(cssDesafios, /\.desafios-solo-titulo h1\s*\{[^}]*grid-column:\s*2;[^}]*justify-self:\s*center/s)
    const regrasMobile = cssDesafios.slice(cssDesafios.indexOf('@media (max-width: 620px)'))
    assert.match(regrasMobile, /\.desafios-solo-sobretitulo\s*\{[^}]*grid-row:\s*1/s)
    assert.match(regrasMobile, /\.desafios-solo-titulo h1\s*\{[^}]*grid-row:\s*2/s)
})

test('o fundo ilustrado é compartilhado pelas telas internas e não altera o seletor de perfis', () => {
    const fundo = readFileSync(new URL('../src/componentes/FundoTelasSolo.css', import.meta.url), 'utf8')
    assert.match(painelSolo, /painel-solo-cena fundo-telas-solo/)
    assert.match(desafiosSolo, /desafios-solo-cena fundo-telas-solo/)
    assert.match(componente, /baralhos-solo-cena fundo-telas-solo/)
    assert.match(fundo, /tela-perfil-caatinga-otimizada\.webp/)
    assert.doesNotMatch(readFileSync(new URL('../src/componentes/TelaPerfisSolo.tsx', import.meta.url), 'utf8'), /fundo-telas-solo/)
})

