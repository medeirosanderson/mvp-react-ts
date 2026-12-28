import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const tela = readFileSync(new URL('../src/componentes/ModoHistoria.tsx', import.meta.url), 'utf8')
const estilos = readFileSync(new URL('../src/componentes/ModoHistoria.css', import.meta.url), 'utf8')

test('criar campanha pede o nome numa janela central e só depois pede confirmação final', () => {
    assert.match(tela, /className="sobreposicao-save-etapa"/)
    assert.match(tela, /role="dialog" aria-modal="true" aria-labelledby="titulo-etapa-save"/)
    assert.match(tela, /id="nome-campanha-save"[\s\S]*?required[\s\S]*?readOnly=\{acaoSave !== 'novo'\}/)
    assert.match(tela, /setConfirmacaoFinalSave\(true\)/)
    assert.match(tela, /role="alertdialog" aria-modal="true" aria-labelledby="titulo-confirmar-save"/)
    assert.match(tela, /Confirmar e salvar/)
    assert.doesNotMatch(tela, /className="form-salvar-historia" onSubmit/)
})

test('atualizar ou substituir apresenta o nome existente e exige a confirmação própria antes de gravar', () => {
    assert.match(tela, /acaoSave === 'atualizar' \? campanha\?\.nome \?\? '' : slotDestino\.nome \?\? ''/)
    assert.match(tela, /slot\.nome \?\? campanha\?\.nome \?\? ''/)
    assert.match(tela, /O save “\$\{slotDestino\.nome\}” será substituído pelo progresso atual/)

    const salvar = tela.slice(tela.indexOf('async function confirmarSalvamento()'), tela.indexOf('function passarFala()'))
    assert.doesNotMatch(salvar, /window\.confirm/)
    assert.match(salvar, /await salvarCampanhaApi\(/)
})

test('excluir save pede confirmação central e usa o alerta temático depois da remoção', () => {
    assert.match(tela, /solicitarExclusaoSlot\(slot\)/)
    assert.match(tela, /function renderizarConfirmacaoExclusao\(\)[\s\S]*?role="alertdialog" aria-modal="true" aria-labelledby="titulo-confirmar-exclusao"/)
    assert.match(tela, /CONFIRMAÇÃO DE EXCLUSÃO · ESPAÇO/)
    assert.match(tela, /confirmarExclusaoSlot/)
    assert.match(tela, /setMensagem\('Campanha excluída\.'\)/)
    assert.match(tela, /<AlertaCampanhaSalva mensagem=\{mensagem\} aoFechar=\{limparMensagem\} \/>/)
    assert.match(estilos, /\.sobreposicao-save-etapa\s*\{[^}]*place-items:\s*center;/)

    const exclusao = tela.slice(tela.indexOf('async function confirmarExclusaoSlot()'), tela.indexOf('function iniciarSubstituicao'))
    assert.doesNotMatch(exclusao, /window\.confirm/)
    assert.match(exclusao, /await excluirCampanhaApi\(/)
})
