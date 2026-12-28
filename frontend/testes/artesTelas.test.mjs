import test from 'node:test'
import assert from 'node:assert/strict'
import { dimensoesWebpSemPerda } from './auxiliares/validarArteWebp.mjs'

test('os fundos preservam as dimensões e a marca e os retratos preservam a transparência', () => {
    for (const caminho of [
        'caatinga-entardecer.webp', 'historia/centro-pesquisa.webp', 'historia/serra-do-sapoti.webp',
        'branding/menu-inicial-caatinga-cartas.webp', 'branding/menu-inicial-caatinga-cartas-tatu-ajustado.webp',
        'branding/verso-carta-biosdeck.webp',
    ]) {
        dimensoesWebpSemPerda(caminho)
    }
    for (const caminho of [
        'branding/biosdeck-logo.webp', 'historia/personagens/renato.webp', 'historia/personagens/potira.webp',
        'historia/personagens/joana.webp', 'historia/personagens/helena.webp', 'historia/personagens/antonio.webp',
    ]) {
        assert.equal(dimensoesWebpSemPerda(caminho).possuiAlfa, true, caminho)
    }
})

test('os fundos Solo com logo integrada são artes horizontais completas e sem transparência', () => {
    for (const arquivo of ['fundo-selecao-perfis-alinhados', 'fundo-interno-papel-sombra']) {
        const fundo = dimensoesWebpSemPerda(`perfis-solo/${arquivo}.webp`)
        assert.ok(fundo.largura > fundo.altura, 'o fundo deve ser horizontal')
        assert.equal(fundo.possuiAlfa, false, 'a marca já pertence à imagem completa do fundo')
    }
})


