import type PhaserType from 'phaser'
import { arteExploradora, arteVale, primeiroPlanoVale } from '../dados/arteHub'
import { brilhoDoPin, corredeirasVale, faseCorredeira, marcosDasTrilhas } from '../dados/ambientacaoVale'
import { avancoCaminhadaHub, caminhoHub, caminhoPorCliqueHub, caminhavel, distancia, inicioHub, localAoAlcance, locaisHub, passoHub, quadroCaminhadaHub, tamanhoMapa, trechoCaminhavel, zoomDoVale } from '../dados/mapaHub'
import type { IdLocalHub, Ponto } from '../dados/mapaHub'
import { desenhoExploradora, folhaExploradora, rumoExploradora } from '../dados/movimentoExploradora'
import type { RumoExploradora } from '../dados/movimentoExploradora'

export type ControleHub = {
    visitar: (id: IdLocalHub) => void
    interagir: () => void
}

type EventosHub = {
    posicaoInicial: Ponto
    pausado: () => boolean
    aoPronto: (controle: ControleHub) => void
    aoFalhar: () => void
    aoPosicionar: (ponto: Ponto) => void
    aoAproximar: (id: IdLocalHub | null) => void
    aoEntrar: (id: IdLocalHub) => void
}

export function criarCenaHub(Phaser: typeof PhaserType, eventos: EventosHub) {
    return class CenaHub extends Phaser.Scene {
        jogador!: PhaserType.GameObjects.Container
        indicadorJogador!: PhaserType.GameObjects.Container
        agua!: PhaserType.GameObjects.Graphics
        halos = new Map<IdLocalHub, PhaserType.GameObjects.Ellipse>()
        instanteAgua = -Infinity
        figura!: PhaserType.GameObjects.Sprite
        teclas!: Record<string, PhaserType.Input.Keyboard.Key>
        rota: Ponto[] = []
        destino: IdLocalHub | null = null
        ultimoProximo: IdLocalHub | null = null
        passada = 0
        ritmo = 0
        olhar: RumoExploradora = 'sul'
        direcao = { x: 0, y: 0 }
        reducaoMovimento = window.matchMedia('(prefers-reduced-motion: reduce)')
        transitando = false

        preload() {
            this.load.image('vale', arteVale)
            this.load.spritesheet('exploradora', arteExploradora, {
                frameWidth: folhaExploradora.larguraQuadro,
                frameHeight: folhaExploradora.alturaQuadro,
            })
            this.load.svg('marcador', '/hub/marcador-local.svg', { width: 48, height: 62 })
            this.load.svg('marcos-das-trilhas', marcosDasTrilhas, { scale: 2 })
        }

        create() {
            if (!['vale', 'exploradora', 'marcador'].every(chave => this.textures.exists(chave))) {
                eventos.aoFalhar()
                return
            }
            const escalaTextura = this.adicionarTerreno()
            if (this.textures.exists('marcos-das-trilhas')) {
                this.add.image(0, 0, 'marcos-das-trilhas').setOrigin(0)
                    .setDisplaySize(tamanhoMapa.largura, tamanhoMapa.altura)
            }
            this.agua = this.add.graphics().setDepth(1)
            this.animarAgua(0)
            this.adicionarPrimeiroPlano(escalaTextura)
            for (const local of locaisHub) {
                const { x, y } = local.posicao
                const halo = this.add.ellipse(x, y - 21, 34, 36, 0xf5c777, .26)
                    .setStrokeStyle(1.5, 0xffdc91, .85)
                    .setDepth(tamanhoMapa.altura + 1).setVisible(false)
                this.halos.set(local.id, halo)
                const pin = this.add.image(x, y - 4, 'marcador').setDisplaySize(24, 31).setOrigin(.5, 1)
                pin.setDepth(tamanhoMapa.altura + 1).setInteractive({ useHandCursor: true })
                pin.on('pointerdown', (_p: PhaserType.Input.Pointer, _x: number, _y: number, evento: PhaserType.Types.Input.EventData) => {
                    evento.stopPropagation()
                    this.visitar(local.id)
                })
            }
            const p = caminhavel(eventos.posicaoInicial) ? eventos.posicaoInicial : inicioHub
            const sombra = this.add.ellipse(0, 0, 14, 4.5, 0x332515, .38)
            this.figura = this.add.sprite(0, 0, 'exploradora', 0).setOrigin(.5, .93).setScale(.42)
            this.jogador = this.add.container(p.x, p.y, [sombra, this.figura]).setDepth(p.y)
            // O contorno continua visível sobre as copas que encobrem a exploradora.
            const aroEscuro = this.add.ellipse(0, 0, 19, 9).setStrokeStyle(3.5, 0x26382a, .9)
            const aroClaro = this.add.ellipse(0, 0, 19, 9).setStrokeStyle(1.5, 0xffe2a1, .98)
            this.indicadorJogador = this.add.container(p.x, p.y, [aroEscuro, aroClaro]).setDepth(tamanhoMapa.altura)
            this.cameras.main.setBounds(0, 0, tamanhoMapa.largura, tamanhoMapa.altura)

            const ajustar = () => {
                const { width, height } = this.scale
                this.cameras.main.setZoom(zoomDoVale(width, height))
                this.cameras.main.centerOn(this.jogador.x, this.jogador.y)
            }
            ajustar()
            this.scale.on('resize', ajustar)
            this.teclas = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,I', false) as Record<string, PhaserType.Input.Keyboard.Key>
            this.input.on('pointerdown', (pointer: PhaserType.Input.Pointer) => {
                if (eventos.pausado() || this.transitando) return
                const destino = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
                const rota = caminhoPorCliqueHub(this.jogador, destino)
                if (!rota.length) return
                this.rota = rota
                this.destino = null
            })
            eventos.aoPronto({ visitar: id => this.visitar(id), interagir: () => this.interagir() })
            this.events.once('shutdown', () => this.scale.off('resize', ajustar))
        }

        animarAgua(tempo: number) {
            this.agua.clear()
            const reduzido = this.reducaoMovimento.matches
            for (const [indice, corrente] of corredeirasVale.entries()) {
                const fase = faseCorredeira(tempo, indice, reduzido)
                const x = corrente.x + corrente.dx * fase
                const y = corrente.y + corrente.dy * fase
                const brilho = Math.sin(fase * Math.PI)
                this.agua.fillStyle(0xe8f9dc, brilho * .46).fillEllipse(x, y, 7, 1.6)
                this.agua.fillStyle(0xb8e7dd, brilho * .34).fillEllipse(x + 4, y + 4, 5, 1.2)
            }
        }

        adicionarTerreno() {
            const { largura, altura } = tamanhoMapa
            const renderer = this.game.renderer
            const limite = renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer
                ? renderer.gl.getParameter(renderer.gl.MAX_TEXTURE_SIZE) as number
                : 4096
            const escala = Math.max(largura, altura) * 2 <= limite ? 2 : 1
            const ampliada = escala === 2 ? this.textures.createCanvas('vale-filtrado', largura * escala, altura * escala) : null
            if (!ampliada) {
                this.add.image(0, 0, 'vale').setOrigin(0)
                return 1
            }
            const contexto = ampliada.getContext()
            const fonte = this.textures.get('vale').getSourceImage() as HTMLImageElement
            contexto.imageSmoothingQuality = 'high'
            contexto.drawImage(fonte, 0, 0, largura * escala, altura * escala)
            ampliada.refresh()
            this.add.image(0, 0, 'vale-filtrado').setOrigin(0).setDisplaySize(largura, altura)
            return escala
        }

        adicionarPrimeiroPlano(escala: number) {
            const chaveFonte = escala === 2 ? 'vale-filtrado' : 'vale'
            const fonte = this.textures.get(chaveFonte).getSourceImage() as HTMLImageElement | HTMLCanvasElement
            for (const [indice, objeto] of primeiroPlanoVale.entries()) {
                const xs = objeto.contorno.map(([x]) => x)
                const ys = objeto.contorno.map(([, y]) => y)
                const x = Math.min(...xs), y = Math.min(...ys)
                const largura = Math.max(...xs) - x, altura = Math.max(...ys) - y
                const chave = `vale-frente-${indice}`
                const textura = this.textures.createCanvas(chave, largura * escala, altura * escala)
                if (!textura) continue
                const contexto = textura.getContext()
                contexto.scale(escala, escala)
                contexto.beginPath()
                objeto.contorno.forEach(([px, py], i) => {
                    if (i === 0) contexto.moveTo(px - x, py - y)
                    else contexto.lineTo(px - x, py - y)
                })
                contexto.closePath()
                contexto.clip()
                contexto.drawImage(fonte, -x, -y, tamanhoMapa.largura, tamanhoMapa.altura)
                textura.refresh()
                this.add.image(x, y, chave).setOrigin(0).setDisplaySize(largura, altura).setDepth(objeto.pe)
            }
        }

        visitar(id: IdLocalHub) {
            if (eventos.pausado() || this.transitando) return
            const local = locaisHub.find(item => item.id === id)
            if (!local) return
            this.rota = caminhoHub(this.jogador, local.posicao)
            this.destino = this.rota.length ? id : null
        }

        entrar(id: IdLocalHub) {
            this.transitando = true
            eventos.aoPosicionar({ x: this.jogador.x, y: this.jogador.y })
            eventos.aoEntrar(id)
        }

        interagir() {
            if (eventos.pausado() || this.transitando) return
            const local = localAoAlcance(this.jogador)
            if (local) this.entrar(local.id)
        }

        seguirRota(passo: number): Ponto {
            const alvo = this.rota[0]
            if (!alvo) return this.jogador
            const restante = distancia(this.jogador, alvo)
            if (restante <= passo) {
                this.rota.shift()
                return alvo
            }
            return {
                x: this.jogador.x + (alvo.x - this.jogador.x) * passo / restante,
                y: this.jogador.y + (alvo.y - this.jogador.y) * passo / restante,
            }
        }

        animar(dx: number, dy: number) {
            const metros = Math.hypot(dx, dy)
            if (metros > .001) {
                this.passada += metros
                const rumo = { x: dx / metros, y: dy / metros }
                const ajuste = this.passada === metros ? 1 : .18
                this.direcao.x += (rumo.x - this.direcao.x) * ajuste
                this.direcao.y += (rumo.y - this.direcao.y) * ajuste
                this.olhar = rumoExploradora(dx, dy, this.olhar)
            } else {
                this.passada = 0
                this.direcao.x *= .9
                this.direcao.y *= .9
            }
            const fase = quadroCaminhadaHub(this.passada, metros > .001)
            const { quadro, espelhar } = desenhoExploradora(this.olhar, fase)
            this.figura.setFrame(quadro).setFlipX(espelhar)
        }

        atualizarCamera(delta: number) {
            const camera = this.cameras.main
            const meiaLargura = camera.width / (2 * camera.zoom)
            const meiaAltura = camera.height / (2 * camera.zoom)
            const centroX = camera.scrollX + camera.width / 2
            const centroY = camera.scrollY + camera.height / 2
            const simples = this.reducaoMovimento.matches
            const dx = this.jogador.x + (simples ? 0 : this.direcao.x * 26) - centroX
            const dy = this.jogador.y + (simples ? 0 : this.direcao.y * 18) - centroY
            const margemX = Math.min(42, meiaLargura * .13)
            const margemY = Math.min(28, meiaAltura * .13)
            const alvoX = centroX + Math.sign(dx) * Math.max(0, Math.abs(dx) - margemX)
            const alvoY = centroY + Math.sign(dy) * Math.max(0, Math.abs(dy) - margemY)
            const lerp = simples ? 1 : 1 - Math.exp(-delta / 120)
            const limitar = Phaser.Math.Clamp
            camera.centerOn(
                limitar(centroX + (alvoX - centroX) * lerp, meiaLargura, tamanhoMapa.largura - meiaLargura),
                limitar(centroY + (alvoY - centroY) * lerp, meiaAltura, tamanhoMapa.altura - meiaAltura),
            )
        }

        update(tempo: number, delta: number) {
            if (!this.jogador || this.transitando) return
            if (eventos.pausado()) {
                this.rota = []
                this.destino = null
                this.ritmo = 0
                this.animar(0, 0)
                return
            }
            const t = this.teclas
            const controleDaInterface = document.activeElement?.matches('button, summary, input, select, textarea, [contenteditable]')
            const dx = controleDaInterface ? 0 : Number(t.D.isDown || t.RIGHT.isDown) - Number(t.A.isDown || t.LEFT.isDown)
            const dy = controleDaInterface ? 0 : Number(t.S.isDown || t.DOWN.isDown) - Number(t.W.isDown || t.UP.isDown)
            const querAndar = dx !== 0 || dy !== 0 || this.rota.length > 0
            this.ritmo = querAndar ? Math.min(1, this.ritmo + delta / 160) : 0
            const passo = avancoCaminhadaHub(delta) * this.ritmo
            const origem = { x: this.jogador.x, y: this.jogador.y }
            let proximo = origem
            if (dx || dy) {
                this.rota = []
                this.destino = null
                proximo = passoHub(origem, dx, dy, passo)
            } else if (this.rota.length) {
                const alvo = this.seguirRota(passo)
                if (trechoCaminhavel(origem, alvo)) proximo = alvo
                else {
                    this.rota = []
                    this.destino = null
                }
            }
            if (distancia(origem, proximo) > 0) {
                this.jogador.setPosition(proximo.x, proximo.y).setDepth(proximo.y)
                this.indicadorJogador.setPosition(proximo.x, proximo.y)
                eventos.aoPosicionar(proximo)
            }
            this.animar(proximo.x - origem.x, proximo.y - origem.y)
            this.atualizarCamera(Math.min(delta, 50))
            const perto = localAoAlcance(proximo)?.id ?? null
            if (perto !== this.ultimoProximo) {
                if (this.ultimoProximo) this.halos.get(this.ultimoProximo)?.setVisible(false)
                if (perto) this.halos.get(perto)?.setVisible(true)
                this.ultimoProximo = perto
                eventos.aoAproximar(perto)
            }
            const reduzido = this.reducaoMovimento.matches
            if (perto) this.halos.get(perto)?.setAlpha(brilhoDoPin(tempo, reduzido))
            const quadroAgua = reduzido ? 0 : Math.floor(tempo / 40) * 40
            if (quadroAgua !== this.instanteAgua) {
                this.animarAgua(quadroAgua)
                this.instanteAgua = quadroAgua
            }
            const teclaE = Phaser.Input.Keyboard.JustDown(t.E)
            const teclaI = Phaser.Input.Keyboard.JustDown(t.I)
            const acionou = teclaE || teclaI
            if (perto && ((!this.rota.length && this.destino === perto) || (acionou && !controleDaInterface))) {
                this.entrar(perto)
            }
        }
    }
}
