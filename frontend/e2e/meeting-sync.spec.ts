import { expect, test, type APIRequestContext, type Browser, type Page } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000";
const TEAM = "team_lead";
const FACILITATOR = { id: "u1", name: "Avery Admin" };
const MEMBER = { id: "u2", name: "Blake Brooks" };
// The brief asks for changes to reach everyone "within about a second".
const SYNC = { timeout: 2_000 };

async function apiToken(request: APIRequestContext, userId: string): Promise<string> {
  const response = await request.post(`${API_URL}/auth/login`, { data: { user_id: userId } });
  expect(response.ok()).toBeTruthy();
  return ((await response.json()) as { token: string }).token;
}

/**
 * Ends a meeting left running by a run that died midway, so the test doesn't need a reseed.
 * Only the facilitator can end a meeting, and the seeded sign-in is by user id.
 */
async function endRunningMeeting(request: APIRequestContext): Promise<void> {
  const admin = await apiToken(request, FACILITATOR.id);
  const active = await request.get(`${API_URL}/teams/${TEAM}/meetings/active`, {
    headers: { Authorization: `Bearer ${admin}` },
  });
  if (active.status() === 404) return;
  const meeting = (await active.json()) as { id: string; facilitator: { id: string } };
  const facilitator = await apiToken(request, meeting.facilitator.id);
  const ended = await request.post(`${API_URL}/teams/${TEAM}/meetings/${meeting.id}/end`, {
    headers: { Authorization: `Bearer ${facilitator}` },
  });
  expect(ended.ok()).toBeTruthy();
}

/** A separate browser context per person: own storage, own sign-in, own socket. */
async function signedIn(browser: Browser, name: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/login");
  await page.getByRole("combobox", { name: "Continue as" }).click();
  await page.getByRole("option", { name: new RegExp(name) }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/teams\//);
  return page;
}

const sectionHeading = (page: Page) => page.getByRole("heading", { level: 1 });

test("the facilitator runs the meeting and a second browser follows", async ({ browser, request }) => {
  await endRunningMeeting(request);
  const facilitator = await signedIn(browser, FACILITATOR.name);
  const member = await signedIn(browser, MEMBER.name);

  await test.step("facilitator starts the meeting", async () => {
    await facilitator.goto(`/teams/${TEAM}/meeting`);
    await facilitator.getByRole("button", { name: "Start meeting" }).click();
    await expect(facilitator).toHaveURL(/\/meetings\/mt_/);
    await expect(sectionHeading(facilitator)).toHaveText("Scorecard");
  });

  await test.step("member joins the same meeting", async () => {
    await member.goto(`/teams/${TEAM}/meeting`);
    await expect(member).toHaveURL(facilitator.url());
    await expect(sectionHeading(member)).toHaveText("Scorecard");
    await expect(member.getByText(`Facilitated by ${FACILITATOR.name}`)).toBeVisible();
    await expect(facilitator.getByText("2 attending")).toBeVisible(SYNC);
  });

  await test.step("member follows the facilitator to IDS", async () => {
    await facilitator.getByRole("button", { name: "Next: IDS" }).click();
    await expect(sectionHeading(member)).toHaveText("IDS", SYNC);
  });

  await test.step("member follows the facilitator to Conclude", async () => {
    await facilitator.getByRole("button", { name: "Next: Conclude" }).click();
    await expect(sectionHeading(member)).toHaveText("Conclude", SYNC);
  });

  await test.step("End asks everyone for stars", async () => {
    await facilitator.getByRole("button", { name: "End meeting" }).click();
    const ask = member.getByRole("dialog", { name: "Rate this meeting" });
    await expect(ask).toBeVisible(SYNC);
    await ask.getByRole("radio", { name: "8 of 10" }).click();

    const confirm = facilitator.getByRole("dialog", { name: "Rate, then end the meeting" });
    await expect(confirm.getByText("1 of 2 rated")).toBeVisible(SYNC);
    await confirm.getByRole("radio", { name: "9 of 10" }).click();
    await expect(confirm.getByText("2 of 2 rated")).toBeVisible();
    await confirm.getByRole("button", { name: "End meeting" }).click();
  });

  await test.step("both browsers show the summary", async () => {
    for (const page of [facilitator, member]) {
      await expect(page.getByRole("heading", { name: "Meeting summary" })).toBeVisible(SYNC);
      await expect(page.getByText("8.5", { exact: true })).toBeVisible();
    }
  });
});
