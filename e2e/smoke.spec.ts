import { expect, test } from "@playwright/test";

test("landing links to both modes", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: "FlyRADAR" })).toBeVisible();
  await expect(page.getByRole("link", { name: /2D-радар/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /AR-режим/ })).toBeVisible();
});

test("radar shows demo flights", async ({ page }) => {
  await page.goto("/radar");

  await expect(page.getByRole("heading", { level: 1, name: "2D-радар" })).toBeVisible();
  await expect(page.getByTestId("data-source")).toHaveText("Демо-данные");
  await expect(page.getByRole("list", { name: "Список рейсов" })).toBeVisible();
  await expect(page.getByRole("listitem").first()).toBeVisible();
});

test("ar mode offers camera and orientation controls", async ({ page }) => {
  await page.goto("/ar");

  await expect(page.getByRole("heading", { level: 1, name: "AR-режим" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Включить камеру/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Разрешить ориентацию/i })).toBeVisible();
});

test("ar radius control refetches flights for the new zone", async ({ page }) => {
  await page.goto("/ar");

  const slider = page.getByRole("slider", { name: /Радиус/ });
  await expect(slider).toHaveValue("50");

  const request = page.waitForRequest(/\/api\/flights\?.*radiusKm=120/);
  await slider.fill("120");

  await request;
  await expect(page.getByText("120 км", { exact: true })).toBeVisible();
});
