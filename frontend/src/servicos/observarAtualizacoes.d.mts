export function observarAtualizacoes(
    registro: Pick<ServiceWorkerRegistration, 'update'>,
    documento: Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>
): () => void
