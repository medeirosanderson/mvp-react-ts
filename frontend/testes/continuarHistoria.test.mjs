import test from 'node:test'
import assert from 'node:assert/strict'
import { carregarComponente } from './auxiliares/carregarComponente.mjs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const TelaContinuarHistoria = await carregarComponente('/src/componentes/TelaContinuarHistoria.tsx')

const livre = { numeroEspaco: 2, ocupado: false, nome: null, ultimaMissaoConcluida: null, salvoEm: null, pontosPesquisa: 0 }
const ocupado = {
    numeroEspaco: 4,
    ocupado: true,
    nome: 'Expedição de Teste',
    ultimaMissaoConcluida: 'missao-9',
    salvoEm: '2026-12-18T00:59:00',
    pontosPesquisa: 270,
}
const ignorarAcao = () => {}

function renderizar(propriedades) {
    return renderToStaticMarkup(createElement(TelaContinuarHistoria, {
        slots: [livre, ocupado],
        carregando: false,
        erro: '',
        nomeMissao: id => id === 'missao-9' ? 'Serra em Alerta' : 'Nenhuma missão concluída',
        formatarData: () => '18/12/2026, 00:59',
        aoVoltar: ignorarAcao,
        aoContinuar: ignorarAcao,
        aoSubstituir: ignorarAcao,
        aoExcluir: ignorarAcao,
        aoCriar: ignorarAcao,
        ...propriedades,
    }))
}

test('as capas usam a arte da última missão e os espaços livres preservam a numeração', () => {
    const html = renderizar()
    assert.match(html, /aria-label="Campanhas salvas">.*serra-em-alerta\.webp.*Espaço 4.*270 PP.*Expedição de Teste/)
    assert.match(html, /Serra em Alerta.*Salvo em 18\/12\/2026, 00:59.*>Continuar<.*>Substituir<.*>Excluir</)
    assert.match(html, /aria-label="Espaços livres">.*Espaço 2.*Nova campanha/)
})

test('campanha antiga ou sem missão concluída recebe a capa do Centro de Pesquisa', () => {
    for (const ultimaMissaoConcluida of [null, 'missao-antiga']) {
        const html = renderizar({ slots: [{ ...ocupado, ultimaMissaoConcluida, salvoEm: null }] })
        assert.match(html, /arte-capa-campanha" src="\/historia\/centro-pesquisa\.webp"/)
        assert.match(html, /Nenhuma missão concluída.*Ainda não salvo/)
        assert.doesNotMatch(html, /Nova campanha/)
    }
})

test('o carregamento não oferece ações de campanhas enquanto a lista é atualizada', () => {
    const html = renderizar({ carregando: true })
    assert.match(html, /role="status">Carregando campanhas/)
    assert.doesNotMatch(html, /Campanhas salvas|Espaços livres/)
})
