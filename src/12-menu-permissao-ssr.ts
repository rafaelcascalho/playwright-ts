import { test as base, expect, type Page } from "@playwright/test"

type Papel = "admin" | "comum"

// o servidor (SSR) renderiza o menu conforme a sessão; aqui está o esperado por papel
const MENU_ESPERADO: Record<Papel, string[]> = {
  admin: ["Início", "Relatórios", "Usuários", "Configurações"],
  comum: ["Início", "Relatórios"],
}

// fixture que abre a página já autenticada com o storageState do pape
const test = base.extend<{ paginaDoPapel: (papel: Papel) => Promise<Page> }>({
  paginaDoPapel: async ({ browser }, use) => {
    await use(async (papel) => {
      const contexto = await browser.newContext({ storageState: `.auth/${papel}.json` })
      return contexto.newPage()
    })
  },
})

// mesmo teste para cada papel, comparando o que o servidor já renderizou
/** 
 * OBS: o padrão para casos é o forEach como apresentado no arquivo 11-pageobject-duplicado.ts,
 * mas como forEach não suporta chamadas assíncronas, quando é necessário await, é preciso usar
 * um for loop, nesse caso, com consts ao invés de iteradores - melhor prática, evita riscos de erros
 * como índice fora da lista não acessível.
*/

for (const papel of ["admin", "comum"] as const) {
  test(`menu lateral do papel ${papel}`, async ({ paginaDoPapel }) => {
    const page = await paginaDoPapel(papel)
    await page.goto("/painel")

    const menu = page.getByRole("navigation", { name: "Menu lateral" })

    // 1. vê exatamente os itens permitidos — sem itens a mais nem a menos
    await expect(menu.getByRole("link")).toHaveText(MENU_ESPERADO[papel])

    // 2. itens exclusivos de admin não aparecem para o usuário comum
    for (const item of ["Usuários", "Configurações"]) {
      await expect(menu.getByRole("link", { name: item })).toBeVisible({
        visible: papel === "admin",
      })
    }
  })
}

export { test }
