# Назва проекту - Крук

## короткий опис:

Крук — це серверний застосунок інформаційної системи житлового агентства, призначений для автоматизації обліку нерухомості та оформлення оренди й для спрощення взаємодії між власниками, орендарями та рієлторами.

Користувачі системи можуть реєструвати об'єкти нерухомості разом із власниками, переглядати та шукати об'єкти й орендарів за містом, вулицею, прізвищем чи телефоном із пагінацією, подавати заявки на оренду та укладати договори оренди за цими заявками. Система не дозволяє здати один об'єкт двічі на перетинні дати, а договір можна продовжити, змінивши дату завершення та суму оренди.

Адміністратори мають можливість керувати об'єктами нерухомості, власниками, орендарями та рієлторами: оновлювати їхні дані, змінювати статуси заявок, видаляти об'єкти без договорів та м'яко видаляти орендарів із збереженням історії договорів. Також доступні фільтри договорів за періодом, рієлтором і сумою, а також аналітика: сумарна та середня оренда по власниках, щомісячний комісійний дохід рієлторів і топ-3 об'єкти за сумою договорів у кожному місті.

Застосунок надає HTTP API (Node.js, Prisma, PostgreSQL у Docker), усі операції виконуються транзакційно, а помилки повертаються з відповідними статусами 400, 404 та 409.

### автори:

- Двораківський Олександр Юрійович ІМ-51
- Усенко Анастасія Геннадіївна ІМ-51

## Tech stack

мова програмування - JS
Бібліотека ORM/SQL builder - Prisma
Фреймворк тестування - Node.js

## Інструкції з налаштування

1. Склонувати проєкт і відкрити в редакторі: завантажити код локально та відкрити кореневу папку репозиторію в терміналі.

2. відкрити програму Docker Desktop

3. Підготувати .env: в файлі який назвете так, просто вставите
   `POSTGRES_USER=test_user`
   `POSTGRES_PASSWORD=test_password`
   `POSTGRES_DB=test_db`
   `DATABASE_URL=postgresql://test_user:test_password@localhost:5432/test_db?schema=public`
   _примітка_: потрібно змінити порт за наявності вже створеної системи з таким значенням для уникнення дублювання

4. Встанови залежності `npm ci` або `npm install` в терміналі

5. Згенерувати Prisma Client :`npm run build` в терміналі

6. Зібрати образ контейнера додатку: `npm run docker:build` в терміналі

7. Підняти сервіси:`npm run db:up` в терміналі

8. Виконати SQL-міграції :`npm run db:run` в терміналі

9. Запустити тести :`npm test` в терміналі

10. Бекенд доступний на `http://localhost:3000` (контейнер `app` піднімається разом із `npm run db:up`). Локально без Docker: `npm start` (береться `.env`, порт змінюється змінною `PORT`). Перевірка: `curl http://localhost:3000/health`

## Структура коду

- `src/index.js` — запуск HTTP-сервера, коректне завершення (SIGINT/SIGTERM)
- `src/app.js` — збірка застосунку: репозиторії -> сервіси -> роутер
- `src/routes/` — роутер на `node:http` (`router.js`) та ендпоінти за групами: `create`, `update`, `delete`, `read`, `analytics` (`*.routes.js`)
- `src/services/` — валідація та бізнес-логіка за тими самими групами
- `src/repositories/` — запити до БД через Prisma за тими самими групами
- `src/errors.js` — типізовані помилки: `ValidationError` (400), `NotFoundError` (404), `ConflictError` (409); решта — 500

## HTTP API

Усі запити й відповіді — JSON. Помилки мають вигляд `{ "error": { "type": "...", "message": "..." } }`.

| Група     | Метод і шлях                                                              | Призначення (сценарій)                                   | Статуси            |
| --------- | ------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------ |
| create    | `POST /api/properties`                                                    | Реєстрація об'єкта разом із власником (1)                | 201, 400, 409      |
| create    | `POST /api/leases`                                                        | Укладення договору за заявкою (6)                        | 201, 400, 404, 409 |
| update    | `PATCH /api/properties/:propertyId`                                       | Оновлення об'єкта, власника, статусу заявки (2)          | 200, 400, 404, 409 |
| update    | `PATCH /api/leases/:leaseId/extend`                                       | Продовження договору (7)                                 | 200, 400, 404, 409 |
| delete    | `DELETE /api/properties/:propertyId?deleteOwnerIfUnused=true`             | Фізичне видалення об'єкта (3)                            | 200, 400, 404, 409 |
| delete    | `DELETE /api/tenants/:tenantId`                                           | М'яке видалення орендаря (8)                             | 200, 400, 404, 409 |
| read      | `GET /api/properties?searchTerm&limit&offset`                             | Пошук об'єктів (4)                                       | 200, 400           |
| read      | `GET /api/tenants?searchTerm&limit&offset`                                | Пошук орендарів (4)                                      | 200, 400           |
| read      | `GET /api/tenants?lastName=`                                              | Пошук активних (не видалених) орендарів за прізвищем (8) | 200                |
| read      | `GET /api/leases?from&to&realtor_id&min_amount&max_amount&page&page_size` | Пошук договорів (9)                                      | 200, 400           |
| read      | `GET /api/realtors?last_name&max_commission`                              | Пошук рієлторів (9)                                      | 200, 400           |
| analytics | `GET /api/analytics/owners-rental?minTotalRental=`                        | Оренда по власниках (5)                                  | 200, 400           |
| analytics | `GET /api/analytics/realtor-income?from=&to=`                             | Дохід рієлторів по місяцях (10), дати `РРРР-ММ-ДД`       | 200, 400           |
| analytics | `GET /api/analytics/top-properties-by-city`                               | Топ-3 об'єкти в кожному місті (10)                       | 200                |

Також `GET /health` -> `{ "status": "ok" }`. Невідомий маршрут -> 404, неприпустимий метод -> 405.

Приклади:

```bash
curl -X POST http://localhost:3000/api/properties -H "Content-Type: application/json" \
  -d '{"owner":{"last_name":"Ткаченко","first_name":"Максим","phone_number":"+380991112233","passport_data":"AA990011"},
       "property":{"city":"Київ","street":"вул. Тестова","building_number":"10","apartment_number":"42"}}'

curl "http://localhost:3000/api/properties?searchTerm=Київ&limit=20&offset=0"
curl "http://localhost:3000/api/analytics/realtor-income?from=2026-01-01&to=2026-12-31"
curl -X PATCH http://localhost:3000/api/leases/1/extend -H "Content-Type: application/json" \
  -d '{"end_date":"2026-10-31","rental_amount":19000}'
curl -X DELETE "http://localhost:3000/api/properties/2?deleteOwnerIfUnused=true"
```

## Тести

- `npm test` — усі тести (потрібні запущена БД і виконані міграції)
- `test/integration`, `test/error` — перевірка сервісів і репозиторіїв (успішні сценарії та обробка помилок) за групами
- `test/api` (`npm run test:api`) — HTTP-тести: піднімають сервер і викликають кожен ендпоінт через `fetch` із реальною БД
