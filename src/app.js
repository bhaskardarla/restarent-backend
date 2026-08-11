const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const menuItems = require('../data/menu.json');

const orders = [];
let nextOrderId = 1;

const publicDir = path.join(__dirname, '..', 'public');
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8'
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';

    req.on('data', (chunk) => {
      body += chunk;
    });

    req.on('end', () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error('Invalid JSON body'));
      }
    });
  });
}


async function sendStaticFile(res, pathname) {
  const requestedPath = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.normalize(path.join(publicDir, requestedPath));

  if (!filePath.startsWith(publicDir)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return true;
  }

  try {
    const file = await fs.readFile(filePath);
    const extension = path.extname(filePath);
    res.writeHead(200, {
      'Content-Type': mimeTypes[extension] || 'application/octet-stream'
    });
    res.end(file);
    return true;
  } catch (error) {
    if (error.code !== 'ENOENT') {
      sendJson(res, 500, { error: 'Unable to load static asset' });
      return true;
    }
  }

  return false;
}

function getMenuItems(searchParams) {
  const category = searchParams.get('category');

  if (!category) {
    return menuItems;
  }

  return menuItems.filter(
    (item) => item.category.toLowerCase() === category.toLowerCase()
  );
}

function createOrder(payload) {
  const { customerName, phone, items } = payload;

  if (!customerName || !phone || !Array.isArray(items) || items.length === 0) {
    return {
      error: 'customerName, phone, and at least one order item are required'
    };
  }

  const orderItems = [];

  for (const item of items) {
    const menuItem = menuItems.find((entry) => entry.id === Number(item.menuItemId));
    const quantity = Number(item.quantity);

    if (!menuItem || !Number.isInteger(quantity) || quantity <= 0) {
      return {
        error: 'Each item must include a valid menuItemId and positive integer quantity'
      };
    }

    orderItems.push({
      menuItemId: menuItem.id,
      name: menuItem.name,
      quantity,
      unitPrice: menuItem.price,
      lineTotal: menuItem.price * quantity
    });
  }

  const total = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const order = {
    id: nextOrderId,
    customerName,
    phone,
    items: orderItems,
    total,
    status: 'received',
    createdAt: new Date().toISOString()
  };

  nextOrderId += 1;
  orders.push(order);

  return { order };
}

async function app(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const { pathname } = url;

  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  if (req.method === 'GET' && !pathname.startsWith('/api') && pathname !== '/health') {
    const wasServed = await sendStaticFile(res, pathname);
    if (wasServed) {
      return;
    }
  }

  if (req.method === 'GET' && pathname === '/health') {
    sendJson(res, 200, { status: 'ok', service: 'restaurant-backend' });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/menu') {
    const items = getMenuItems(url.searchParams);
    sendJson(res, 200, { count: items.length, items });
    return;
  }

  const menuItemMatch = pathname.match(/^\/api\/menu\/(\d+)$/);
  if (req.method === 'GET' && menuItemMatch) {
    const item = menuItems.find((entry) => entry.id === Number(menuItemMatch[1]));

    if (!item) {
      sendJson(res, 404, { error: 'Menu item not found' });
      return;
    }

    sendJson(res, 200, item);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/orders') {
    try {
      const payload = await readJsonBody(req);
      const result = createOrder(payload);

      if (result.error) {
        sendJson(res, 400, { error: result.error });
        return;
      }

      sendJson(res, 201, result.order);
    } catch (error) {
      sendJson(res, 400, { error: error.message });
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/orders') {
    sendJson(res, 200, { count: orders.length, orders });
    return;
  }

  const orderMatch = pathname.match(/^\/api\/orders\/(\d+)$/);
  if (req.method === 'GET' && orderMatch) {
    const order = orders.find((entry) => entry.id === Number(orderMatch[1]));

    if (!order) {
      sendJson(res, 404, { error: 'Order not found' });
      return;
    }

    sendJson(res, 200, order);
    return;
  }

  sendJson(res, 404, { error: 'Route not found' });
}

function createServer() {
  return http.createServer(app);
}

module.exports = { app, createServer, createOrder, getMenuItems };
