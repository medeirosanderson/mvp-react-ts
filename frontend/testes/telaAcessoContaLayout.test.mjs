import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

test('login e cadastro usam uma única logo maior no alto e dentro do pergaminho', async () => {
    const componente = await readFile(new URL('../src/componentes/TelaAcessoConta.tsx', import.meta.url), 'utf8')
    const estilos = await readFile(new URL('../src/componentes/TelaAcessoConta.css', import.meta.url), 'utf8')
    assert.match(componente, /<section className=\{`painel-acesso-conta[^\n]+>\s*<img className="logo-acesso-conta" src="\/branding\/biosdeck-logo-xilogravura-verde-cobre-folhas-verdes\.png"/)
    assert.equal((componente.match(/className="logo-acesso-conta"/g) ?? []).length, 1)
    assert.match(estilos, /\.logo-acesso-conta\s*\{[^}]*width:\s*clamp\(190px, 16vw, 250px\)/s)
    assert.match(estilos, /\.painel-acesso-conta\s*\{[^}]*transform:\s*translateY\(-4dvh\)/s)
    assert.match(estilos, /\.painel-acesso-conta\s*\{[^}]*width:\s*min\(29\.5vw, 570px\)/s)
})

test('o cadastro informa visivelmente os requisitos de senha e define mínimo de oito caracteres', async () => {
    const componente = await readFile(new URL('../src/componentes/TelaAcessoConta.tsx', import.meta.url), 'utf8')
    assert.match(componente, /id="requisitos-senha"/)
    assert.match(componente, /Pelo menos 8 caracteres/)
    assert.match(componente, /1 letra maiúscula/)
    assert.match(componente, /1 número/)
    assert.match(componente, /1 caractere especial/)
    assert.match(componente, /minLength=\{8\}/)
    assert.match(componente, /!requisitosSenha\.valida/)
})

test('o pergaminho reutiliza o ramo ilustrado e só o título de login recebe sombra', async () => {
    const componente = await readFile(new URL('../src/componentes/TelaAcessoConta.tsx', import.meta.url), 'utf8')
    const estilos = await readFile(new URL('../src/componentes/TelaAcessoConta.css', import.meta.url), 'utf8')
    const ramo = await readFile(new URL('../public/duelo/icone-ramo-composicao.png', import.meta.url))
    assert.equal(ramo.toString('ascii', 1, 4), 'PNG')
    assert.equal((componente.match(/src="\/duelo\/icone-ramo-composicao\.png"/g) ?? []).length, 2)
    assert.match(componente, /ornamento-acesso[^>]*aria-hidden="true"/)
    assert.match(estilos, /\.painel-acesso-login h1\s*\{[^}]*text-shadow:/)
    assert.doesNotMatch(estilos, /\.painel-acesso-cadastro h1\s*\{[^}]*text-shadow:/)
})

test('o login Google usa somente o botão oficial e mantém seleção automática desligada', async () => {
    const componente = await readFile(new URL('../src/componentes/TelaAcessoConta.tsx', import.meta.url), 'utf8')
    assert.match(componente, /auto_select:\s*false/)
    assert.match(componente, /renderButton\(destino/)
    assert.doesNotMatch(componente, /identidade\.prompt\(/)
})
