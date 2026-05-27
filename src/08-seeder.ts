import { test as base, type APIRequestContext } from "@playwright/test"

interface Usuario {
  id: string
  email: string
}

// SEEDER: roda o fluxo real N vezes e devolve a lista criada → src/seeders/
export async function semearUsuarios(
  request: APIRequestContext,
  quantidade: number,
): Promise<Usuario[]> {
  const usuarios: Usuario[] = []

  for (let i = 0; i < quantidade; i++) {
    const resposta = await request.post("/api/usuarios", {
      data: { email: `teste-${Date.now()}-${i}@exemplo.com` },
    })
    usuarios.push((await resposta.json()) as Usuario)
  }

  return usuarios
}

// a fixture chama o seeder e entrega a lista de massa nova a cada teste
export const test = base.extend<{ usuarios: Usuario[] }>({
  usuarios: async ({ request }, use) => {
    const usuarios = await semearUsuarios(request, 5)
    await use(usuarios)
  },
})
