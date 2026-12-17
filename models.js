class Entity {
  constructor(id) {
    this.id = id;
  }
}

class MenuItem extends Entity {
  constructor(id, name, category, price) {
    super(id);
    this.name = name;
    this.category = category;
    this.price = Number(price);
    this.available = true;
  }
}

class Order extends Entity {
  static statuses = {
    new: 'Новый',
    in_progress: 'В работе',
    ready: 'Готов',
    paid: 'Оплачен'
  };

  constructor(id, number, customer, items, status = 'new', createdAt = null) {
    super(id);
    this.number = number;
    this.customer = customer;
    this.items = items;
    this.status = status;
    this.createdAt = createdAt || new Date().toISOString();
    this.total = this.calculateTotal();
  }

  calculateTotal() {
    return this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }
}

const fallbackMenu = [
  new MenuItem(1, 'Капучино', 'Напитки', 180),
  new MenuItem(2, 'Латте', 'Напитки', 200),
  new MenuItem(3, 'Чай зелёный', 'Напитки', 120),
  new MenuItem(4, 'Круассан', 'Выпечка', 150),
  new MenuItem(5, 'Сырники', 'Выпечка', 220),
  new MenuItem(6, 'Цезарь', 'Салаты', 320),
  new MenuItem(7, 'Греческий салат', 'Салаты', 280),
  new MenuItem(8, 'Паста карбонара', 'Горячее', 420),
  new MenuItem(9, 'Бургер', 'Горячее', 380),
  new MenuItem(10, 'Чизкейк', 'Десерты', 250)
];
