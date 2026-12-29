import test from 'node:test'
import assert from 'node:assert/strict'
import { avaliarPoliticaSenha } from '../src/servicos/politicaSenhaConta.mjs'

test('aceita senha com 8 caracteres, maiúscula, número e caractere especial', () => {
    assert.deepEqual(avaliarPoliticaSenha('Bioma#24'), {
        tamanho: true, maiuscula: true, numero: true, especial: true, valida: true,
    })
})

test('rejeita senha sem cada requisito obrigatório e respeita o limite máximo', () => {
    assert.equal(avaliarPoliticaSenha('Bioma#2').valida, false)
    assert.equal(avaliarPoliticaSenha('bioma#24').maiuscula, false)
    assert.equal(avaliarPoliticaSenha('Bioma#xy').numero, false)
    assert.equal(avaliarPoliticaSenha('Bioma2024').especial, false)
    assert.equal(avaliarPoliticaSenha(`B${'a'.repeat(126)}#2`).tamanho, false)
})

