# Repository Rules

- Always start from the latest `origin/main`. On local desktop, run `git fetch origin` and `git pull --rebase origin main` before editing.
- Keep edits scoped only to files needed for the requested task to prevent merge conflicts between teammates.
- Never commit `.env`, `.env.local`, or temporary CSV/local test files. Ensure they remain in `.gitignore`.
- Always run `npm test` and `npm run build` before finishing.
- On local desktop runs, commit and push directly to `origin/main` after tests/build pass so local and GitHub stay 100% in sync.
