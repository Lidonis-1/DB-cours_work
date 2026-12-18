// Типізовані помилки: за класом роутер визначає HTTP-статус відповіді.
// Тексти повідомлень збережені без змін, тому наявні перевірки за regexp у тестах працюють як раніше.

// 400 — некоректні вхідні дані
export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}

// 404 — запис не знайдено
export class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = "NotFoundError";
  }
}

// 409 — конфлікт зі станом даних (унікальність, перетин дат, зв'язані записи тощо)
export class ConflictError extends Error {
  constructor(message) {
    super(message);
    this.name = "ConflictError";
  }
}

// Помилка HTTP-рівня (невідомий маршрут, некоректний JSON тощо)
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}
