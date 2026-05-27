# Dúvidas Práticas - Playwright + TypeScript

Respostas curtas e diretas às dúvidas levantadas, com exemplos mínimos. Todo código citado aqui vive (e compila sob `strict`) em [`../examples/src/faq/`](../examples/src/faq/) - rode `npm run typecheck` dentro de `examples/` para conferir.

Índice:

- [Dúvidas Práticas - Playwright + TypeScript](#dúvidas-práticas---playwright--typescript)
  - [1. Estrutura do projeto](#1-estrutura-do-projeto)
  - [2. Fixtures e o método `use()`](#2-fixtures-e-o-método-use)
  - [3. Boas práticas para manter o repo limpo](#3-boas-práticas-para-manter-o-repo-limpo)  - [4. Principais métodos de ação e leitura](#4-principais-métodos-de-ação-e-leitura)
  - [5. Ads que geram iframes dinâmicos](#5-ads-que-geram-iframes-dinâmicos)
  - [6. Helper ou método no Page Object?](#6-helper-ou-método-no-page-object)
  - [7. Quando duplicar é melhor que modularizar](#7-quando-duplicar-é-melhor-que-modularizar)
  - [8. Onde colocar fluxos que geram massa de teste](#8-onde-colocar-fluxos-que-geram-massa-de-teste)
  - [9. Configuração de `.env`](#9-configuração-de-env)
  - [10. Extra - `any` vs tipagem honesta](#10-extra---any-vs-tipagem-honesta)
  - [11. Extra - Page Object duplicado vs composição](#11-extra---page-object-duplicado-vs-composição)
  - [12. Extra - menu por permissão (SSR): admin vs comum](#12-extra---menu-por-permissão-ssr-admin-vs-comum)

---

## 1. Estrutura do projeto

O tree "completo" que o ChatGPT gerou é o **destino**, não o ponto de partida. Comece pequeno e adicione pastas quando a necessidade aparecer - pastas vazias "por garantia" só atrapalham.

Início recomendado:

```
projeto/
├── tests/
│   ├── e2e/                 # specs de ponta a ponta (*.spec.ts)
│   └── setup/               # global.setup.ts (login/seed global)
├── src/
│   ├── pages/               # Page Objects
│   ├── fixtures/            # fixtures customizadas
│   ├── seeders/             # fluxos que geram massa (ver §8)
│   ├── helpers/             # funções puras / utilitárias
│   └── config/              # env.ts e afins (ver §9)
├── .env.example
├── playwright.config.ts
├── package.json
└── tsconfig.json
```

Adicione **quando precisar**: `src/components/` (component objects reutilizáveis - ver §11), `src/api/` (clients de API), `src/types/`, `.github/workflows/` (CI).

**Regra prática:** uma pasta nasce quando o segundo arquivo do mesmo tipo aparece, não antes.

---

## 2. Fixtures e o método `use()`

Uma fixture é uma dependência que o runner monta **antes** do teste e desmonta **depois** - parecido com um `pytest.fixture` com `yield`. O `use(valor)` é exatamente esse `yield`: tudo antes dele é **setup**, o `valor` é entregue ao teste, e o que vem depois é **teardown**.

```ts
export const test = base.extend<{ loginPage: LoginPage }>({
  loginPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page) // setup
    await loginPage.abrir()
    await use(loginPage)                  // teste roda aqui, recebendo o valor
    // teardown (limpeza, se necessário)
  },
})
```

O teste recebe a fixture por desestruturação: `test("...", async ({ loginPage }) => { ... })`.

Exemplo completo: [`02-fixture-use.ts`](../examples/src/faq/02-fixture-use.ts)

**Regra prática:** se vários testes repetem o mesmo preparo, ele vira fixture.

---

## 3. Boas práticas para manter o repo limpo

- **Nomes de arquivo:** specs terminam em `*.spec.ts`; Page Objects em `PascalCasePage.ts`.
- **Locators primeiro por papel/acessibilidade:** `getByRole`, `getByLabel`, `getByText`; CSS/XPath são último recurso.
- **Locators como propriedades `readonly`** no construtor do Page Object - um lugar só para mudar quando o DOM muda.
- **Nada de `page.waitForTimeout`**: confie no auto-waiting e em asserções web-first (`await expect(...)`).
- **Métodos descrevem intenção** (`finalizarCompra()`), não cliques avulsos.

```ts
export class CarrinhoPage {
  private readonly botaoFinalizar: Locator
  constructor(private readonly page: Page) {
    this.botaoFinalizar = page.getByRole("button", { name: "Finalizar compra" })
  }
  async finalizar() {
    await this.botaoFinalizar.click()
  }
}
```

Exemplo: [`03-pageobject-style.ts`](../examples/src/faq/03-pageobject-style.ts)

---

## 4. Principais métodos de ação e leitura

As ações do dia a dia (todas esperam o elemento ficar acionável sozinhas):

```ts
await campo.fill("texto")            // preencher (substitui o conteúdo)
await campo.clear()                  // limpar
await campo.pressSequentially("ab")  // digitar tecla a tecla
await checkbox.check() / .uncheck() / .setChecked(true)
await select.selectOption("valor")
await input.setInputFiles("arquivo.png")
await botao.click() / .dblclick() / .hover()
await origem.dragTo(destino)
await campo.press("Control+a")
```

Ler dados:

```ts
const valor   = await input.inputValue()
const texto   = await elem.textContent()
const attr    = await elem.getAttribute("data-x")
const marcado = await checkbox.isChecked()
const qtd     = await linhas.count()
const todos   = await itens.allInnerTexts()
```

Asserções (preferidas a ler-e-comparar manualmente - re-tentam sozinhas):

```ts
await expect(input).toHaveValue("Camiseta")
await expect(checkbox).toBeChecked()
await expect(toast).toHaveText("Produto salvo")
```

Exemplo num fluxo real: [`04-acoes.ts`](../examples/src/faq/04-acoes.ts)

---

## 5. Ads que geram iframes dinâmicos

Não tente "perseguir" o iframe do anúncio - ele é instável por natureza. Duas táticas, nesta ordem:

**1. Bloqueie o anúncio** antes de navegar; o iframe dinâmico nem carrega:

```ts
await page.route("**/ads/**", (route) => route.abort())
await page.goto("/")
```

**2.** Se *precisar* interagir com um iframe, use `frameLocator` (nunca o `page` direto):

```ts
await page.frameLocator("#anuncio-frame").getByRole("button", { name: "Fechar" }).click()
```

Exemplo: [`05-iframe-ads.ts`](../examples/src/faq/05-iframe-ads.ts)

**Regra prática:** mire no *seu* conteúdo; trate o ad como ruído a ser bloqueado.

---

## 6. Helper ou método no Page Object?

A pergunta é: **a lógica mexe no DOM de uma página específica?**

- **Sim → método no Page Object.** Ex.: `loginPage.entrar(...)`.
- **Não (lógica pura, sem navegador, ou usada em várias telas) → helper** em `src/helpers/`. Ex.: `formatarCpf(cpf)`.

```ts
export function formatarCpf(cpf: string): string { /* puro → helper */ }

export class CadastroPage {
  async preencherCpf(cpf: string) {            // mexe no DOM → método de página
    await this.page.getByLabel("CPF").fill(formatarCpf(cpf))
  }
}
```

Exemplo: [`06-helper-vs-page.ts`](../examples/src/faq/06-helper-vs-page.ts)

---

## 7. Quando duplicar é melhor que modularizar

Sim, existe. Em **testes**, clareza vence economia de linhas (DAMP, não DRY). Duplique quando:

- Os trechos **se parecem hoje por acaso**, mas representam regras diferentes que vão divergir.
- A abstração para uni-los exige flags/condicionais que escondem o que o teste valida.
- Você ainda viu o padrão só **duas vezes** (regra de três: extraia na terceira).

Abstrair cedo demais cria um helper cheio de `if` que ninguém entende. Já lógica de produção e setup pesado (login, massa) **devem** ser fatorados - ver §6 e §8, e a composição em [§11](#11-extra---page-object-duplicado-vs-composição).

**Regra prática:** duplicação custa linhas; abstração errada custa entendimento. Em teste, prefira pagar em linhas.

---

## 8. Onde colocar fluxos que geram massa de teste

Quando a massa não vem do banco e sim de **rodar um fluxo completo** antes do teste, adote a convenção de uma pasta **`src/seeders/`**: cada seeder é uma função que executa o fluxo (via API ou UI) e **devolve a entidade criada**. Uma fixture chama o seeder, então cada teste recebe massa nova.

```ts
// src/seeders/usuario.seeder.ts
export async function semearUsuarios(request, quantidade): Promise<Usuario[]> {
  const usuarios: Usuario[] = []
  for (let i = 0; i < quantidade; i++) {
    const r = await request.post("/api/usuarios", { data: { email: `teste-${Date.now()}-${i}@x.com` } })
    usuarios.push(await r.json())
  }
  return usuarios
}
```

A fixture entrega a lista pronta; o teardown da fixture é o lugar de limpar a massa, se preciso.

Exemplo: [`08-seeder.ts`](../examples/src/faq/08-seeder.ts)

**Regra prática:** seeder = "como criar"; fixture = "entregar pronto ao teste"; `global.setup.ts` só para massa compartilhada por toda a suíte.

---

## 9. Configuração de `.env`

Use o pacote **`dotenv`** (mais simples e seguro) carregado no `playwright.config.ts`, e leia/valide as variáveis **uma vez** num módulo tipado. Versione apenas o `.env.example`; o `.env` real e os `.env.<cenario>` ficam fora do git.

```ts
// src/config/env.ts
import dotenv from "dotenv"
const cenario = process.env.APP_ENV ?? "local"
dotenv.config({ path: `.env.${cenario}` }) // .env.local, .env.ci, ...
dotenv.config()                             // fallback no .env padrão

function obrigatoria(nome: string): string {
  const v = process.env[nome]
  if (!v) throw new Error(`Variável de ambiente faltando: ${nome}`)
  return v
}
export const env = { baseURL: obrigatoria("BASE_URL") } as const
```

Um arquivo por cenário (não comitados, exceto o `.example`):

```bash
# .env.example   (versionado, é o modelo)
BASE_URL=http://localhost:3000
USUARIO=usuario_de_teste
SENHA=troque-me

# .env.local     (sua máquina)
BASE_URL=http://localhost:3000

# .env.ci        (pipeline)
BASE_URL=https://staging.exemplo.com
```

Como rodar:

```bash
APP_ENV=local npx playwright test     # padrão na sua máquina
APP_ENV=ci    npx playwright test      # na CI (ou injete as vars direto no runner)
```

Exemplo: [`09-env.ts`](../examples/src/faq/09-env.ts) e [`.env.example`](../examples/src/faq/.env.example)

**Regra prática:** segredo nenhum no git; acesso a env sempre tipado e validado num único módulo.

---

## 10. Extra - `any` vs tipagem honesta

`any` desliga o compilador: erros de digitação só aparecem em runtime (quando o teste já quebrou por motivo errado).

```ts
const pedido: any = await resposta.json()
return pedido.totl   // ❌ erro de digitação NÃO é pego

const pedido = (await resposta.json()) as Pedido
return pedido.total  // ✅ pedido.totl seria erro de compilação
```

Descreva o formato esperado (`interface Pedido`) e deixe o compilador cobrar os campos certos.

Exemplo: [`10-any-vs-tipagem.ts`](../examples/src/faq/10-any-vs-tipagem.ts)

**Regra prática:** `any` é dívida silenciosa; se o tipo é incerto, use `unknown` e estreite com validação.

---

## 11. Extra - Page Object duplicado vs composição

Caso comum: a **mesma tabela** (mesmo `testid`) é renderizada em contextos diferentes, mas com **colunas existentes** e **ações de linha** diferentes - admin vê a coluna "Ações" com `Editar`/`Excluir`, o usuário comum só vê `Ver`. **Não duplique o Page Object** para cada variação: extraia um **component object** com acessores genéricos e deixe cada teste declarar o que espera.

O componente expõe **locators** (não lê valores na mão); o teste usa asserções web-first:

```ts
class TabelaResultados {              // mesma tabela, estrutura variável
  readonly cabecalhos: Locator
  constructor(private readonly raiz: Locator) {
    this.cabecalhos = raiz.getByRole("columnheader")
  }
  linha(nome: string) { return this.raiz.getByRole("row").filter({ hasText: nome }) }
  acao(linha: string, nome: string) { return this.linha(linha).getByRole("button", { name: nome }) }
}

export class RelatorioPedidosPage {
  readonly tabela: TabelaResultados
  constructor(page: Page) {
    this.tabela = new TabelaResultados(page.getByTestId("tabela")) // MESMO id
  }
}
```

Parametrize no formato da doc (`forEach` sobre casos), colocando **as colunas e as ações de cada papel no dado**. Iterar sobre o conjunto completo de ações afirma presença *e* ausência sem cair em toggles contraditórios:

```ts
const TODAS_ACOES = ["Ver", "Excluir"]
const casos = [
  { papel: "admin", colunas: ["Nome", "Status", "Ações"], acoes: ["Ver", "Excluir"] },
  { papel: "comum", colunas: ["Nome", "Status"], acoes: ["Ver"] },
]

casos.forEach(({ papel, colunas, acoes }) => {
  test(`tabela do papel ${papel}`, async ({ paginaDoPapel }) => {
    const relatorio = new RelatorioPedidosPage(await paginaDoPapel(papel))
    await expect(relatorio.tabela.cabecalhos).toHaveText(colunas) // conta + ordem + texto

    for (const nome of TODAS_ACOES) {
      await expect(relatorio.tabela.acao("Pedido 1", nome)).toBeVisible({ visible: acoes.includes(nome) })
    }
  })
})
```

> Cuidado com o anti-padrão de afirmar a mesma ação duas vezes com booleanos opostos (`visible: papel === "comum"` e depois `visible: papel === "admin"` para o mesmo `"Ver"`): elas se contradizem e uma sempre falha. Derive a visibilidade de um único dado (`acoes`).

Práticas usadas (todas da doc do Playwright): [Page Object Model](https://playwright.dev/docs/pom) (classe com locators + `toHaveText([...])`), [Parametrize tests](https://playwright.dev/docs/test-parameterize) (`forEach`), [Authentication](https://playwright.dev/docs/auth) (`storageState`). Compor em **component objects** é convenção da comunidade, não regra oficial.

Exemplo: [`11-pageobject-duplicado.ts`](../examples/src/faq/11-pageobject-duplicado.ts)

**Regra prática:** o componente expõe *onde* estão os elementos; o teste declara *o que* cada papel deve ver. Estrutura varia em dados, não em classes duplicadas.

---

## 12. Extra - menu por permissão (SSR): admin vs comum

Quando o menu é renderizado no servidor conforme a sessão, o teste certo **autentica em cada papel** (via `storageState`), carrega a página e checa o que o servidor já renderizou. Boas práticas: teste **dirigido por dados** sobre os papéis e asserções que verificam tanto **presença** quanto **ausência**.

```ts
const casos = [
  { papel: "admin", menu: ["Início", "Relatórios", "Usuários", "Configurações"] },
  { papel: "comum", menu: ["Início", "Relatórios"] },
]

casos.forEach(({ papel, menu }) => {
  test(`menu do papel ${papel}`, async ({ paginaDoPapel }) => {
    const page = await paginaDoPapel(papel)            // storageState do papel
    await page.goto("/painel")
    const nav = page.getByRole("navigation", { name: "Menu lateral" })

    await expect(nav.getByRole("link")).toHaveText(menu) // conta + ordem + texto
    for (const item of ["Usuários", "Configurações"]) {
      await expect(nav.getByRole("link", { name: item })).toBeVisible({ visible: papel === "admin" })
    }
  })
})
```

`toHaveText([...])` valida quantidade, ordem e texto de uma vez; `toBeVisible({ visible: false })` prova que o usuário comum **não** vê os itens de admin.

Exemplo: [`12-menu-permissao-ssr.ts`](../examples/src/faq/12-menu-permissao-ssr.ts)

**Regra prática:** afirme o que o papel **vê** e o que ele **não vê**; nunca confie só na ausência implícita.
