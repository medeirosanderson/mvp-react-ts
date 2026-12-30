import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { visuaisClimaticos } from '../src/dados/visuaisClimaticos.ts'

test('todos os eventos do jogo têm uma arte climática disponível', () => {
    const eventos = ['SECA_FORTE', 'TEMPO_SECO', 'TEMPORAL', 'CHEIA', 'CALOR_ESCALDANTE', 'PRIMEIRAS_CHUVAS', 'CHUVA_FORA_DE_EPOCA', 'VENTO_FORTE', 'CALOR']
    assert.deepEqual(Object.keys(visuaisClimaticos).sort(), eventos.sort())
    for (const evento of eventos) {
        const visual = visuaisClimaticos[evento]
        assert.ok(statSync(new URL(`../public${visual.imagem}`, import.meta.url)).size > 0, evento)
        assert.ok(visual.posicao, evento)
    }
})

test('o fundo da partida e o cartaz de detalhes usam a imagem real do clima atual', () => {
    const componente = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
    const indicadores = readFileSync(new URL('../src/componentes/IndicadoresMesa.tsx', import.meta.url), 'utf8')

    assert.match(componente, /className=\{`paisagem-fundo clima-fundo-transicao evento-climatico-/)
    assert.match(componente, /src=\{visuaisClimaticos\[estado\.eventoClimaticoAtual\]\?\.imagem/)
    assert.match(componente, /evento=\{estado\.eventoClimaticoAtual\}/)
    assert.match(indicadores, /const paisagem = visuaisClimaticos\[evento\]/)
    assert.match(indicadores, /className="paisagem-clima" src=\{paisagem\?\.imagem/)
    assert.match(indicadores, /style=\{\{ objectPosition: paisagem\?\.posicao \}\}/)
    assert.doesNotMatch(indicadores, /Espaços afetados agora|camposAfetadosDetalhados/)
})
