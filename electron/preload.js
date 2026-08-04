const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
  },
  products: {
    search: (params) => ipcRenderer.invoke('products:search', params),
    getById: (id) => ipcRenderer.invoke('products:getById', id),
    create: (product) => ipcRenderer.invoke('products:create', product),
    update: (id, product) => ipcRenderer.invoke('products:update', id, product),
    delete: (id) => ipcRenderer.invoke('products:delete', id),
    bulkCreate: (products) => ipcRenderer.invoke('products:bulkCreate', products),
  },
  sets: {
    search: (params) => ipcRenderer.invoke('sets:search', params),
    getById: (id) => ipcRenderer.invoke('sets:getById', id),
    create: (set) => ipcRenderer.invoke('sets:create', set),
    update: (id, set) => ipcRenderer.invoke('sets:update', id, set),
    delete: (id) => ipcRenderer.invoke('sets:delete', id),
  },
  sales: {
    create: (sale) => ipcRenderer.invoke('sales:create', sale),
    search: (params) => ipcRenderer.invoke('sales:search', params),
    getById: (id) => ipcRenderer.invoke('sales:getById', id),
  },
  customers: {
    search: (params) => ipcRenderer.invoke('customers:search', params),
    getById: (id) => ipcRenderer.invoke('customers:getById', id),
    create: (customer) => ipcRenderer.invoke('customers:create', customer),
    update: (id, customer) => ipcRenderer.invoke('customers:update', id, customer),
  },
  purchases: {
    create: (purchase) => ipcRenderer.invoke('purchases:create', purchase),
    search: (params) => ipcRenderer.invoke('purchases:search', params),
  },
  categories: {
    all: () => ipcRenderer.invoke('categories:all'),
    create: (cat) => ipcRenderer.invoke('categories:create', cat),
  },
  boards: {
    all: () => ipcRenderer.invoke('boards:all'),
    create: (board) => ipcRenderer.invoke('boards:create', board),
  },
  publishers: {
    all: () => ipcRenderer.invoke('publishers:all'),
    create: (pub) => ipcRenderer.invoke('publishers:create', pub),
  },
  dashboard: {
    stats: () => ipcRenderer.invoke('dashboard:stats'),
  },
  reports: {
    salesByDate: (params) => ipcRenderer.invoke('reports:salesByDate', params),
    salesByCategory: (params) => ipcRenderer.invoke('reports:salesByCategory', params),
    lowStock: () => ipcRenderer.invoke('reports:lowStock'),
  },
});
