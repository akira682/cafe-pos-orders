class MenuAPI {
  static ENDPOINT = 'menu.json';

  static async fetchMenu(timeoutMs = 4000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(this.ENDPOINT, {
        cache: 'no-store',
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!response.ok) {
        throw new Error(`HTTP статус ${response.status}`);
      }

      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('Некорректная структура JSON');
      }

      const items = data.map(
        item => new MenuItem(item.id, item.name, item.category, item.price)
      );
      return { items, source: 'api' };
    } catch (error) {
      clearTimeout(timer);
      console.warn('API недоступно, включён резервный режим:', error.message);
      return { items: fallbackMenu, source: 'fallback' };
    }
  }
}
