class UIManager {
  constructor() {
    this.els = {
      apiStatus: document.getElementById('api-status'),
      reloadMenu: document.getElementById('reload-menu'),
      menuGrid: document.getElementById('menu-grid'),
      categories: document.getElementById('categories'),
      menuSearch: document.getElementById('menu-search'),
      menuSort: document.getElementById('menu-sort'),
      cartList: document.getElementById('cart-list'),
      cartTotal: document.getElementById('cart-total'),
      customer: document.getElementById('customer-name'),
      formError: document.getElementById('form-error'),
      btnCreate: document.getElementById('create-order'),
      btnClear: document.getElementById('clear-cart'),
      ordersList: document.getElementById('orders-list'),
      ordersSearch: document.getElementById('orders-search'),
      ordersFilterStatus: document.getElementById('orders-filter-status'),
      ordersSort: document.getElementById('orders-sort'),
      cartSearch: document.getElementById('cart-search'),
      searchRes: document.getElementById('cart-search-results'),
      ordersCount: document.getElementById('orders-count'),
      stats: document.getElementById('stats')
    };
  }

  setApiStatus(source) {
    const states = {
      api: { text: 'API: TheMealDB подключено', className: 'api-badge-ok' },
      loading: { text: 'Загрузка меню по API…', className: '' },
      fallback: { text: 'Резервное меню (офлайн)', className: 'api-badge-fallback' }
    };

    const current = states[source] || states.fallback;
    this.els.apiStatus.textContent = current.text;
    this.els.apiStatus.className = current.className;
  }

  renderCategories(menu, activeCategory = 'all') {
    const categories = ['all', ...new Set(menu.map(item => item.category))];
    this.els.categories.innerHTML = '';

    for (const cat of categories) {
      const btn = document.createElement('button');
      btn.className = cat === activeCategory ? 'chip is-active' : 'chip';
      btn.dataset.cat = cat;
      btn.textContent = cat === 'all' ? 'Все' : cat;
      this.els.categories.appendChild(btn);
    }
  }

  createDishCard(item, template) {
    const card = template.content.cloneNode(true);
    card.querySelector('.dish-name').textContent = item.name;
    card.querySelector('.dish-cat').textContent = item.category;
    card.querySelector('.dish-price').textContent = `${item.price} ₽`;
    card.querySelector('.btn-add').dataset.id = item.id;
    return card;
  }

  drawMenu(menu) {
    this.els.menuGrid.innerHTML = '';

    if (menu.length === 0) {
      this.els.menuGrid.innerHTML = '<div class="menu-empty">Блюда не найдены</div>';
      return;
    }

    const template = document.getElementById('tpl-dish');
    for (const item of menu) {
      this.els.menuGrid.appendChild(this.createDishCard(item, template));
    }
  }

  createCartRow(item, template) {
    const row = template.content.cloneNode(true);
    const lineSum = item.price * item.quantity;

    row.querySelector('.cart-item-name').textContent = item.name;
    row.querySelector('.cart-item-meta').textContent = `${item.price} ₽ × ${item.quantity} = ${lineSum} ₽`;
    row.querySelector('.qty-val').textContent = item.quantity;

    row.querySelector('[data-action="minus"]').dataset.minus = item.id;
    row.querySelector('[data-action="plus"]').dataset.plus = item.id;
    row.querySelector('[data-action="remove"]').dataset.remove = item.id;
    return row;
  }

  drawCart(cart) {
    this.els.cartList.innerHTML = '';

    if (cart.length === 0) {
      this.els.cartList.innerHTML = '<div class="cart-empty">Заказ пуст.<br>Добавьте блюда из меню или через поиск.</div>';
      this.els.cartTotal.textContent = '0 ₽';
      return;
    }

    const template = document.getElementById('tpl-cart-item');
    let total = 0;

    for (const item of cart) {
      total += item.price * item.quantity;
      this.els.cartList.appendChild(this.createCartRow(item, template));
    }

    this.els.cartTotal.textContent = `${total} ₽`;
  }

  createOrderCard(order, template) {
    const card = template.content.cloneNode(true);
    const timeStr = new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const summary = order.items.map(i => `${i.name} ×${i.quantity}`).join(', ');
    const itemsCount = order.items.reduce((sum, i) => sum + i.quantity, 0);

    card.querySelector('.order-num').textContent = `Заказ №${order.number}`;
    card.querySelector('.order-meta').textContent = `${order.customer} · ${timeStr}`;
    card.querySelector('.order-items-detail').textContent = `Состав: ${summary}`;
    card.querySelector('.order-items-count').textContent = `Позиций: ${itemsCount}`;
    card.querySelector('.order-total').textContent = `${order.total} ₽`;

    const badge = card.querySelector('.status');
    badge.textContent = Order.statuses[order.status] || order.status;
    badge.className = `status status-${order.status}`;

    const select = card.querySelector('.order-status-select');
    select.dataset.id = order.id;

    for (const [key, label] of Object.entries(Order.statuses)) {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = label;
      option.selected = key === order.status;
      select.appendChild(option);
    }

    card.querySelector('.order-delete').dataset.id = order.id;
    return card;
  }

  drawOrders(visibleOrders, allOrders) {
    this.els.ordersList.innerHTML = '';

    if (visibleOrders.length === 0) {
      this.els.ordersList.innerHTML = '<div class="orders-empty">Заказы не найдены</div>';
    } else {
      const template = document.getElementById('tpl-order');
      for (const order of visibleOrders) {
        this.els.ordersList.appendChild(this.createOrderCard(order, template));
      }
    }

    this.els.ordersCount.textContent = allOrders.length;
    const dayTotal = allOrders.reduce((sum, o) => sum + o.total, 0);
    this.els.stats.innerHTML = `<span class="stat"><b>${allOrders.length}</b> заказов</span><span class="stat"><b>${dayTotal} ₽</b> выручка</span>`;
  }

  drawSearchResults(found) {
    this.els.searchRes.innerHTML = '';

    if (found.length === 0) {
      this.els.searchRes.innerHTML = '<div class="cb-empty">Ничего не найдено</div>';
    } else {
      for (const item of found) {
        const row = document.createElement('div');
        row.className = 'cb-item';
        row.dataset.id = item.id;
        row.innerHTML = `<div><div class="ci-name">${item.name}</div><div class="ci-meta">${item.category}</div></div><div class="ci-price">${item.price} ₽</div>`;
        this.els.searchRes.appendChild(row);
      }
    }

    this.els.searchRes.hidden = false;
  }

  hideSearchResults() {
    this.els.searchRes.hidden = true;
  }

  showError(msg) {
    this.els.formError.textContent = msg;
    this.els.formError.hidden = false;
  }

  clearError() {
    this.els.formError.textContent = '';
    this.els.formError.hidden = true;
  }
}
