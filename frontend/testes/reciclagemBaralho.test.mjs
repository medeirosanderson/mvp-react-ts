import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const telaSolo = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')

test('a interface permite comprar do descarte quando a pilha principal esvazia e informa os dois montes', () => {
    assert.match(telaSolo, /const cartasDisponiveisCompra = estado\.baralhoRestante\.length \+ estado\.descarte\.length/)
    assert.match(telaSolo, /cartasDisponiveisCompra === 0/)
    assert.match(telaSolo, /Pilha de compra: \{estado\.baralhoRestante\.length\} cartas · Descarte: \{estado\.descarte\.length\}/)
    assert.doesNotMatch(telaSolo, /modoTrocaManual[^\n]*estado\.baralhoRestante\.length < 1/)
})
