import { test, expect } from "@playwright/test"

// fluxo real de cadastro exercitando as principais ações do Playwright
test.describe("Cadastro de produto", () => {
  test("preenche o formulário e salva", async ({ page }) => {
    await page.goto("/produtos/novo")

    // --- campos de texto ---
    await page.getByLabel("Nome").fill("Camiseta")
    await page.getByLabel("Preço").clear()
    await page.getByLabel("Preço").fill("99,90")
    await page.getByLabel("SKU").pressSequentially("ABC-123") // digita tecla a tecla

    // --- checkbox / radio ---
    await page.getByLabel("Ativo").check()
    await page.getByLabel("Promoção").uncheck()
    await page.getByLabel("Frete grátis").setChecked(true)

    // --- select ---
    await page.getByLabel("Categoria").selectOption("roupas")

    // --- upload de arquivo ---
    await page.getByLabel("Imagem").setInputFiles("fixtures/camiseta.png")

    // --- teclado e mouse ---
    await page.getByLabel("Descrição").press("Control+a")
    await page.getByRole("button", { name: "Pré-visualizar" }).hover()
    await page.getByRole("listitem", { name: "Tag A" }).dblclick()
    await page.getByTestId("origem").dragTo(page.getByTestId("destino"))
    await page.getByRole("button", { name: "Salvar" }).click()

    // --- ler dados de volta ---
    const nome = await page.getByLabel("Nome").inputValue()
    const toast = await page.getByTestId("toast").textContent()
    const estado = await page.getByTestId("status").getAttribute("data-estado")
    const ativo = await page.getByLabel("Ativo").isChecked()
    const linhas = await page.getByRole("row").count()
    const categorias = await page.getByTestId("categoria").allInnerTexts()

    // --- asserções (esperam e re-tentam sozinhas) ---
    await expect(page.getByLabel("Nome")).toHaveValue("Camiseta")
    await expect(page.getByLabel("Ativo")).toBeChecked()
    await expect(page.getByTestId("toast")).toHaveText("Produto salvo")
    await expect(page.getByRole("alert")).toBeVisible()

    console.log({ nome, toast, estado, ativo, linhas, categorias })
  })
})
