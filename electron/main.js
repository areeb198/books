const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let db;
let SQL;

const DB_PATH = path.join(app.getPath('userData'), 'kitab_wala.db');

async function initDatabase() {
  const initSqlJs = require('sql.js');
  SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run('PRAGMA foreign_keys = ON');

  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT DEFAULT 'stationery',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS publishers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact TEXT,
      phone TEXT,
      address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS boards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_type TEXT NOT NULL DEFAULT 'book',
      title TEXT NOT NULL,
      author TEXT,
      publisher TEXT,
      isbn TEXT,
      sku TEXT,
      barcode TEXT,
      board TEXT,
      class_grade TEXT,
      subject TEXT,
      edition TEXT,
      brand TEXT,
      category_id INTEGER,
      purchase_price REAL DEFAULT 0,
      sale_price REAL DEFAULT 0,
      stock INTEGER DEFAULT 0,
      min_stock INTEGER DEFAULT 5,
      unit TEXT DEFAULT 'piece',
      is_set INTEGER DEFAULT 0,
      set_id INTEGER,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS book_sets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      board TEXT,
      class_grade TEXT,
      description TEXT,
      total_individual_price REAL DEFAULT 0,
      set_price REAL DEFAULT 0,
      discount_amount REAL DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS set_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      set_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER DEFAULT 1
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      address TEXT,
      customer_type TEXT DEFAULT 'student',
      class_grade TEXT,
      board TEXT,
      credit_limit REAL DEFAULT 0,
      balance REAL DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT NOT NULL,
      customer_id INTEGER,
      subtotal REAL DEFAULT 0,
      discount REAL DEFAULT 0,
      total REAL DEFAULT 0,
      payment_method TEXT DEFAULT 'cash',
      amount_paid REAL DEFAULT 0,
      change_amount REAL DEFAULT 0,
      is_credit INTEGER DEFAULT 0,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      quantity INTEGER DEFAULT 1,
      unit_price REAL DEFAULT 0,
      discount REAL DEFAULT 0,
      total REAL DEFAULT 0,
      is_set_item INTEGER DEFAULT 0,
      set_id INTEGER
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT,
      publisher TEXT,
      supplier_name TEXT,
      total REAL DEFAULT 0,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS purchase_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      quantity INTEGER DEFAULT 0,
      unit_cost REAL DEFAULT 0,
      total REAL DEFAULT 0
    )
  `);

  // Seed default data
  const catResult = db.exec('SELECT COUNT(*) as count FROM categories');
  const catCount = catResult[0]?.values[0]?.[0] || 0;
  if (catCount === 0) {
    const defaultCategories = [
      ['School Books', 'book'], ['College Books', 'book'], ['Competition Books', 'book'],
      ['Religious Books', 'book'], ['Children Books', 'book'], ['Notebooks', 'stationery'],
      ['Pens & Pencils', 'stationery'], ['Erasers & Sharpeners', 'stationery'],
      ['Art & Craft', 'stationery'], ['Office Supplies', 'stationery'],
      ['Bags & Pouches', 'stationery'], ['Calculators', 'stationery']
    ];
    const stmt = db.prepare('INSERT INTO categories (name, type) VALUES (?, ?)');
    for (const cat of defaultCategories) {
      stmt.run(cat);
    }
    stmt.free();
  }

  const boardResult = db.exec('SELECT COUNT(*) as count FROM boards');
  const boardCount = boardResult[0]?.values[0]?.[0] || 0;
  if (boardCount === 0) {
    const defaultBoards = [
      'Punjab Board', 'Federal Board', 'Sindh Board', 'KPK Board', 'Balochistan Board',
      'Cambridge Board', 'Karachi Board', 'Lahore Board', 'Rawalpindi Board'
    ];
    const stmt = db.prepare('INSERT INTO boards (name) VALUES (?)');
    for (const board of defaultBoards) {
      stmt.run([board]);
    }
    stmt.free();
  }

  saveDatabase();
}

function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function rowsToObject(result) {
  if (!result || result.length === 0) return [];
  const columns = result[0].columns;
  return result[0].values.map(row => {
    const obj = {};
    columns.forEach((col, i) => { obj[col] = row[i]; });
    return obj;
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#0c1222',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => { mainWindow = null; });
}

// Helper to run query and return rows
function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function runQuery(sql, params = []) {
  db.run(sql, params);
  const lastId = db.exec('SELECT last_insert_rowid() as id')[0]?.values[0]?.[0];
  saveDatabase();
  return lastId;
}

// IPC Handlers
ipcMain.handle('window:minimize', () => mainWindow?.minimize());
ipcMain.handle('window:maximize', () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize();
  else mainWindow?.maximize();
});
ipcMain.handle('window:close', () => mainWindow?.close());

// Products
ipcMain.handle('products:search', (e, params) => {
  let conditions = ['is_active = 1'];
  let values = [];

  if (params.search) {
    conditions.push('(title LIKE ? OR author LIKE ? OR publisher LIKE ? OR sku LIKE ? OR barcode LIKE ? OR subject LIKE ?)');
    const s = `%${params.search}%`;
    values.push(s, s, s, s, s, s);
  }
  if (params.product_type) { conditions.push('product_type = ?'); values.push(params.product_type); }
  if (params.board) { conditions.push('board = ?'); values.push(params.board); }
  if (params.class_grade) { conditions.push('class_grade = ?'); values.push(params.class_grade); }
  if (params.subject) { conditions.push('subject = ?'); values.push(params.subject); }
  if (params.category_id) { conditions.push('category_id = ?'); values.push(params.category_id); }

  let sql = `SELECT * FROM products WHERE ${conditions.join(' AND ')} ORDER BY updated_at DESC`;
  if (params.limit) { sql += ` LIMIT ?`; values.push(params.limit); }

  return queryAll(sql, values);
});

ipcMain.handle('products:getById', (e, id) => queryOne('SELECT * FROM products WHERE id = ?', [id]));

ipcMain.handle('products:create', (e, product) => {
  const id = runQuery(`
    INSERT INTO products (product_type, title, author, publisher, isbn, sku, barcode,
      board, class_grade, subject, edition, brand, category_id, purchase_price,
      sale_price, stock, min_stock, unit)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    product.product_type, product.title, product.author || null, product.publisher || null,
    product.isbn || null, product.sku || null, product.barcode || null, product.board || null,
    product.class_grade || null, product.subject || null, product.edition || null,
    product.brand || null, product.category_id ? Number(product.category_id) : null,
    Number(product.purchase_price) || 0, Number(product.sale_price) || 0,
    Number(product.stock) || 0, Number(product.min_stock) || 5, product.unit || 'piece'
  ]);
  return { id, ...product };
});

ipcMain.handle('products:update', (e, id, product) => {
  db.run(`
    UPDATE products SET product_type=?, title=?, author=?, publisher=?, isbn=?, sku=?,
      barcode=?, board=?, class_grade=?, subject=?, edition=?, brand=?, category_id=?,
      purchase_price=?, sale_price=?, stock=?, min_stock=?, unit=?, updated_at=CURRENT_TIMESTAMP
    WHERE id=?
  `, [
    product.product_type, product.title, product.author || null, product.publisher || null,
    product.isbn || null, product.sku || null, product.barcode || null, product.board || null,
    product.class_grade || null, product.subject || null, product.edition || null,
    product.brand || null, product.category_id ? Number(product.category_id) : null,
    Number(product.purchase_price) || 0, Number(product.sale_price) || 0,
    Number(product.stock) || 0, Number(product.min_stock) || 5,
    product.unit || 'piece', id
  ]);
  saveDatabase();
  return { id, ...product };
});

ipcMain.handle('products:delete', (e, id) => {
  db.run('UPDATE products SET is_active = 0 WHERE id = ?', [id]);
  saveDatabase();
  return { success: true };
});

ipcMain.handle('products:bulkCreate', (e, products) => {
  for (const p of products) {
    db.run(`
      INSERT INTO products (product_type, title, author, publisher, isbn, sku, barcode,
        board, class_grade, subject, edition, brand, category_id, purchase_price,
        sale_price, stock, min_stock, unit)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      p.product_type, p.title, p.author || null, p.publisher || null,
      p.isbn || null, p.sku || null, p.barcode || null, p.board || null,
      p.class_grade || null, p.subject || null, p.edition || null,
      p.brand || null, p.category_id ? Number(p.category_id) : null,
      Number(p.purchase_price) || 0, Number(p.sale_price) || 0,
      Number(p.stock) || 0, Number(p.min_stock) || 5, p.unit || 'piece'
    ]);
  }
  saveDatabase();
  return { success: true, count: products.length };
});

// Book Sets
ipcMain.handle('sets:search', (e, params) => {
  let conditions = ['is_active = 1'];
  let values = [];

  if (params.search) { conditions.push('name LIKE ?'); values.push(`%${params.search}%`); }
  if (params.board) { conditions.push('board = ?'); values.push(params.board); }
  if (params.class_grade) { conditions.push('class_grade = ?'); values.push(params.class_grade); }

  return queryAll(`SELECT * FROM book_sets WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC`, values);
});

ipcMain.handle('sets:getById', (e, id) => {
  const set = queryOne('SELECT * FROM book_sets WHERE id = ?', [id]);
  if (set) {
    set.items = queryAll(`
      SELECT si.*, p.title, p.sale_price, p.stock, p.sku
      FROM set_items si JOIN products p ON si.product_id = p.id WHERE si.set_id = ?
    `, [id]);
  }
  return set;
});

ipcMain.handle('sets:create', (e, set) => {
  const setId = runQuery(`
    INSERT INTO book_sets (name, board, class_grade, description, total_individual_price, set_price, discount_amount)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [set.name, set.board || null, set.class_grade || null, set.description || null,
    Number(set.total_individual_price) || 0, Number(set.set_price) || 0, Number(set.discount_amount) || 0
  ]);

  for (const item of set.items) {
    db.run('INSERT INTO set_items (set_id, product_id, quantity) VALUES (?, ?, ?)',
      [setId, item.product_id, item.quantity || 1]);
  }
  saveDatabase();
  return { id: setId, ...set };
});

ipcMain.handle('sets:update', (e, id, set) => {
  db.run(`
    UPDATE book_sets SET name=?, board=?, class_grade=?, description=?,
      total_individual_price=?, set_price=?, discount_amount=? WHERE id=?
  `, [set.name, set.board || null, set.class_grade || null, set.description || null,
    Number(set.total_individual_price) || 0, Number(set.set_price) || 0, Number(set.discount_amount) || 0, id
  ]);

  db.run('DELETE FROM set_items WHERE set_id = ?', [id]);
  for (const item of set.items) {
    db.run('INSERT INTO set_items (set_id, product_id, quantity) VALUES (?, ?, ?)',
      [id, item.product_id, item.quantity || 1]);
  }
  saveDatabase();
  return { id, ...set };
});

ipcMain.handle('sets:delete', (e, id) => {
  db.run('UPDATE book_sets SET is_active = 0 WHERE id = ?', [id]);
  saveDatabase();
  return { success: true };
});

// Sales
ipcMain.handle('sales:create', (e, sale) => {
  const invoiceNumber = 'INV-' + Date.now().toString(36).toUpperCase();
  const saleId = runQuery(`
    INSERT INTO sales (invoice_number, customer_id, subtotal, discount, total,
      payment_method, amount_paid, change_amount, is_credit, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [invoiceNumber, sale.customer_id || null, Number(sale.subtotal) || 0,
    Number(sale.discount) || 0, Number(sale.total) || 0,
    sale.payment_method || 'cash', Number(sale.amount_paid) || 0,
    Number(sale.change_amount) || 0, sale.is_credit ? 1 : 0, sale.notes || null
  ]);

  for (const item of sale.items) {
    db.run(`
      INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, discount, total, is_set_item, set_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [saleId, item.product_id || null, item.product_name, item.quantity || 1,
      Number(item.unit_price) || 0, Number(item.discount) || 0, Number(item.total) || 0,
      item.is_set_item || 0, item.set_id || null
    ]);
    if (item.product_id) {
      db.run('UPDATE products SET stock = stock - ? WHERE id = ?', [item.quantity || 1, item.product_id]);
    }
  }

  if (sale.customer_id && sale.is_credit) {
    db.run('UPDATE customers SET balance = balance + ? WHERE id = ?',
      [Number(sale.total) - Number(sale.amount_paid), sale.customer_id]);
  }

  saveDatabase();
  return { id: saleId, invoice_number: invoiceNumber };
});

ipcMain.handle('sales:search', (e, params) => {
  let conditions = [];
  let values = [];

  if (params.search) {
    conditions.push('(s.invoice_number LIKE ? OR c.name LIKE ?)');
    values.push(`%${params.search}%`, `%${params.search}%`);
  }
  if (params.from_date) { conditions.push('s.created_at >= ?'); values.push(params.from_date); }
  if (params.to_date) { conditions.push('s.created_at <= ?'); values.push(params.to_date + ' 23:59:59'); }
  if (params.payment_method) { conditions.push('s.payment_method = ?'); values.push(params.payment_method); }

  const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
  let sql = `SELECT s.*, c.name as customer_name FROM sales s LEFT JOIN customers c ON s.customer_id = c.id ${where} ORDER BY s.created_at DESC`;
  if (params.limit) { sql += ` LIMIT ?`; values.push(params.limit); }

  return queryAll(sql, values);
});

ipcMain.handle('sales:getById', (e, id) => {
  const sale = queryOne('SELECT s.*, c.name as customer_name FROM sales s LEFT JOIN customers c ON s.customer_id = c.id WHERE s.id = ?', [id]);
  if (sale) sale.items = queryAll('SELECT * FROM sale_items WHERE sale_id = ?', [id]);
  return sale;
});

// Customers
ipcMain.handle('customers:search', (e, params) => {
  let conditions = ['is_active = 1'];
  let values = [];

  if (params.search) {
    conditions.push('(name LIKE ? OR phone LIKE ?)');
    values.push(`%${params.search}%`, `%${params.search}%`);
  }
  if (params.customer_type) { conditions.push('customer_type = ?'); values.push(params.customer_type); }

  let sql = `SELECT * FROM customers WHERE ${conditions.join(' AND ')} ORDER BY name ASC`;
  if (params.limit) { sql += ` LIMIT ?`; values.push(params.limit); }

  return queryAll(sql, values);
});

ipcMain.handle('customers:getById', (e, id) => queryOne('SELECT * FROM customers WHERE id = ?', [id]));

ipcMain.handle('customers:create', (e, customer) => {
  const id = runQuery(`
    INSERT INTO customers (name, phone, email, address, customer_type, class_grade, board, credit_limit)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [customer.name, customer.phone || null, customer.email || null, customer.address || null,
    customer.customer_type || 'student', customer.class_grade || null, customer.board || null,
    Number(customer.credit_limit) || 0
  ]);
  return { id, ...customer };
});

ipcMain.handle('customers:update', (e, id, customer) => {
  db.run(`
    UPDATE customers SET name=?, phone=?, email=?, address=?, customer_type=?,
      class_grade=?, board=?, credit_limit=? WHERE id=?
  `, [customer.name, customer.phone || null, customer.email || null, customer.address || null,
    customer.customer_type || 'student', customer.class_grade || null, customer.board || null,
    Number(customer.credit_limit) || 0, id
  ]);
  saveDatabase();
  return { id, ...customer };
});

// Purchases
ipcMain.handle('purchases:create', (e, purchase) => {
  const purchaseId = runQuery(`
    INSERT INTO purchases (invoice_number, publisher, supplier_name, total, notes)
    VALUES (?, ?, ?, ?, ?)
  `, [purchase.invoice_number || null, purchase.publisher || null, purchase.supplier_name || null,
    Number(purchase.total) || 0, purchase.notes || null
  ]);

  for (const item of purchase.items) {
    db.run('INSERT INTO purchase_items (purchase_id, product_id, product_name, quantity, unit_cost, total) VALUES (?, ?, ?, ?, ?, ?)',
      [purchaseId, item.product_id || null, item.product_name, item.quantity || 0,
        Number(item.unit_cost) || 0, Number(item.total) || 0
      ]);
    if (item.product_id) {
      db.run('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity || 0, item.product_id]);
    }
  }
  saveDatabase();
  return { id: purchaseId };
});

ipcMain.handle('purchases:search', (e, params) => {
  let conditions = [];
  let values = [];

  if (params.search) {
    conditions.push('(invoice_number LIKE ? OR publisher LIKE ? OR supplier_name LIKE ?)');
    const s = `%${params.search}%`;
    values.push(s, s, s);
  }
  if (params.from_date) { conditions.push('created_at >= ?'); values.push(params.from_date); }
  if (params.to_date) { conditions.push('created_at <= ?'); values.push(params.to_date + ' 23:59:59'); }

  const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
  let sql = `SELECT * FROM purchases ${where} ORDER BY created_at DESC`;
  if (params.limit) { sql += ` LIMIT ?`; values.push(params.limit); }

  return queryAll(sql, values);
});

// Categories
ipcMain.handle('categories:all', () => queryAll('SELECT * FROM categories ORDER BY name'));
ipcMain.handle('categories:create', (e, cat) => {
  const id = runQuery('INSERT INTO categories (name, type) VALUES (?, ?)', [cat.name, cat.type || 'stationery']);
  return { id, ...cat };
});

// Boards
ipcMain.handle('boards:all', () => queryAll('SELECT * FROM boards ORDER BY name'));
ipcMain.handle('boards:create', (e, board) => {
  const id = runQuery('INSERT INTO boards (name) VALUES (?)', [board.name]);
  return { id, ...board };
});

// Publishers
ipcMain.handle('publishers:all', () => queryAll('SELECT * FROM publishers ORDER BY name'));
ipcMain.handle('publishers:create', (e, pub) => {
  const id = runQuery('INSERT INTO publishers (name, contact, phone, address) VALUES (?, ?, ?, ?)',
    [pub.name, pub.contact || null, pub.phone || null, pub.address || null]);
  return { id, ...pub };
});

// Dashboard
ipcMain.handle('dashboard:stats', () => {
  const today = new Date().toISOString().split('T')[0];
  const totalProducts = queryOne('SELECT COUNT(*) as count FROM products WHERE is_active = 1')?.count || 0;
  const totalStock = queryOne('SELECT COALESCE(SUM(stock), 0) as total FROM products WHERE is_active = 1')?.total || 0;
  const lowStock = queryOne('SELECT COUNT(*) as count FROM products WHERE is_active = 1 AND stock <= min_stock')?.count || 0;
  const todaySales = queryOne("SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as total FROM sales WHERE created_at >= ?", [today]);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  const monthSales = queryOne("SELECT COALESCE(SUM(total), 0) as total FROM sales WHERE created_at >= ?", [monthStart]);
  const totalCustomers = queryOne('SELECT COUNT(*) as count FROM customers WHERE is_active = 1')?.count || 0;
  const pendingCredits = queryOne('SELECT COALESCE(SUM(balance), 0) as total FROM customers WHERE balance > 0')?.total || 0;
  const recentSales = queryAll('SELECT s.*, c.name as customer_name FROM sales s LEFT JOIN customers c ON s.customer_id = c.id ORDER BY s.created_at DESC LIMIT 5');
  const topProducts = queryAll(`
    SELECT si.product_name, SUM(si.quantity) as total_qty, SUM(si.total) as total_amount
    FROM sale_items si JOIN sales s ON si.sale_id = s.id
    WHERE s.created_at >= date('now', '-30 days')
    GROUP BY si.product_name ORDER BY total_qty DESC LIMIT 10
  `);

  return {
    totalProducts, totalStock, lowStock,
    todaySalesCount: todaySales?.count || 0, todaySalesTotal: todaySales?.total || 0,
    monthSalesTotal: monthSales?.total || 0,
    totalCustomers, pendingCredits, recentSales, topProducts
  };
});

// Reports
ipcMain.handle('reports:salesByDate', (e, params) => {
  return queryAll(`
    SELECT date(created_at) as date, COUNT(*) as count, SUM(total) as total
    FROM sales WHERE created_at >= ? AND created_at <= ?
    GROUP BY date(created_at) ORDER BY date DESC
  `, [params.from_date, params.to_date + ' 23:59:59']);
});

ipcMain.handle('reports:salesByCategory', (e, params) => {
  return queryAll(`
    SELECT p.category_id, c.name as category_name, COUNT(*) as count, SUM(si.total) as total
    FROM sale_items si
    JOIN products p ON si.product_id = p.id
    JOIN categories c ON p.category_id = c.id
    JOIN sales s ON si.sale_id = s.id
    WHERE s.created_at >= ? AND s.created_at <= ?
    GROUP BY p.category_id ORDER BY total DESC
  `, [params.from_date, params.to_date + ' 23:59:59']);
});

ipcMain.handle('reports:lowStock', () => {
  return queryAll(`
    SELECT p.*, c.name as category_name FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.is_active = 1 AND p.stock <= p.min_stock
    ORDER BY p.stock ASC
  `);
});

app.whenReady().then(async () => {
  await initDatabase();
  createWindow();
});

app.on('window-all-closed', () => {
  if (db) { saveDatabase(); db.close(); }
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
