import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const componente = readFileSync(new URL('../src/componentes/ModoHistoria.tsx', import.meta.url), 'utf8')

test('limites exibidos no modo história correspondem às missões ajustadas', () => {
    const inicio = componente.indexOf('function limiteTurnosDaMissao')
    const fim = componente.indexOf('\n}', inicio)
    const configuracao = componente.slice(inicio, fim)

    for (const [id, turnos] of [
        ['missao-1', 20],
        ['missao-2', 30],
        ['missao-3', 30],
        ['missao-4', 40],
        ['missao-5', 30],
        ['missao-10', 30],
    ]) {
        assert.match(configuracao, new RegExp(`'${id}': ${turnos}\\b`))
    }
})
