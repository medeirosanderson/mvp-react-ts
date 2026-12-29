/**
 * @param {string} senha
 * @returns {{ tamanho: boolean, maiuscula: boolean, numero: boolean, especial: boolean, valida: boolean }}
 */
export function avaliarPoliticaSenha(senha) {
    const tamanho = [...senha].length >= 8 && [...senha].length <= 128
    const maiuscula = /\p{Lu}/u.test(senha)
    const numero = /\p{Nd}/u.test(senha)
    const especial = /[^\p{L}\p{N}\s]/u.test(senha)
    return { tamanho, maiuscula, numero, especial, valida: tamanho && maiuscula && numero && especial }
}
