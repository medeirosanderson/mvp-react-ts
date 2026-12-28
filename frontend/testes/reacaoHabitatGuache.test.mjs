import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import { carregarComponente } from './auxiliares/carregarComponente.mjs'
import { dimensoesWebpSemPerda } from './auxiliares/validarArteWebp.mjs'

const Reacao = await carregarComponente('/src/componentes/ReacaoHabitat.tsx')
test('os cinco habitats exibem suas artes e arquivos sem perda em vez de formas geométricas', () => {
    for (const [habitat, arte] of [['Árvores','folhas'],['Arbustos','arbustos'],['Água','agua'],['Rocha','pedrinhas'],['Campo aberto','capim']]) {
        const html = renderToStaticMarkup(React.createElement(Reacao, { habitat }))
        assert.ok(html.includes(`${arte}-sequencia.webp`), habitat)
        assert.equal((html.match(/class="reacao-guache-trajetoria"/g) ?? []).length, habitat === 'Árvores' ? 5 : 1)
        assert.ok(html.includes('aria-hidden="true"'))
        assert.doesNotMatch(html, /<i[ >]/)
        dimensoesWebpSemPerda(`solo/efeitos-habitat/guache-v1/${arte}-sequencia.webp`)
    }
    assert.equal(renderToStaticMarkup(React.createElement(Reacao, { habitat: 'Desconhecido' })), '')
})

test('sequência mantém seis quadros inteiros, duração visível e opção de reduzir movimento', () => {
    const css = readFileSync(new URL('../src/componentes/ReacaoHabitat.css', import.meta.url), 'utf8')
    assert.match(css, /background-size:300% 200%/)
    const quadros = css.slice(css.indexOf('@keyframes guache-seis-poses'),css.indexOf('@keyframes guache-aparecer'))
    for (const posicao of ['0% 0%', '50% 0%', '100% 0%', '0% 100%', '50% 100%', '100% 100%']) assert.ok(quadros.includes(`background-position:${posicao}`))
    assert.match(css, /1s steps\(1,end\)[^;]*3 both/)
    assert.match(css, /animation:guache-aparecer 3s/)
    assert.match(css, /prefers-reduced-motion:reduce[^@]*display:none/)
})
