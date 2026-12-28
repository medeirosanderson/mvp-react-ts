import test from 'node:test'
import assert from 'node:assert/strict'
import { capturarVooDaMao, executarVooDaMao } from '../src/dados/vooCartaMao.ts'

test('colocação por clique encontra a cópia exata da mão e o campo do tipo e posição escolhidos', () => {
    const carta = { getBoundingClientRect: () => ({ left: 20, top: 600, width: 180, height: 270 }) }
    const origem = { dataset: { idCopiaMao: 'copia-2' }, querySelector: () => carta }
    const campoAnimal = { dataset: { tipoCampo: 'Animal', posicaoCampo: '1' }, getBoundingClientRect: () => ({ left: 400, top: 90, width: 200, height: 300 }) }
    const campoPlanta = { dataset: { tipoCampo: 'Vegetação', posicaoCampo: '1' } }
    const raiz = { querySelectorAll: seletor => seletor === '[data-id-copia-mao]' ? [origem] : [campoPlanta, campoAnimal] }
    const voo = capturarVooDaMao(raiz, 'copia-2', 'Animal', 1)
    assert.equal(voo.origem, carta)
    assert.equal(voo.destino, campoAnimal)
    assert.equal(voo.retanguloOrigem.top, 600)
    assert.equal(capturarVooDaMao(raiz, 'copia-ausente', 'Animal', 1), null)
})

test('o voo só termina na chegada e remove a cópia visual, restaurando a origem', async () => {
    const antesWindow = globalThis.window
    const antesDocument = globalThis.document
    let concluir
    let removido = false
    let terminou = false
    let quadros
    const clone = {
        classList: { remove() {} }, style: {}, setAttribute() {}, querySelectorAll: () => [],
        remove: () => { removido = true },
        animate: frames => { quadros = frames; return { finished: new Promise(resolve => { concluir = resolve }) } },
    }
    const origem = { cloneNode: () => clone, style: { visibility: '' } }
    globalThis.window = { matchMedia: () => ({ matches: false }) }
    globalThis.document = { body: { appendChild() {} } }
    try {
        const tarefa = executarVooDaMao({ origem, retanguloOrigem: { left: 10, top: 600, width: 100, height: 150 },
            retanguloDestino: { left: 310, top: 100, width: 200, height: 300 } }).then(() => { terminou = true })
        assert.equal(origem.style.visibility, 'hidden')
        assert.equal(terminou, false)
        assert.ok(quadros.at(-1).transform.includes('translate(300px,-500px)'))
        concluir()
        await tarefa
        assert.equal(terminou, true)
        assert.equal(origem.style.visibility, '')
        assert.equal(removido, true)
    } finally { globalThis.window = antesWindow; globalThis.document = antesDocument }
})

test('movimento reduzido ignora o voo sem impedir a jogada', async () => {
    const antes = globalThis.window
    globalThis.window = { matchMedia: () => ({ matches: true }) }
    try { await executarVooDaMao({}) } finally { globalThis.window = antes }
})
