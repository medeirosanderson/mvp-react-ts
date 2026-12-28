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
    const inicioDialogo = componente.indexOf('<dialog ref={janelaClima}')
    const fimDialogo = componente.indexOf('</dialog>', inicioDialogo)
    const dialogo = componente.slice(inicioDialogo, fimDialogo)

    assert.match(componente, /className=\{`paisagem-fundo clima-fundo-transicao evento-climatico-/)
    assert.match(componente, /src=\{visuaisClimaticos\[estado\.eventoClimaticoAtual\]\?\.imagem/)
    assert.match(dialogo, /<img[\s\S]*?src=\{visuaisClimaticos\[estado\.eventoClimaticoAtual\]\?\.imagem/)
    assert.match(dialogo, /className="cartaz-climatico-arte"/)
    assert.doesNotMatch(dialogo, /Espaços afetados agora|camposAfetadosDetalhados/)
})
