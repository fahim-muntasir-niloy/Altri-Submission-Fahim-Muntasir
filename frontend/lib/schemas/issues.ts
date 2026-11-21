import { z } from "zod";

// Mirror the API's Title (1-200 after trim) and Note (1-2000 after trim) types.
const title = z.string().trim().min(1, "Enter a title").max(200, "Keep it under 200 characters");

/** Select values are strings; "none" means no priority. */
export const PRIORITY_NONE = "none";

export const issueSchema = z.object({
  title,
  priority: z.string(),
});

export const solveIssueSchema = z.object({
  note: z.string().trim().min(1, "Write what the team decided").max(2000, "Keep it under 2000 characters"),
});

export const issueTodoSchema = z.object({
  title,
  ownerId: z.string().min(1, "Choose an owner"),
});

export type IssueValues = z.infer<typeof issueSchema>;
export type SolveIssueValues = z.infer<typeof solveIssueSchema>;
export type IssueTodoValues = z.infer<typeof issueTodoSchema>;

export function toPriority(value: string): number | null {
  return value === PRIORITY_NONE ? null : Number(value);
}
