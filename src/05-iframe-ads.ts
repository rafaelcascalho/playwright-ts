import { type Page } from "@playwright/test"

export async function lidarComAnuncios(page: Page) {
  // 1. Bloquear o anúncio antes de navegar: o iframe dinâmico nem carrega
  await page.route("**/ads/**", (route) => route.abort())
  await page.goto("/")

  // 2. Se precisar entrar no iframe, use frameLocator (não o page direto)
  const dentroDoAnuncio = page.frameLocator("#anuncio-frame")
  await dentroDoAnuncio.getByRole("button", { name: "Fechar" }).click()
}
