import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const telaSolo = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')

test('a interface permite comprar do descarte quando a pilha principal esvazia e bloqueia a compra somente sem cartas nos dois montes', () => {
    assert.match(telaSolo, /const cartasDisponiveisCompra = estado\.baralhoRestante\.length \+ estado\.descarte\.length/)
    assert.match(telaSolo, /cartasDisponiveisCompra === 0/)
    assert.match(telaSolo, /disabled=\{[^\n]*cartasDisponiveisCompra === 0/)
    assert.doesNotMatch(telaSolo, /modoTrocaManual[^\n]*estado\.baralhoRestante\.length < 1/)
})
