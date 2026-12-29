// Poucas imagens por vez e memória limitada às cartas mais recentes.
export function criarAntecipador(criarImagem = () => new Image(), concorrencia = 2, capacidade = 24) {
    const prontas = new Map(), pendentes = new Set(), fila = [];
    let ativas = 0;
    function avancar() {
        while (ativas < concorrencia && fila.length) {
            const id = fila.shift();
            const imagem = criarImagem();
            ativas++;
            let terminou = false;
            function concluir(ok) {
                if (terminou) return;
                terminou = true;
                imagem.onload = imagem.onerror = null;
                if (ok) {
                    prontas.set(id, imagem);
                    while (prontas.size > capacidade) prontas.delete(prontas.keys().next().value);
                }
                pendentes.delete(id);
                ativas--;
                avancar();
            }
            imagem.decoding = 'async';
            imagem.fetchPriority = 'low';
            imagem.onload = () => {
                if (imagem.decode) Promise.resolve().then(() => imagem.decode()).then(() => concluir(true), () => concluir(false));
                else concluir(true);
            };
            imagem.onerror = () => concluir(false);
            imagem.src = `/cartas/guache-otimizada/${id}.webp`;
        }
    }
    return ids => {
        for (const id of ids) {
            if (!/^[a-z0-9-]+$/.test(id)) continue;
            if (prontas.has(id)) { const imagem = prontas.get(id); prontas.delete(id); prontas.set(id, imagem); continue; }
            if (pendentes.has(id) || fila.length >= capacidade) continue;
            pendentes.add(id); fila.push(id);
        }
        avancar();
    };
}
export const anteciparCartas = criarAntecipador();
