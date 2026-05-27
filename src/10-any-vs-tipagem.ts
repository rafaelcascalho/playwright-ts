import { type APIRequestContext } from "@playwright/test"

interface Pedido {
  id: string
  total: number
}

// ❌ RUIM: any desliga a checagem de tipos - o erro só aparece em runtime
export async function totalPedidoRuim(request: APIRequestContext) {
  const resposta = await request.get("/api/pedidos/1")
  const pedido: any = await resposta.json()
  return pedido.totl // erro de digitação NÃO é pego pelo compilador
}

// ✅ BOM: descreva o formato esperado e o compilador cobra os campos certos
export async function totalPedidoBom(request: APIRequestContext): Promise<number> {
  const resposta = await request.get("/api/pedidos/1")
  const pedido = (await resposta.json()) as Pedido
  return pedido.total // pedido.totl seria erro de compilação
}
