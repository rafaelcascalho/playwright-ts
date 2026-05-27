import { type Page } from "@playwright/test"

// HELPER: lógica pura, sem navegador → src/helpers/
export function formatarCpf(cpf: string): string {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
}

// MÉTODO DE PÁGINA: mexe no DOM de uma página → Page Object
export class CadastroPage {
  constructor(private readonly page: Page) { }

  async preencherCpf(cpf: string) {
    await this.page.getByLabel("CPF").fill(formatarCpf(cpf))
  }
}
