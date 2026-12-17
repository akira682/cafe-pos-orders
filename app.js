class App {
  constructor() {
    this.ui = new UIManager();
    this.orders = Store.load('cafe_orders', []).map(
      o => new Order(o.id, o.number, o.customer, o.items, o.status, o.createdAt)
    );
    this.cart = [];
    this.menu = [];
    this.activeCategory = 'all';
  }

  async init() {
    await this.loadMenuData();
    this.ui.drawCart(this.cart);
    this.updateOrdersView();
    this.bindEvents();
  }

  async loadMenuData() {
    this.ui.setApiStatus('loading');
    const result = await MenuAPI.fetchMenu();
    this.menu = result.items;
    this.ui.setApiStatus(result.source);
    this.ui.renderCategories(this.menu, this.activeCategory);
    this.updateMenuView();
  }

  updateMenuView() {
    const search = this.ui.els.menuSearch.value.trim().toLowerCase();
    const sortBy = this.ui.els.menuSort.value;

    let filtered = this.menu.filter(m => {
      const matchCat = this.activeCategory === 'all' || m.category === this.activeCategory;
      const matchSearch = m.name.toLowerCase().includes(search);
      return matchCat && matchSearch;
    });

    if (sortBy === 'price-asc') filtered.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') filtered.sort((a, b) => b.price - a.price);
    else if (sortBy === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name, 'ru'));

    this.ui.drawMenu(filtered);
  }

  updateOrdersView() {
    const query = this.ui.els.ordersSearch.value.trim().toLowerCase();
    const statusFilter = this.ui.els.ordersFilterStatus.value;
    const sortBy = this.ui.els.ordersSort.value;

    let filtered = this.orders.filter(o => {
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      const matchQuery = o.customer.toLowerCase().includes(query) || String(o.number).includes(query);
      return matchStatus && matchQuery;
    });

    if (sortBy === 'newest') filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    else if (sortBy === 'oldest') filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    else if (sortBy === 'total-desc') filtered.sort((a, b) => b.total - a.total);
    else if (sortBy === 'total-asc') filtered.sort((a, b) => a.total - b.total);

    this.ui.drawOrders(filtered, this.orders);
  }

  bindEvents() {
    const els = this.ui.els;

    els.reloadMenu.addEventListener('click', () => this.loadMenuData());

    els.categories.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      this.activeCategory = chip.dataset.cat;
      this.ui.renderCategories(this.menu, this.activeCategory);
      this.updateMenuView();
    });

    els.menuSearch.addEventListener('input', () => this.updateMenuView());
    els.menuSort.addEventListener('change', () => this.updateMenuView());

    els.menuGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-add');
      if (!btn) return;
      this.addToCart(Number(btn.dataset.id));
    });

    els.cartList.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.plus) this.updateQty(Number(btn.dataset.plus), 1);
      if (btn.dataset.minus) this.updateQty(Number(btn.dataset.minus), -1);
      if (btn.dataset.remove) this.removeFromCart(Number(btn.dataset.remove));
    });

    els.btnClear.addEventListener('click', () => {
      this.cart = [];
      this.ui.clearError();
      this.ui.drawCart(this.cart);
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
      const nextNum = this.orders.length > 0 ? Math.max(...this.orders.map(o => o.number)) + 1 : 1;
      const newOrder = new Order(Date.now().toString(), nextNum, name, this.cart.map(i => ({ ...i })));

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

    els.ordersList.addEventListener('change', (e) => {
      if (!e.target.classList.contains('order-status-select')) return;
      const order = this.orders.find(o => o.id === e.target.dataset.id);
      if (order) {
        order.status = e.target.value;
        Store.save('cafe_orders', this.orders);
        this.updateOrdersView();
      }
    });

    els.ordersList.addEventListener('click', (e) => {
      if (!e.target.classList.contains('order-delete')) return;
      this.orders = this.orders.filter(o => o.id !== e.target.dataset.id);
      Store.save('cafe_orders', this.orders);
      this.updateOrdersView();
    });

    els.cartSearch.addEventListener('input', (e) => {
      const text = e.target.value.trim().toLowerCase();
      if (!text) return this.ui.hideSearchResults();
      const found = this.menu.filter(m => m.name.toLowerCase().includes(text));
      this.ui.drawSearchResults(found);
    });

    els.searchRes.addEventListener('click', (e) => {
      const item = e.target.closest('.cb-item');
      if (!item) return;
      this.addToCart(Number(item.dataset.id));
      els.cartSearch.value = '';
      this.ui.hideSearchResults();
    });

    const modal = document.getElementById('orders-modal');
    const btnOpen = document.getElementById('open-orders');
    if (btnOpen && modal) {
      btnOpen.addEventListener('click', () => {
        modal.hidden = false;
        this.updateOrdersView();
      });
      modal.addEventListener('click', (e) => {
        if (e.target.dataset.closeModal !== undefined) modal.hidden = true;
      });
    }
  }

  addToCart(id) {
    const item = this.menu.find(m => m.id === id);
    if (!item) return;
    this.ui.clearError();
    const inCart = this.cart.find(c => c.id === id);
    if (inCart) inCart.quantity++;
    else this.cart.push({ ...item, quantity: 1 });
    this.ui.drawCart(this.cart);
  }

  updateQty(id, delta) {
    const item = this.cart.find(c => c.id === id);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) this.removeFromCart(id);
    else this.ui.drawCart(this.cart);
  }

  removeFromCart(id) {
    this.cart = this.cart.filter(c => c.id !== id);
    this.ui.drawCart(this.cart);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();
});
