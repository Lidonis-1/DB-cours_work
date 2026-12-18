import { HttpError, ValidationError, NotFoundError, ConflictError } from "../errors.js";

const MAX_BODY_BYTES = 1024 * 1024;

export function sendJson(res, statusCode, payload) {
  // BigInt (на випадок COUNT без ::int) серіалізується як число/рядок, Decimal — через toJSON
  const body = JSON.stringify(payload, (_, value) =>
    typeof value === "bigint" ? value.toString() : value
  );
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

export async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, "Тіло запиту занадто велике");
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf-8").trim();
  if (!raw) return {};

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new HttpError(400, "Некоректний JSON у тілі запиту");
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new HttpError(400, "Тіло запиту має бути JSON-об'єктом");
  }
  return parsed;
}

// Query-параметри приходять рядками: відсутній -> undefined, не число -> 400
export function queryNumber(query, name) {
  if (!query.has(name)) return undefined;
  const raw = query.get(name);
  const value = Number(raw);
  if (raw.trim() === "" || !Number.isFinite(value)) {
    throw new ValidationError(`Некоректний параметр ${name}`);
  }
  return value;
}

// Статус визначається типом помилки, а не текстом повідомлення
export function mapErrorToStatus(err) {
  if (err instanceof HttpError) return err.status;
  if (err instanceof ValidationError) return 400;
  if (err instanceof NotFoundError) return 404;
  if (err instanceof ConflictError) return 409;
  return 500;
}

export function sendError(res, err) {
  const status = mapErrorToStatus(err);
  if (status === 500) console.error(err);
  sendJson(res, status, {
    error: {
      type: status === 500 ? "InternalError" : err.name,
      message: status === 500 ? "Внутрішня помилка сервера" : err.message,
    },
  });
}
