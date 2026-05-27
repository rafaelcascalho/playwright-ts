import { test as base, expect, type Page, type Locator } from "@playwright/test"

// ❌ RUIM: duplicar um Page Object inteiro só porque a MESMA tabela (mesmo id)
//    aparece com colunas e ações diferentes em cada contexto/permissão.

// ✅ MELHOR: UM component object expondo locators; cada teste afirma, com
//    asserções web-first, as colunas e ações que aquele papel deve ver.

type Papel = "admin" | "comum"

// component object reutilizável: a mesma tabela, estrutura variável
class TabelaResultados {
  readonly cabecalhos: Locator

  constructor(private readonly raiz: Locator) {
    this.cabecalhos = raiz.getByRole("columnheader")
  }

  linha(nome: string): Locator {
    return this.raiz.getByRole("row").filter({ hasText: nome })
  }

  // ação dentro de uma linha (Editar/Excluir/Ver) — existe ou não conforme o papel
  acao(linha: string, nome: string): Locator {
    return this.linha(linha).getByRole("button", { name: nome })
  }
}

// a página compõe o componente (mesmo testid) em vez de duplicar a lógica
export class RelatorioPedidosPage {
  readonly tabela: TabelaResultados

  constructor(page: Page) {
    this.tabela = new TabelaResultados(page.getByTestId("tabela"))
  }
}

const test = base.extend<{ paginaDoPapel: (papel: Papel) => Promise<Page> }>({
  paginaDoPapel: async ({ browser }, use) => {
    await use(async (papel) => {
      const contexto = await browser.newContext({ storageState: `.auth/${papel}.json` })
      return contexto.newPage()
    })
  },
})

// parametrização no formato da doc: forEach sobre casos, gerando um teste por papel
// todas as ações que a tabela pode renderizar, para checar presença E ausência
const TODAS_ACOES = ["Ver", "Excluir"]

// admin tem 1+ ações; o comum tem só "Ver" — a matriz é dado, não código
const casos: { papel: Papel; colunas: string[]; acoes: string[] }[] = [
  { papel: "admin", colunas: ["Nome", "Status", "Ações"], acoes: ["Ver", "Excluir"] },
  { papel: "comum", colunas: ["Nome", "Status"], acoes: ["Ver"] },
]

casos.forEach(({ papel, colunas, acoes }) => {
  test(`tabela renderizada para o papel ${papel}`, async ({ paginaDoPapel }) => {
    const page = await paginaDoPapel(papel)
    await page.goto("/relatorios")
    const relatorio = new RelatorioPedidosPage(page)

    // colunas existentes mudam conforme o papel (afirma conta + ordem + texto)
    await expect(relatorio.tabela.cabecalhos).toHaveText(colunas)

    // cada ação só aparece se o papel a possui (visível para uns, ausente para outros)
    for (const nome of TODAS_ACOES) {
      await expect(relatorio.tabela.acao("Pedido 1", nome)).toBeVisible({
        visible: acoes.includes(nome),
      })
    }

    // Alternativa ao loop caso simplicidade de validação deixei mais legível
    await expect(relatorio.tabela.acao("Pedido 1", "Ver")).toBeVisible() // sempre visível
    await expect(relatorio.tabela.acao("Pedido 1", "Excluir")).toBeVisible({ visible: papel === "admin" }) // apenas para admins
  })
})

export { test }
