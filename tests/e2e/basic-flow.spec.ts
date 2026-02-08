import { expect, test } from "@playwright/test";

test("signup -> create account -> import csv -> dashboard", async ({ page }) => {
  const random = Date.now();
  const email = `e2e-${random}@example.com`;
  const password = "Password123";

  await page.goto("/signup");
  await page.getByLabel("Nome").fill("E2E User");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByLabel("Nome do workspace").fill(`Workspace ${random}`);
  await page.getByRole("button", { name: "Criar conta" }).click();

  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.goto("/accounts");
  await page.getByLabel("Nome").fill(`Conta E2E ${random}`);
  await page.getByLabel("Saldo inicial").fill("500");
  await page.getByRole("button", { name: "Criar conta" }).click();

  await page.goto("/transactions");
  await page.locator("#importAccountId").selectOption({ index: 1 });
  await page.locator("#fileType").selectOption("CSV");
  await page.locator("#fileName").fill("e2e.csv");
  await page.locator("#content").fill(
    "date,amount,description,currency\\n2026-02-05,-39.9,Video Streaming,BRL",
  );
  await page.getByRole("button", { name: "Importar" }).click();

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});
