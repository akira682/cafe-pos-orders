class App {
  constructor() {
    this.ui = new UIManager();
    this.menu = [];
    this.cart = [];
    this.orders = Store.load('cafe_orders', []).map(
      o => new Order(o.id, o.number, o.customer, o.items, o.status, o.createdAt)
    );
    this.activeCategory = 'all';
    this.init();
  }

  async init() {
    this.bindEvents();
    this.ui.drawCart(this.cart);
    this.updateOrdersView();
    await this.loadMenu();
  }

  async loadMenu() {
    this.ui.setApiStatus('loading');
    const { items, source } = await MenuAPI.fetchMenu();
    this.menu = items;
    this.ui.setApiStatus(source);
    this.ui.renderCategories(this.menu, this.activeCategory);
    this.updateMenuView();
  }

  getNextOrderNumber() {
    if (this.orders.length === 0) return 1;
    const numbers = this.orders.map(order => order.number);
    return Math.max(...numbers) + 1;
  }

  bindEvents() {
    const els = this.ui.els;

    els.reloadMenu.addEventListener('click', () => this.loadMenu());

    els.categories.addEventListener('click', e => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      this.activeCategory = btn.dataset.cat;
      this.ui.renderCategories(this.menu, this.activeCategory);
      this.updateMenuView();
    });

    els.menuSearch.addEventListener('input', () => this.updateMenuView());
    els.menuSort.addEventListener('change', () => this.updateMenuView());

    els.menuGrid.addEventListener('click', e => {
      const btn = e.target.closest('.btn-add');
      if (!btn) return;
      this.addToCart(Number(btn.dataset.id));
    });

    els.cartList.addEventListener('click', e => {
      const target = e.target.closest('button');
      if (!target) return;
      if (target.dataset.minus) this.updateQty(Number(target.dataset.minus), -1);
      if (target.dataset.plus) this.updateQty(Number(target.dataset.plus), 1);
      if (target.dataset.remove) this.removeFromCart(Number(target.dataset.remove));
    });

    els.btnClear.addEventListener('click', () => {
      this.cart = [];
      this.ui.clearError();
      this.ui.drawCart(this.cart);
    });

    els.cartSearch.addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      if (!q) return this.ui.hideSearchResults();
      const found = this.menu.filter(m => m.name.toLowerCase().includes(q));
      this.ui.drawSearchResults(found);
    });

    els.searchRes.addEventListener('click', e => {
      const item = e.target.closest('.cb-item');
      if (!item) return;
      this.addToCart(Number(item.dataset.id));
      els.cartSearch.value = '';
      this.ui.hideSearchResults();
    });

    document.addEventListener('click', e => {
      if (!e.target.closest('.combobox')) this.ui.hideSearchResults();
    });

    els.customer.addEventListener('input', () => this.ui.clearError());

    els.btnCreate.addEventListener('click', () => {
      const name = els.customer.value.trim();

      if (this.cart.length === 0) {
        return this.ui.showError('Добавьте хотя бы одно блюдо в заказ.');
      }
      if (name.length < 2) {
        return this.ui.showError('Укажите имя гостя или номер столика (от 2 символов).');
      }

      this.ui.clearError();
      const orderId = String(Date.now());
      const nextNum = this.getNextOrderNumber();
      const orderItems = structuredClone(this.cart);
      const newOrder = new Order(orderId, nextNum, name, orderItems);

      this.orders.push(newOrder);
      Store.save('cafe_orders', this.orders);

      this.cart = [];
      els.customer.value = '';
      this.ui.drawCart(this.cart);
      this.updateOrdersView();
    });

    els.ordersSearch.addEventListener('input', () => this.updateOrdersView());
    els.ordersFilterStatus.addEventListener('change', () => this.updateOrdersView());
    els.ordersSort.addEventListener('change', () => this.updateOrdersView());

    els.ordersList.addEventListener('change', e => {
      if (!e.target.classList.contains('order-status-select')) return;
      const order = this.orders.find(o => o.id === e.target.dataset.id);
      if (order) {
        order.status = e.target.value;
        Store.save('cafe_orders', this.orders);
        this.updateOrdersView();
      }
    });

    els.ordersList.addEventListener('click', e => {
      const btn = e.target.closest('.order-delete');
      if (!btn) return;
      this.orders = this.orders.filter(o => o.id !== btn.dataset.id);
      Store.save('cafe_orders', this.orders);
      this.updateOrdersView();
    });

    document.getElementById('open-orders').addEventListener('click', () => {
      this.updateOrdersView();
      document.getElementById('orders-modal').hidden = false;
    });

    document.querySelectorAll('[data-close-modal]').forEach(el => {
      el.addEventListener('click', () => {
        document.getElementById('orders-modal').hidden = true;
      });
    });
  }

  addToCart(id) {
    const dish = this.menu.find(m => m.id === id);
    if (!dish) return;

    const existing = this.cart.find(item => item.id === id);
    if (existing) {
      existing.quantity += 1;
    } else {
      this.cart.push({ ...dish, quantity: 1 });
    }

    this.ui.clearError();
    this.ui.drawCart(this.cart);
  }

  updateQty(id, delta) {
    const item = this.cart.find(i => i.id === id);
    if (!item) return;

    item.quantity += delta;
    if (item.quantity <= 0) {
      this.removeFromCart(id);
    } else {
      this.ui.drawCart(this.cart);
    }
  }

  removeFromCart(id) {
    this.cart = this.cart.filter(i => i.id !== id);
    this.ui.drawCart(this.cart);
  }

  updateMenuView() {
    const search = this.ui.els.menuSearch.value.trim().toLowerCase();
    const sortBy = this.ui.els.menuSort.value;

    const filtered = this.menu.filter(dish => {
      const matchCat = this.activeCategory === 'all' || dish.category === this.activeCategory;
      const matchSearch = dish.name.toLowerCase().includes(search);
      return matchCat && matchSearch;
    });

    const sorters = {
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      'name': (a, b) => a.name.localeCompare(b.name, 'ru')
    };

    if (sorters[sortBy]) {
      filtered.sort(sorters[sortBy]);
    }

    this.ui.drawMenu(filtered);
  }

  updateOrdersView() {
    const search = this.ui.els.ordersSearch.value.trim().toLowerCase();
    const statusFilter = this.ui.els.ordersFilterStatus.value;
    const sortBy = this.ui.els.ordersSort.value;

    const filtered = this.orders.filter(order => {
      const matchStatus = statusFilter === 'all' || order.status === statusFilter;
      const matchCustomer = order.customer.toLowerCase().includes(search);
      const matchNumber = String(order.number).includes(search);
      return matchStatus && (matchCustomer || matchNumber);
    });

    const sorters = {
      'newest': (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      'oldest': (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      'total-desc': (a, b) => b.total - a.total,
      'total-asc': (a, b) => a.total - b.total
    };

    if (sorters[sortBy]) {
      filtered.sort(sorters[sortBy]);
    }

    this.ui.drawOrders(filtered, this.orders);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});
