class MenuAPI {
  static ENDPOINT = 'https://themealdb.com' + '/api/json/v1/1/search.php?s=';

  static async fetchMenu(timeoutMs = 5000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(this.ENDPOINT, {
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!response.ok) {
        throw new Error(`HTTP статус ${response.status}`);
      }

      const data = await response.json();
      if (!data.meals || !Array.isArray(data.meals) || data.meals.length === 0) {
        throw new Error('Некорректная структура ответа API');
      }

      const items = data.meals.slice(0, 12).map((meal, index) => {
        const price = 180 + (index * 25);
        return new MenuItem(Number(meal.idMeal), meal.strMeal, meal.strCategory, price);
      });

      return { items, source: 'api' };
    } catch (error) {
      clearTimeout(timer);
      console.warn('Внешний API недоступен, включён резервный режим:', error.message);
      return { items: fallbackMenu, source: 'fallback' };
    }
  }
}
