# Budget Tracker

Budget Tracker is a simple and user-friendly website that I developed to help users manage their daily finances, track their income and expenses, and monitor their spending habits.

I wanted to create a minimalist and visually pleasing website that makes managing money easier without overwhelming users with complicated features.

**Live Website:** https://budget-tracker-sable-three.vercel.app/

## Features

- **Dashboard** – Displays the total balance, income, expenses, monthly budget, and recent transactions.
- **Dynamic Greeting** – Automatically changes depending on the time of day.
- **Transaction Management** – Allows users to add, edit, delete, search, and filter transactions.
- **Monthly Budget** – Allows users to set a monthly spending limit and monitor their remaining budget.
- **Financial Reports** – Provides graphs and summaries of income, expenses, spending categories, and daily spending.
- **Local Storage** – Automatically saves transactions and budgets in the user's browser.
- **Input Validation** – Prevents invalid or incomplete transaction entries.
- **Responsive Design** – Adapts to different screen sizes for desktop and mobile users.

## Technologies Used

- **HTML5** – For the structure and content of the website.
- **CSS3** – For the design, layout, styling, and responsiveness.
- **JavaScript** – For calculations, interactive features, graphs, and transaction management.
- **localStorage** – For saving user data directly in the browser.
- **Vercel** – For hosting the website online.

## How It Works

Users can record their income and expenses by entering a description, amount, category, and date. The website automatically calculates and updates their financial information whenever a transaction is added, edited, or deleted.

The website uses the following basic calculations:

- Total Income = Sum of all income transactions
- Total Expenses = Sum of all expense transactions
- Balance = Total Income − Total Expenses
- Remaining Budget = Monthly Budget − Monthly Expenses

The Reports section provides graphs that help users visualize their expenses, compare their income and expenses, and understand their spending habits over time.

I used localStorage to save transactions and budgets directly in the browser without requiring a database. This allows users to access their saved records even after refreshing or reopening the website in the same browser.

Since the data is stored locally, records are not synchronized across devices and may be lost when browser storage is cleared.

## How to Run

1. Download or clone this repository.
2. Open the project folder.
3. Open `index.html` using a modern web browser.

The website can run offline and does not require any installation, external libraries, database, or development server.

Users can also access the website online through the live website link provided above.

## Credits and Acknowledgments

I used ChatGPT and AI assistance throughout the development of this project to help me understand programming concepts, learn how different parts of the code work, refine the website's design, assist with coding and debugging, prepare documentation, and deploy the website online.

The website uses system fonts, CSS styling, and inline SVG graphics without relying on external libraries or frameworks.
