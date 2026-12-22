import { expect, test } from "@playwright/test";

test.describe("FisikaLab Public Pages, Security Headers & Mobile 360px Audit", () => {
  test("landing page renders cleanly without horizontal overflow or console errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    // Security headers check (NFR-07)
    const headers = response?.headers() ?? {};
    expect(headers["content-security-policy"]).toContain("phet.colorado.edu");
    expect(headers["content-security-policy"]).toContain("youtube-nocookie.com");
    expect(headers["x-content-type-options"]).toBe("nosniff");

    await expect(
      page.getByRole("heading", { level: 1, name: /Usaha & Energi/i })
    ).toBeVisible();

    // Check no horizontal overflow (NFR-11: 360px to desktop)
    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(overflow).toBe(false);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("navigation across /daftar, /masuk, /privasi, and /tentang works cleanly", async ({
    page,
  }) => {
    await page.goto("/daftar");
    await expect(
      page.getByRole("heading", { name: /Buat Akun FisikaLab/i })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Lanjut dengan Google/i })
    ).toBeVisible();

    await page.goto("/masuk");
    await expect(
      page.getByRole("heading", { name: /Masuk ke FisikaLab/i })
    ).toBeVisible();

    await page.goto("/privasi");
    await expect(
      page.getByRole("heading", { name: /Kebijakan Privasi/i })
    ).toBeVisible();

    await page.goto("/tentang");
    await expect(
      page.getByRole("heading", { name: /Tentang FisikaLab/i })
    ).toBeVisible();
  });

  test("health endpoint returns valid JSON", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("status");
    expect(body).toHaveProperty("db");
  });

  test("unauthenticated API access to student & teacher routes returns 401", async ({
    request,
  }) => {
    const me = await request.get("/api/me");
    expect(me.status()).toBe(401);

    const teacher = await request.get("/api/teacher/overview");
    expect(teacher.status()).toBe(401);

    const csv = await request.get("/api/teacher/export.csv");
    expect(csv.status()).toBe(401);
  });
});
