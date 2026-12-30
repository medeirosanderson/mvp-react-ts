import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/componentes/TelaJogoSolo.css', import.meta.url), 'utf8')
const regras = seletor => css.split('\n' + seletor + ' {')[1].split('}')[0]

test('Uma nova descoberta mantém as opções em uma fileira dentro do espaço disponível', () => {
    const dialogo = regras('.dialogo-escolha-habitat')
    assert.doesNotMatch(dialogo, /overflow:\s*(auto|scroll)/)
    assert.match(dialogo, /max-height:.*dvh/)
    assert.match(regras('.opcoes-escolha-habitat'), /container-type: size/)
    assert.match(regras('.opcao-escolha-habitat'), /66\.66cqh/)
    assert.doesNotMatch(css, /\.opcoes-escolha-habitat\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\)/)
})
