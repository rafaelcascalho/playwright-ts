import dotenv from "dotenv"

// carrega o arquivo do cenário atual e cai no .env padrão como fallback
// rode local:  APP_ENV=local npx playwright test
// rode na CI:  APP_ENV=ci    npx playwright test
const cenario = process.env.APP_ENV ?? "local"
dotenv.config({ path: `.env.${cenario}` }) // ex.: .env.local, .env.ci
dotenv.config() // .env padrão — não sobrescreve o que já foi carregado

// lê e valida cada variável uma única vez → src/config/env.ts
function obrigatoria(nome: string): string {
  const valor = process.env[nome]
  if (!valor) {
    throw new Error(`Variável de ambiente faltando: ${nome}`)
  }

  return valor
}

export const env = {
  baseURL: obrigatoria("BASE_URL"),
  usuario: obrigatoria("USUARIO"),
  senha: obrigatoria("SENHA"),
} as const
