import { expect, test } from "@playwright/test";

test.describe("AURELIA End-to-End Guest Journey", () => {
  test("homepage renders hero and navigates to rooms and booking", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("AURELIA");
    await expect(page.getByRole("link", { name: /Book Now/i })).toBeVisible();

    await page.goto("/rooms");
    await expect(page.getByRole("heading", { name: /Rooms & Suites/i })).toBeVisible();
    await expect(page.getByText("Deluxe King Room")).toBeVisible();

    await page.goto("/rooms/executive-suite");
    await expect(page.getByRole("heading", { name: /Executive Suite/i })).toBeVisible();
  });

  test("complete pay-at-hotel booking flow", async ({ page }) => {
    await page.goto("/booking?room=deluxe-king-room");
    await expect(page.getByText(/Select Stay Parameters/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Continue to Guest Details/i })).toBeEnabled();

    await page.getByRole("button", { name: /Continue to Guest Details/i }).click();
    await page.fill("#full_name", "E2E Guest");
    await page.fill("#email", "e2e@aurelia.hotel");
    await page.fill("#phone", "+41 44 555 0188");
    await page.fill("#country", "Switzerland");

    await page.getByRole("button", { name: /Review Reservation/i }).click();
    await page.getByRole("button", { name: /Confirm Reservation/i }).click();

    await page.waitForURL(/\/booking\/confirmation\/AUR-/);
    await expect(page.getByText(/YOUR STAY IS CONFIRMED/i)).toBeVisible();
  });
});
