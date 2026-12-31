import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('saída e abandono usam moldura dos painéis e ações com cantos prolongados', () => {
    const ler = arquivo => readFileSync('src/' + arquivo, 'utf8')
    const painel = ler('componentes/TelaPainelPerfilSolo.tsx')
    for (const id of ['titulo-saida-conta', 'titulo-abandono-solo']) {
        assert.ok(painel.includes('className="painel-solo-modal-abandono" role="dialog" aria-modal="true" aria-labelledby="' + id + '"'))
    }
    assert.match(ler('index.css'), /\.painel-solo-modal-abandono[^{}]*\{[^}]*moldura-painel\.svg/)
    assert.match(ler('componentes/MesaCompacta.css'), /\.painel-solo-modal-acoes button::before[^{}]*\{[^}]*var\(--ponta\)/)
    assert.match(ler('componentes/TelaPainelPerfilSolo.css'), /\.painel-solo-modal-acoes button\s*\{[^}]*border-radius:\s*0;/)
})
