import { test as base, type Page, expect } from "@playwright/test"

// Page Object
class LoginPage {
  constructor(private readonly page: Page) { }

  async abrir() {
    await this.page.goto("/login")
  }

  async entrar(usuario: string, senha: string) {
    await this.page.getByLabel("Usuário").fill(usuario)
    await this.page.getByLabel("Senha").fill(senha)
    await this.page.getByRole("button", { name: "Entrar" }).click()
  }
}

// declaração da fixture
export const test = base.extend<{ loginPage: LoginPage }>({
  loginPage: async ({ page }, use) => {
    // setup: antes do teste
    const loginPage = new LoginPage(page)
    await loginPage.abrir()

    await use(loginPage) // o teste roda aqui, recebendo o valor

    // teardown: depois do teste (limpeza, se necessário)
  },
})

// suíte usando a fixture em mais de um caso
test.describe("Login", () => {
  test("entra com credenciais válidas", async ({ loginPage, page }) => {
    await loginPage.entrar("ana", "senha123")
    await expect(page.getByRole("heading", { name: "Painel" })).toBeVisible()
  })

  test("mostra erro com senha inválida", async ({ loginPage, page }) => {
    await loginPage.entrar("ana", "errada")
    await expect(page.getByText("Credenciais inválidas")).toBeVisible()
  })
})
