# Node.js Expense Service

A small HTTP service for storing and retrieving expenses with Node.js and MongoDB. The server uses Node's built-in `http` module and Mongoose for database access.

## Requirements

- Node.js and npm
- MongoDB running locally at `mongodb://localhost:27017`

The application connects to the `expenseDB` database. Mongoose creates the `expense` collection when needed.

## Getting started

Install dependencies:

```sh
npm install
```

Start the server in watch mode:

```sh
npm run nodeserver
```

The server listens at [http://localhost:3000](http://localhost:3000).

## API

Expenses have a `name` (string) and an `amount` (number).

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/expenses` | Return all expenses |
| `GET` | `/expenses/:id` | Return the expense with the given MongoDB ID |
| `POST` | `/expenses` | Create an expense from a JSON request body |
| `PUT` | `/expenses` | Update the amount for the first expense matching the supplied name |
| `DELETE` | `/expenses/:id` | Delete the expense with the given MongoDB ID |

### Examples

Create an expense:

```sh
curl -X POST http://localhost:3000/expenses -H "Content-Type: application/json" -d "{\"name\":\"Groceries\",\"amount\":42.50}"
```

List expenses:

```sh
curl http://localhost:3000/expenses
```

Fetch one expense (replace `EXPENSE_ID` with its MongoDB ID):

```sh
curl http://localhost:3000/expenses/EXPENSE_ID
```

Update an expense by name:

```sh
curl -X PUT http://localhost:3000/expenses -H "Content-Type: application/json" -d "{\"name\":\"Groceries\",\"amount\":48}"
```

Delete an expense (replace `EXPENSE_ID` with its MongoDB ID):

```sh
curl -X DELETE http://localhost:3000/expenses/EXPENSE_ID
```

The server also handles `GET /` with a welcome page. The `/about`, `/contact`, and `/services` routes read HTML files from a `pages` directory.

## Project files

- `nodeserver.js` — HTTP server and route handlers
- `expensemodel.js` — Mongoose connection and expense schema
- `package.json` — package metadata and npm scripts
