import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const componente = readFileSync(new URL('../src/componentes/AlertaCampanhaSalva.tsx', import.meta.url), 'utf8')
const estilos = readFileSync(new URL('../src/componentes/ModoHistoria.css', import.meta.url), 'utf8')
const loja = readFileSync(new URL('../src/componentes/TelaLojaHistoria.tsx', import.meta.url), 'utf8')
const baralho = readFileSync(new URL('../src/componentes/TelaBaralhoHistoria.tsx', import.meta.url), 'utf8')

test('salvamento de campanha usa alerta central, com fechamento manual e automático após cinco segundos', () => {
    assert.match(componente, /setTimeout\(aoFechar, 5000\)/)
    assert.match(componente, /role="alertdialog" aria-modal="true"/)
    assert.match(componente, /'Campanha salva':[\s\S]*?Fechar confirmação de salvamento/)
    assert.match(componente, /'Campanha excluída\.':[\s\S]*?Fechar confirmação de exclusão/)
    assert.match(componente, /src=\{conteudo\.icone\}/)
    assert.match(estilos, /\.alerta-campanha-overlay\s*\{[^}]*position:\s*fixed;[^}]*place-items:\s*center;/)
})

test('loja e baralho não exibem o aviso de salvamento dentro do fluxo da página', () => {
    assert.match(loja, /mensagem && mensagem !== 'Campanha salva'/)
    assert.match(baralho, /mensagem && mensagem !== 'Campanha salva'/)
    assert.match(loja, /<AlertaCampanhaSalva mensagem=\{mensagem\}/)
    assert.match(baralho, /<AlertaCampanhaSalva mensagem=\{mensagem\}/)
})
