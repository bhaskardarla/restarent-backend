# Restaurant Backend

Node.js backend API for a restaurant application.

## Features

- Browser UI for viewing the menu and placing an order
- Health check endpoint
- Menu listing with optional category filtering
- Menu item details
- In-memory order creation and order lookup
- Request validation for orders

## Requirements

- Node.js 20 or newer

## Setup

```bash
npm install
```

No external runtime dependencies are required.

## Run

```bash
npm start
```

The app starts on `http://localhost:3000` by default. Open that URL in a browser to view the UI. Set `PORT` to use a different port.

## Development

```bash
npm run dev
```

## Tests

```bash
npm test
```

## UI

Open `http://localhost:3000` after starting the server. The UI loads menu items from `GET /api/menu`, lets users add dishes to a cart, and submits orders to `POST /api/orders`.

## API Endpoints

### `GET /health`

Returns API health status.

### `GET /api/menu`

Returns all menu items. Use `?category=Rice` to filter by category.

### `GET /api/menu/:id`

Returns one menu item by id.

### `POST /api/orders`

Creates an order.

Example body:

```json
{
  "customerName": "Ravi",
  "phone": "9999999999",
  "items": [
    {
      "menuItemId": 1,
      "quantity": 2
    }
  ]
}
```

### `GET /api/orders`

Returns all orders created since the server started.

### `GET /api/orders/:id`

Returns one order by id.
