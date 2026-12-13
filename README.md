# Budget Tracker

A simple, offline budget and expense tracker for recording income and expenses in Philippine pesos.

## How to run

Keep `index.html`, `styles.css`, and `script.js` together, with the favicon at `images/favicon.svg`. Open `index.html` in a modern browser. Direct opening works offline and requires no installation or server.

## Deploy to Vercel

1. Once the repository has been reviewed and approved for publication, import it as a new project in the Vercel dashboard.
2. Keep the project root at the repository root. The included `vercel.json` selects **Other**, skips the build, and serves the root directory. Leave the install command at its default. The project needs no packages or environment variables. [Vercel build settings](https://vercel.com/docs/builds/configure-a-build#skip-build-step)
3. On the deployed URL, open the site in a fresh browser profile and verify that the dashboard starts empty. Add a test transaction in that profile and reload the page to check that it is saved. Open Reports to check that the charts load and respond to the month selector.

The public repository contains the app files, this README, and the Git and Vercel configuration. The assignment PDF, prototype, and implementation notes are local references. The [Vercel allowlist](https://vercel.com/docs/deployments/vercel-ignore#allowlist) limits deployment to the app files and `vercel.json`. If you add a local asset later, add an allowlist entry for it in `.vercelignore`.

## Browser storage

- New browser profiles start with an empty dashboard. Transactions and budgets stay in `localStorage` for that browser profile and site origin. The app does not send records to Vercel or sync them between browsers or devices.
- An offline copy, a Vercel preview URL, and a production or custom domain generally use separate storage. Records entered in one do not automatically transfer to another. Storage for files opened directly varies by browser and may also change if the files are moved.
- Clearing site data erases saved records. Private browsing storage is typically removed when the private session ends. If the browser blocks storage, the app displays an error. It has no built-in backup or recovery.

## Features

- Dashboard with all-time balance, income, and expenses, plus a greeting that follows your device clock and updates each minute.
- Add, edit, and delete transactions; search descriptions and filter by category or type.
- Set a spending limit per month and see remaining or excess spending. The dashboard shows the current local month.
- Current-month category chart and a report for any selected month and year. Reports show monthly income, expenses, net savings, and the budget remaining or overspent when a limit is set.
- Reports compare income and expenses across six months and show spending categories and the running expense total for every day of the selected month. Expand the chart tables to read exact peso amounts.
- Input validation, responsive layouts, keyboard-accessible controls, and local persistence.

Amounts are calculated in integer centavos. The app starts without sample transactions. The maximum amount per transaction or budget is ₱1,000,000,000.00.

## Suggested demo

1. Add an income and an expense, then show the updated dashboard and chart.
2. Search or filter the history, edit a transaction, and set a monthly budget.
3. Change the month in Reports, open the daily figures, and explain how the running total adds each day's expenses in centavos. Days without expenses carry the previous total forward.

## Credits and academic integrity

The layout, colors, moon, ribbon, waves, and inline SVG icons are based on the provided `budget-tracker.html` prototype. System fonts are used; no external libraries, images, or fonts are required. OpenAI Codex assisted with implementation, testing, and documentation. Review and understand the code before submitting or presenting it.

## Submission

Create a folder named `LastName_FirstName_Project` using your own name, place the required application files and this README inside, and test `index.html` from that folder. Zip the folder as required by the assignment. The supplied prototype and assignment PDF are reference materials; retain them separately unless your instructor requests them.
