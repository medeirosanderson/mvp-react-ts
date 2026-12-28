export type VooDaMao = {
    origem: HTMLElement
    destino: HTMLElement
    retanguloOrigem: DOMRect
    retanguloDestino: DOMRect
}

/** Captura antes da requisição: duas cópias da mesma espécie têm origens diferentes. */
export function capturarVooDaMao(raiz: ParentNode, idCopia: string, tipo: string, posicao: number): VooDaMao | null {
    const portador = Array.from(raiz.querySelectorAll<HTMLElement>('[data-id-copia-mao]'))
        .find(item => item.dataset.idCopiaMao === idCopia)
    const origem = portador?.querySelector<HTMLElement>('.carta-com-detalhes')
    const destino = Array.from(raiz.querySelectorAll<HTMLElement>('[data-posicao-campo]'))
        .find(item => item.dataset.tipoCampo === tipo && item.dataset.posicaoCampo === String(posicao))
    if (!origem || !destino) return null
    return { origem, destino, retanguloOrigem: origem.getBoundingClientRect(), retanguloDestino: destino.getBoundingClientRect() }
}

/** Resolve só na chegada; os bônus e a carta real são publicados em seguida. */
export async function executarVooDaMao(voo: VooDaMao): Promise<void> {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const { origem, retanguloOrigem: de, retanguloDestino: para } = voo
    if (de.width <= 0 || de.height <= 0 || para.width <= 0 || para.height <= 0) return
    const clone = origem.cloneNode(true) as HTMLElement
    clone.classList.remove('carta-em-arraste')
    clone.setAttribute('aria-hidden', 'true')
    clone.inert = true
    clone.querySelectorAll('.detalhes-carta').forEach(item => item.remove())
    clone.querySelectorAll<HTMLElement>('.carta-visual').forEach(item => {
        item.classList.remove('carta-selecionada')
        item.style.transform = 'none'
        item.style.width = '100%'
        item.style.height = '100%'
    })
    Object.assign(clone.style, {
        position:'fixed', left:`${de.left}px`, top:`${de.top}px`, width:`${de.width}px`, height:`${de.height}px`,
        margin:'0', zIndex:'10000', pointerEvents:'none', transformOrigin:'top left', opacity:'1', visibility:'visible',
    })
    document.body.appendChild(clone)
    if (typeof clone.animate !== 'function') { clone.remove(); return }
    const visibilidadeAntes = origem.style.visibility
    origem.style.visibility = 'hidden'
    const dx = para.left - de.left
    const dy = para.top - de.top
    try {
        const animacao = clone.animate([
            { transform:'translate(0,0) scale(1)', filter:'drop-shadow(0 12px 18px #17251c60)' },
            { offset:.5, transform:`translate(${dx * .5}px,${dy * .5 - 24}px) scale(${(1 + para.width / de.width) / 2}) rotate(-2deg)`, filter:'drop-shadow(0 16px 20px #17251c60)' },
            { transform:`translate(${dx}px,${dy}px) scale(${para.width / de.width},${para.height / de.height})`, filter:'drop-shadow(0 2px 4px #17251c30)' },
        ], { duration:520, easing:'cubic-bezier(.25,.65,.3,1)', fill:'forwards' })
        await animacao.finished.catch(() => {})
    } catch {
        // Uma falha apenas visual não pode cancelar uma jogada já aceita pelo servidor.
    } finally {
        origem.style.visibility = visibilidadeAntes
        clone.remove()
    }
}
