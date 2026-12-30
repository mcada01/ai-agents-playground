import "dotenv/config";

export const config = {
  model: process.env.ANTHROPIC_MODEL ?? "claude-haiku-5-5",
  databaseUrl:
    process.env.DATABASE_URL ??
    "postgres://postgres:postgres@localhost:5432/ai_playground",
};
