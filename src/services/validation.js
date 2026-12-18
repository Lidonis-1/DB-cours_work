import { ValidationError } from "../errors.js";
export function requireId(value, name) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new ValidationError(`Некоректний ідентифікатор: ${name}`);
  }
  return value;
}

// Дата лише у форматі РРРР-ММ-ДД (колонки мають тип DATE)
export function requireDate(value, name) {
  const date = new Date(`${value}T00:00:00Z`);
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new ValidationError(`Некоректна дата: ${name}`);
  }
  return date;
}

export function requireAmount(value, name) {
  if (!Number.isFinite(value) || value <= 0 || value >= 1e10) {
    throw new ValidationError(`Некоректна сума: ${name}`);
  }
  return value;
}
