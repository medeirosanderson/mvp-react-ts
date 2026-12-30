export function observarAtualizacoes(
    registro: ServiceWorkerRegistration,
    documento: Document,
    aoDisponibilizar?: (worker: ServiceWorker) => void
): () => void
