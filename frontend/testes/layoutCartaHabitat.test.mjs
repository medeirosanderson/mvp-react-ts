import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'

const raiz = new URL('../src/componentes/', import.meta.url)
const ler = (nome) => readFileSync(new URL(nome, raiz), 'utf8')
const identidade = ler('IdentidadeCartas.css')
const raridade = ler('RaridadeConservacao.css')
const indicadores = ler('IndicadoresCarta.tsx')

test('todas as superfícies de cartas usam o mesmo componente de habitat, energia e pontos', () => {
    for (const nome of ['TelaJogoSolo.tsx', 'TelaPreparacao.tsx', 'TelaLojaSolo.tsx', 'TelaBaralhosSolo.tsx', 'TelaLojaHistoria.tsx', 'TelaBaralhoHistoria.tsx', 'TelaPerfisSolo.tsx']) {
        const conteudo = ler(nome)
        assert.match(conteudo, /IndicadoresCarta/, `${nome} deve usar os indicadores compartilhados`)
    }
    assert.match(indicadores, /<EmblemaHabitatCarta habitat=\{habitat\}\s*\/>/)
    assert.match(indicadores, /indicador-custo-carta/)
    assert.match(indicadores, /indicador-pontos-carta/)
    assert.match(indicadores, /<b>\{pontos\}<\/b>/)
})

test('cada habitat tem sua própria ilustração PNG de guache sem medalhão ou texto', () => {
    const componente = ler('IndicadoresCarta.tsx')
    for (const habitat of ['agua', 'arbustos', 'arvores', 'campo-aberto', 'rocha']) {
        const arquivo = new URL(`../public/icones/habitat-ilustracao-${habitat}.png`, import.meta.url)
        assert.equal(existsSync(arquivo), true, `a ilustração de ${habitat} precisa estar publicada`)
        assert.ok(statSync(arquivo).size > 50_000, `a arte de ${habitat} não pode ser um placeholder vazio`)
        assert.match(componente, new RegExp(`habitat-ilustracao-${habitat}\\.png`))
    }
    assert.match(componente, /alt=\{`Habitat: \$\{habitat\}`\}/)
})

test('o emblema de Campo aberto usa composição quadrada e ocupada para ser reconhecido em tamanho pequeno', () => {
    const arquivo = new URL('../public/icones/habitat-ilustracao-campo-aberto.png', import.meta.url)
    const png = readFileSync(arquivo)
    const largura = png.readUInt32BE(16)
    const altura = png.readUInt32BE(20)
    assert.equal(largura, altura, 'o símbolo deve preencher a caixa quadrada sem encolher como uma faixa panorâmica')
    assert.ok(largura >= 512, 'a arte quadrada precisa manter resolução para as cartas ampliadas')
})

test('a ilustração de habitat mantém proporção e tamanho padronizado', () => {
    const regra = identidade.match(/\.ilustracao-habitat-carta\s*\{([^}]*)\}/)?.[1]
    assert.ok(regra, 'a regra comum da ilustração precisa existir')
    assert.match(regra, /height:\s*clamp\(34px,\s*14cqw,\s*48px\)/)
    assert.match(regra, /width:\s*clamp\(34px,\s*14cqw,\s*48px\)/)
    assert.match(regra, /object-fit:\s*contain/)
    assert.doesNotMatch(regra, /border-radius|overflow\s*:|box-shadow|border\s*:/)
})

test('energia mantém contraste sem fundo, habitat alinha com os indicadores e pontos ganham destaque sem divisória', () => {
    assert.match(identidade, /\.indicadores-carta-horizontal \.indicador-custo-carta\s*\{[^}]*border:0[^}]*border-radius:0[^}]*color:#fffaf0[^}]*background:transparent[^}]*box-shadow:none/)
    assert.match(indicadores, /className="icone-energia-carta" src="\/icones\/energia-raio-xilogravura\.png"/)
    const raio = new URL('../public/icones/energia-raio-xilogravura.png', import.meta.url)
    assert.equal(existsSync(raio), true, 'o raio em xilogravura precisa existir como PNG real')
    assert.ok(statSync(raio).size > 50_000, 'a arte do raio precisa conter a ilustração final')
    assert.match(identidade, /\.icone-energia-carta\s*\{[^}]*filter:drop-shadow\(0 1px 1px #51351f80\)/)
    assert.match(identidade, /\.icone-energia-carta\s*\{[^}]*drop-shadow\(0 1px 1px #51351f80\)/)
    assert.match(identidade, /\.indicador-custo-carta b\s*\{[^}]*-webkit-text-stroke:1\.8px #51351f;[^}]*text-shadow:none/)
    assert.match(identidade, /\.icone-energia-carta\s*\{[^}]*width:clamp\(17px,7\.2cqw,28px\); height:clamp\(17px,7\.2cqw,28px\)/)
    assert.match(identidade, /\.indicador-custo-carta b\s*\{ color:#ffe9b5; font-size:clamp\(18px,7\.5cqw,29px\)[^}]*-webkit-text-stroke/)
    assert.match(identidade, /\.ilustracao-habitat-carta\.habitat-arvores,[\s\S]*?\.ilustracao-habitat-carta\.habitat-campo-aberto\s*\{ transform:\s*translateY\(-2px\); \}/)
    assert.match(identidade, /\.indicador-pontos-carta\s*\{ width:auto; min-width:clamp\(32px,11\.5cqw,46px\);[^}]*color:#234a36;[^}]*font-family:'Bookman Old Style', 'Palatino Linotype', Georgia, serif; font-size:clamp\(32px,11\.5cqw,46px\)/)
    assert.match(identidade, /\.indicador-pontos-carta\s*\{[^}]*-webkit-text-stroke:\.55px #f5e6c7;[^}]*text-shadow:0 1px 1px #f5e6c7a6/)
    assert.doesNotMatch(identidade, /\.indicador-pontos-carta\s*\{[^}]*border-left/)
    assert.match(identidade, /\.indicador-pontos-carta b\s*\{ font-size:inherit; font-weight:inherit; \}/)
    assert.doesNotMatch(indicadores, /aria-hidden="true">✦/)
})

test('o layout comum alinha habitat e energia à esquerda, pontuação maior à direita e nome abaixo', () => {
    assert.match(identidade, /\.nome-destaque-carta\s*\{[\s\S]*?Bookman Old Style/)
    assert.match(identidade, /\.indicador-redondo-carta\s*\{[\s\S]*?border-radius:\s*50%/)
    assert.match(identidade, /\.indicadores-carta-horizontal\s*\{[\s\S]*?display:\s*flex/)
    assert.match(identidade, /\.indicador-pontos-carta\s*\{[^}]*margin-left:\s*auto/)
    assert.match(identidade, /\.carta-rodape-nome \.nome-destaque-carta\s*\{[^}]*font-size:\s*clamp\(14px/)
    assert.match(identidade, /\.indicador-preco-carta b\s*\{[^}]*font:800 clamp\(27px,10cqw,38px\)\/1 'Bookman Old Style'/)
    assert.match(identidade, /\.carta-visual\.habitat-agua[\s\S]*?--fundo-habitat-carta:#a9d0da/)
    assert.match(identidade, /\.carta-visual\.habitat-arbustos[\s\S]*?--fundo-habitat-carta:#c4d793/)
    assert.match(identidade, /\.carta-visual\.habitat-arvores[\s\S]*?--fundo-habitat-carta:#afcea8/)
    assert.match(identidade, /\.carta-visual\.habitat-campo-aberto[\s\S]*?--fundo-habitat-carta:#dfbb7c/)
    assert.match(identidade, /\.carta-visual\.habitat-rocha[\s\S]*?--fundo-habitat-carta:#bac9ce/)
})

test('a seleção inicial usa a mesma frente da carta da partida sem regras antigas de imagem', () => {
    const perfis = ler('TelaPerfisSolo.tsx')
    const estiloPerfis = ler('TelaPerfisSolo.css')
    assert.match(perfis, /carta-opcao-inicial-selecionar carta-preparacao/)
    assert.match(perfis, /<span className="imagem-carta-preparacao"><img/)
    assert.match(perfis, /<IndicadoresCarta habitat=\{carta\.habitatPrincipal\}/)
    assert.doesNotMatch(estiloPerfis, /\.carta-opcao-inicial-selecionar img/)
    assert.doesNotMatch(estiloPerfis, /\.carta-revisao-inicial img/)
    assert.doesNotMatch(estiloPerfis, /\.carta-opcao-inicial-selecionar \.indicadores-carta-horizontal/)
    assert.doesNotMatch(estiloPerfis, /\.carta-revisao-inicial \.indicadores-carta-horizontal/)
})

test('o nome e os indicadores ficam próximos e alinhados no rodapé compartilhado', () => {
    assert.match(identidade, /\.carta-rodape-nome \{[^}]*bottom:\s*clamp\(6px,\s*1\.8cqw,\s*10px\)/)
    assert.match(identidade, /\.indicadores-carta-horizontal \{[^}]*bottom:\s*clamp\(28px,\s*12cqw,\s*40px\)/)
    assert.doesNotMatch(ler('TelaPerfisSolo.css'), /\.carta-opcao-inicial-selecionar \.carta-rodape-nome \{[^}]*bottom:/)
})

test('as cartas da mão em jogo também aproximam os indicadores do nome', () => {
    const jogo = ler('TelaJogoSolo.css')
    assert.match(jogo, /\.carta-visual \.carta-rodape-nome \{[^}]*bottom:clamp\(6px,1\.8cqw,10px\)/)
    assert.match(jogo, /\.carta-visual \.indicadores-carta-horizontal \{[^}]*bottom:clamp\(28px,12cqw,40px\)/)
    assert.match(jogo, /\.carta-na-mao \.carta-visual \.indicadores-carta-horizontal \{ bottom:clamp\(28px,12cqw,40px\)/)
})

test('Meu baralho usa na carta interna as cores de habitat e mantém cores especiais', () => {
    const baralho = ler('TelaBaralhosSolo.css')
    assert.match(baralho, /\.baralhos-solo-carta-resumo\s*\{[\s\S]*?background-color:\s*var\(--fundo-habitat-carta,#f4f0dc\)/)
    assert.match(baralho, /\.baralhos-solo-carta-grade\.vegetacao \.baralhos-solo-carta-resumo\s*\{[^}]*background-color:var\(--fundo-habitat-carta,#f3f4e5\)/)
    assert.match(baralho, /\.baralhos-solo-carta-grade\.vegetacao \.baralhos-solo-carta-resumo::after\s*\{[^}]*var\(--fundo-habitat-carta,#f3f4e5\)/)
    assert.match(baralho, /\.baralhos-solo-carta-grade\.rara \.baralhos-solo-carta-resumo\s*\{[^}]*--fundo-habitat-carta:#c7a5da/)
    assert.match(baralho, /\.baralhos-solo-carta-grade\.predadora \.baralhos-solo-carta-resumo\s*\{[^}]*--fundo-habitat-carta:#dfa39c/)
})

test('predadores e conservação mantêm prioridade sobre a cor do habitat em todos os lugares', () => {
    for (const nome of ['TelaJogoSolo.tsx', 'TelaPreparacao.tsx', 'TelaLojaSolo.tsx', 'TelaBaralhosSolo.tsx', 'TelaLojaHistoria.tsx', 'TelaBaralhoHistoria.tsx', 'TelaPerfisSolo.tsx']) {
        assert.match(ler(nome), /carta-predadora|predadora/, `${nome} precisa identificar predadores`)
        assert.match(ler(nome), /carta-rara-conservacao|raridadeConservacaoCarta/, `${nome} precisa identificar raridade de conservação`)
    }
    assert.match(identidade, /\.carta-predadora\s*\{[\s\S]*?background:[^;]*!important/)
    assert.match(raridade, /\.carta-rara-conservacao\s*\{[\s\S]*?background:[^;]*!important/)
})

test('o resumo de energia das cartas no campo fica menor que nas outras vistas', () => {
    const tela = ler('TelaJogoSolo.css')
    assert.match(tela, /\.carta-no-campo \.carta-visual \.indicador-custo-carta b\s*\{ font-size:clamp\(14px,4\.8cqw,18px\); \}/)
})

test('a colocação confirmada anima o campo e destaca as cartas que ganharam bônus', () => {
    const jogo = ler('TelaJogoSolo.tsx')
    const css = ler('TelaJogoSolo.css')
    const baixar = jogo.slice(jogo.indexOf('async function baixarCarta('), jogo.indexOf('async function moverCarta('))
    assert.match(baixar, /await baixarCartaApi[\s\S]*?carta\.idsDasCopias\.includes\(idCartaArrastada\)[\s\S]*?setEfeitoColocacao/)
    assert.match(baixar, /ganhouPontosDeHabitat/)
    assert.match(baixar, /faixa\.chave !== 'clima'/)
    assert.equal((jogo.match(/efeitoColocacao=\{efeitoColocacao\}/g) ?? []).length, 2)
    assert.match(jogo, /prefers-reduced-motion: reduce/)
    for (const habitat of ['agua', 'arvores', 'arbustos', 'campo-aberto', 'rocha']) {
        assert.ok(css.includes(`.habitat-${habitat}`))
    }
    assert.match(css, /\.pulso-combo-colocacao\s*\{[^}]*animation: pulso-de-combo/)
    assert.match(css, /prefers-reduced-motion: reduce\)\s*\{[^@]*\.reacao-colocacao[^{}]*\{ display: none;/)
})

test('o efeito da colocação espera apenas as janelas grandes de bônus', () => {
    const jogo = ler('TelaJogoSolo.tsx')
    const espera = jogo.match(/const aguardandoAvisosDaColocacao = ([^\r\n]+)/)?.[1]
    assert.match(espera, /registroCarta \|\| avisoColocacaoBonus \|\| escolhaDeHabitatAberta/)
    assert.doesNotMatch(espera, /faixasAguardando|faixasPorCarta|avisoNovoClima/)
    assert.match(jogo, /if \(!efeitoColocacao \|\| aguardandoAvisosDaColocacao\) return/)
    assert.match(jogo, /encaixando && !aguardandoAvisos && <ReacaoHabitat/)
    assert.match(jogo, /emCombo && !aguardandoAvisos && <span/)
})
