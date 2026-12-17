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
    if (source === 'api') {
      this.els.apiStatus.textContent = 'API: menu.json подключено';
      this.els.apiStatus.className = 'api-badge-ok';
    } else if (source === 'loading') {
      this.els.apiStatus.textContent = 'Загрузка меню по API…';
      this.els.apiStatus.className = '';
    } else {
      this.els.apiStatus.textContent = 'Резервное меню (офлайн)';
      this.els.apiStatus.className = 'api-badge-fallback';
    }
  }

  renderCategories(menu, activeCategory = 'all') {
    const cats = ['all', ...new Set(menu.map(m => m.category))];
    this.els.categories.innerHTML = cats.map(c =>
      `<button class="chip ${c === activeCategory ? 'is-active' : ''}" data-cat="${c}">${c === 'all' ? 'Все' : c}</button>`
    ).join('');
  }

  drawMenu(menu) {
    const template = document.getElementById('tpl-dish');
    this.els.menuGrid.innerHTML = '';

    if (menu.length === 0) {
      this.els.menuGrid.innerHTML = '<div class="menu-empty">Блюда не найдены</div>';
      return;
    }

    menu.forEach(item => {
      const clone = template.content.cloneNode(true);
      clone.querySelector('.dish-name').textContent = item.name;
      clone.querySelector('.dish-cat').textContent = item.category;
      clone.querySelector('.dish-price').textContent = `${item.price} ₽`;
      clone.querySelector('.btn-add').dataset.id = item.id;
      this.els.menuGrid.appendChild(clone);
    });
  }

  drawCart(cart) {
    const template = document.getElementById('tpl-cart-item');
    this.els.cartList.innerHTML = '';

    if (cart.length === 0) {
      this.els.cartList.innerHTML = '<div class="cart-empty">Заказ пуст.<br>Добавьте блюда из меню или через поиск.</div>';
      this.els.cartTotal.textContent = '0 ₽';
      return;
    }

    let total = 0;
    cart.forEach(item => {
      total += item.price * item.quantity;
      const clone = template.content.cloneNode(true);
      clone.querySelector('.cart-item-name').textContent = item.name;
      clone.querySelector('.cart-item-meta').textContent = `${item.price} ₽ × ${item.quantity} = ${item.price * item.quantity} ₽`;
      clone.querySelector('.qty-val').textContent = item.quantity;

      clone.querySelector('[data-action="minus"]').dataset.minus = item.id;
      clone.querySelector('[data-action="plus"]').dataset.plus = item.id;
      clone.querySelector('[data-action="remove"]').dataset.remove = item.id;
      this.els.cartList.appendChild(clone);
    });

    this.els.cartTotal.textContent = `${total} ₽`;
  }

  drawOrders(visibleOrders, allOrders) {
    const template = document.getElementById('tpl-order');
    this.els.ordersList.innerHTML = '';

    if (visibleOrders.length === 0) {
      this.els.ordersList.innerHTML = '<div class="orders-empty">Заказы не найдены</div>';
    } else {
      visibleOrders.forEach(order => {
        const clone = template.content.cloneNode(true);
        const timeStr = new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        clone.querySelector('.order-num').textContent = `Заказ №${order.number}`;
        clone.querySelector('.order-meta').textContent = `${order.customer} · ${timeStr}`;

        const summary = order.items.map(i => `${i.name} ×${i.quantity}`).join(', ');
        clone.querySelector('.order-items-detail').textContent = `Состав: ${summary}`;
        clone.querySelector('.order-items-count').textContent = `Позиций: ${order.items.reduce((s, i) => s + i.quantity, 0)}`;
        clone.querySelector('.order-total').textContent = `${order.total} ₽`;

        const statusSpan = clone.querySelector('.status');
        statusSpan.textContent = Order.statuses[order.status] || order.status;
        statusSpan.className = `status status-${order.status}`;

        const select = clone.querySelector('.order-status-select');
        select.dataset.id = order.id;
        select.innerHTML = Object.keys(Order.statuses).map(key =>
          `<option value="${key}" ${key === order.status ? 'selected' : ''}>${Order.statuses[key]}</option>`
        ).join('');

        clone.querySelector('.order-delete').dataset.id = order.id;
        this.els.ordersList.appendChild(clone);
      });
    }

    this.els.ordersCount.textContent = allOrders.length;
    const dayTotal = allOrders.reduce((sum, o) => sum + o.total, 0);
    this.els.stats.innerHTML = `<span class="stat"><b>${allOrders.length}</b> заказов</span><span class="stat"><b>${dayTotal} ₽</b> выручка</span>`;
  }

  drawSearchResults(found) {
    if (found.length === 0) {
      this.els.searchRes.innerHTML = '<div class="cb-empty">Ничего не найдено</div>';
    } else {
      this.els.searchRes.innerHTML = found.map(m =>
        `<div class="cb-item" data-id="${m.id}">
          <div><div class="ci-name">${m.name}</div><div class="ci-meta">${m.category}</div></div>
          <div class="ci-price">${m.price} ₽</div>
        </div>`
      ).join('');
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
