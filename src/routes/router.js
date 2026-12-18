import { HttpError } from "../errors.js";
import { sendError } from "./http.js";

// Мінімальний роутер на node:http: зіставляє (метод, шлях) з обробником
export class Router {
  constructor() {
    this.routes = [];
  }

  add(method, pattern, handler) {
    const paramNames = [];
    const regexStr = pattern
      .replace(/\/+$/, "")
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, (_, name) => {
        paramNames.push(name);
        return "([^/]+)";
      });
    const regex = new RegExp(`^${regexStr || "/"}$`);
    this.routes.push({ method: method.toUpperCase(), regex, paramNames, handler });
  }

  get(pattern, handler) {
    this.add("GET", pattern, handler);
  }

  post(pattern, handler) {
    this.add("POST", pattern, handler);
  }

  put(pattern, handler) {
    this.add("PUT", pattern, handler);
  }

  patch(pattern, handler) {
    this.add("PATCH", pattern, handler);
  }

  delete(pattern, handler) {
    this.add("DELETE", pattern, handler);
  }

  async handle(req, res) {
    try {
      const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const pathname = url.pathname.replace(/\/+$/, "") || "/";
      const method = (req.method || "GET").toUpperCase();

      const byPath = this.routes.filter((r) => r.regex.test(pathname));
      if (byPath.length === 0) {
        throw new HttpError(404, `Маршрут ${method} ${pathname} не знайдено`);
      }

      const route = byPath.find((r) => r.method === method);
      if (!route) {
        res.setHeader("Allow", [...new Set(byPath.map((r) => r.method))].join(", "));
        throw new HttpError(405, `Метод ${method} не підтримується для ${pathname}`);
      }

      const match = pathname.match(route.regex);
      const params = {};
      route.paramNames.forEach((name, idx) => {
        params[name] = decodeURIComponent(match[idx + 1]);
      });

      await route.handler(req, res, { params, query: url.searchParams, url });
    } catch (err) {
      sendError(res, err);
    }
  }
}
