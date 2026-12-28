import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { emblemasRarosConquistados, registrarEmblemaEventoSolo } from '../src/dados/emblemasRarosSolo.ts'

const desafios = readFileSync(new URL('../src/componentes/TelaDesafiosSolo.tsx', import.meta.url), 'utf8')
const estilos = readFileSync(new URL('../src/componentes/TelaDesafiosSolo.css', import.meta.url), 'utf8')

test('Emblemas Raros mostra somente os emblemas de conservação conquistados na loja', () => {
    const emblemas = emblemasRarosConquistados({ emblemasConservacao: ['pacama', 'jacucaca'] })
    assert.deepEqual(emblemas.map(emblema => emblema.idCarta), ['pacama', 'jacucaca'])
    assert.ok(emblemas.every(emblema => emblema.origem === 'Loja Solo'))
    assert.equal(emblemas[0].nome, 'Pacamã')
    assert.equal(emblemas[0].raridade, 'VU')
})

test('emblemas especiais de evento podem entrar na mesma coleção sem duplicar o desbloqueio', () => {
    const emblema = { id: 'evento-caatinga-2026', familia: 'evento-caatinga', nome: 'Guardiões da Caatinga', descricao: 'Concluiu o evento da Caatinga.' }
    const perfil = registrarEmblemaEventoSolo({ emblemasConservacao: [], emblemasEventos: [] }, emblema)
    assert.deepEqual(emblemasRarosConquistados(perfil).map(item => [item.nome, item.origem]), [['Guardiões da Caatinga', 'Evento']])
    assert.equal(registrarEmblemaEventoSolo(perfil, emblema), perfil)
})

test('Desafio abre em Desbloqueados e separa as outras famílias em abas clicáveis', () => {
    assert.match(desafios, /useState<AbaDesafios>\('desbloqueados'\)/)
    assert.match(desafios, /role="tablist" aria-label="Categorias de emblemas"/)
    assert.match(desafios, /role="tab"/)
    assert.match(desafios, /aria-selected=\{aba === item\.id\}/)
    assert.match(desafios, /\{ id: 'fauna', nome: 'Fauna' \}/)
    assert.match(desafios, /\{ id: 'raros', nome: 'Emblemas Raros' \}/)
    assert.match(desafios, /emblemasCarreira\.filter\(emblema => emblema\.desbloqueado\)/)
    assert.match(desafios, /emblemasRaros\.map\(emblema => \(\{ tipo: 'raro' as const, emblema \}\)\)/)
    assert.match(desafios, /role="tabpanel"/)
    assert.match(estilos, /\.desafios-solo-abas/)
    assert.match(estilos, /\.desafios-solo-colecao-aba/)
})

test('clicar em qualquer emblema abre informações contextualizadas', () => {
    assert.match(desafios, /onClick=\{evento => selecionarEmblema\(emblema, evento\.currentTarget\.getBoundingClientRect\(\)\)\}/)
    assert.match(desafios, /titulo-detalhes-emblema/)
    assert.match(desafios, /emblemaRaroAtual\.descricao/)
    assert.match(desafios, /familiaAtual\.descricao/)
    assert.match(desafios, /aria-label=\{rotuloEmblema\(emblema\)\}/)
})

test('o realce de hover das abas não se desloca para fora da faixa rolável', () => {
    assert.match(estilos, /\.desafios-solo-abas \{[^}]*padding:4px 3px 8px/s)
    assert.match(estilos, /\.desafios-solo-abas button:hover \{ background:#f3dfb9; box-shadow:/)
    assert.doesNotMatch(estilos, /\.desafios-solo-abas button:hover \{[^}]*transform:/s)
})
