import { type Page, type Locator } from "@playwright/test"

// Locators como propriedades readonly; nome da classe em PascalCase + sufixo Page
export class CarrinhoPage {
  private readonly botaoFinalizar: Locator
  private readonly totalCarrinho: Locator

  constructor(private readonly page: Page) {
    this.botaoFinalizar = page.getByRole("button", { name: "Finalizar compra" })
    this.totalCarrinho = page.getByTestId("total-carrinho")
  }

  async finalizar() {
    await this.botaoFinalizar.click()
  }

  async lerTotal(): Promise<string> {
    return (await this.totalCarrinho.textContent()) ?? ""
  }
}
