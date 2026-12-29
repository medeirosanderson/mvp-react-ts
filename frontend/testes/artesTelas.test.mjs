import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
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

test('as ilustrações da escolha de modo são WebP transparentes', () => {
    for (const arquivo of ['cartas-solo-ranqueado', 'cartas-duelo-sabia']) {
        const arte = dimensoesWebpSemPerda(`solo/escolha-modo/${arquivo}.webp`, { preservarDimensoes: false })
        assert.equal(arte.possuiAlfa, true, `${arquivo} deve preservar transparência`)
        assert.ok(arte.largura >= arte.altura, `${arquivo} deve manter proporção horizontal`)
    }
})

test('o ornamento da marca da escolha de modo é uma imagem PNG com transparência', async () => {
    const arte = await readFile(new URL('../public/solo/escolha-modo/ornamento-flor-cobre.png', import.meta.url))
    assert.equal(arte.toString('ascii', 1, 4), 'PNG')
    assert.equal(arte[25], 6, 'a flor deve preservar o canal alfa')
})

test('os fundos de login e das páginas internas usam as novas artes PNG de entardecer', async () => {
    const login = await readFile(new URL('../public/branding/tela-entrada-biosdeck-fundo.png', import.meta.url))
    const interno = await readFile(new URL('../public/branding/tela-perfil-caatinga.png', import.meta.url))
    for (const [nome, png] of [['login', login], ['interno', interno]]) {
        assert.equal(png.toString('ascii', 1, 4), 'PNG', `${nome} deve ser PNG`)
        assert.ok(png.readUInt32BE(16) > png.readUInt32BE(20), `${nome} deve ser horizontal`)
    }
    const acesso = await readFile(new URL('../src/componentes/TelaAcessoConta.css', import.meta.url), 'utf8')
    const perfis = await readFile(new URL('../src/componentes/TelaPerfisSolo.css', import.meta.url), 'utf8')
    const historia = await readFile(new URL('../src/componentes/ModoHistoria.css', import.meta.url), 'utf8')
    const solo = await readFile(new URL('../src/componentes/TelaJogoSolo.css', import.meta.url), 'utf8')
    assert.match(acesso, /tela-entrada-biosdeck-fundo\.png/)
    assert.match(perfis, /tela-perfil-caatinga\.png/)
    assert.match(historia, /tela-perfil-caatinga\.png/)
    assert.match(solo, /tela-perfil-caatinga\.png/)
})


