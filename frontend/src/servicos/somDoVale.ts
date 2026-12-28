import { proximidadeDoRio } from '../dados/ambientacaoVale'

export function criarSomDoVale() {
    const contexto = new AudioContext()
    const volume = contexto.createGain()
    volume.gain.value = 0
    volume.connect(contexto.destination)
    const ruido = contexto.createBuffer(1, contexto.sampleRate * 8, contexto.sampleRate)
    const amostras = ruido.getChannelData(0)
    for (let i = 0; i < amostras.length; i++) amostras[i] = Math.random() * 2 - 1
    const fonte = contexto.createBufferSource()
    fonte.buffer = ruido
    fonte.loop = true

    function camada(tipo: BiquadFilterType, frequencia: number) {
        const filtro = contexto.createBiquadFilter()
        filtro.type = tipo
        filtro.frequency.value = frequencia
        filtro.Q.value = .35
        const nivel = contexto.createGain()
        nivel.gain.value = 0
        fonte.connect(filtro).connect(nivel).connect(volume)
        return nivel.gain
    }
    const vento = camada('lowpass', 380)
    const agua = camada('bandpass', 1100)
    let ultimaMistura = -1
    fonte.start()

    return {
        async ligar() {
            await contexto.resume()
        },
        silenciar(silencio: boolean) {
            volume.gain.setTargetAtTime(silencio ? 0 : 1, contexto.currentTime, .2)
        },
        posicionar(x: number, y: number) {
            const perto = Math.round(proximidadeDoRio(x, y) * 20) / 20
            if (perto === ultimaMistura) return
            ultimaMistura = perto
            vento.setTargetAtTime(.085 - perto * .025, contexto.currentTime, .3)
            agua.setTargetAtTime(perto * .16, contexto.currentTime, .3)
        },
        parar() {
            if (contexto.state !== 'closed') {
                fonte.stop()
                void contexto.close().catch(() => {})
            }
        },
    }
}
