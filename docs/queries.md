## Запит 1: Реєстрація нової нерухомості разом із власником (транзакція)

**Бізнес-питання:**
Як створити нового власника і відразу прив'язати до нього новий об'єкт нерухомості в одній транзакції?

**SQL-запит:**

```sql
BEGIN;

INSERT INTO property_owner (last_name, first_name, middle_name, phone_number, passport_data)
VALUES ('Ткаченко', 'Максим', 'Олегович', '+380991112233', 'AA990011')
RETURNING owner_id;

INSERT INTO property (owner_id, street, building_number, apartment_number, city)
VALUES (1, 'вул. Тестова', '10', '42', 'ТестовеМісто_1')
RETURNING *;

COMMIT;
```

**Пояснення:**

- Усе виконується в транзакції (`BEGIN; ... COMMIT;`) — якщо один крок впаде, зміни відкотяться
- Спочатку додається запис у `property_owner` і повертається його `owner_id`
- Далі створюється запис у `property` із цим `owner_id`
- У Prisma ще підтягується об'єкт власника (`include: { property_owner: true }`) та обробляються помилки `P2002` і `P2003`

**Приклад виводу:**

| property_id | owner_id | street       | building_number | apartment_number | city           |
| ----------- | -------- | ------------ | --------------- | ---------------- | -------------- |
| 12          | 1        | вул. Тестова | 10              | 42               | ТестовеМісто_1 |

---

## Запит 2: Оновлення об'єкта нерухомості, власника та статусу заявки

**Бізнес-питання:**
Як оновити дані об'єкта нерухомості, за потреби оновити власника і змінити статус заявки лише якщо вона в очікуваному стані?

**SQL-запит:**

```sql
BEGIN;

SELECT * FROM property WHERE property_id = 1;

-- Якщо передано applicationId:
SELECT * FROM application WHERE application_id = 5;
UPDATE application
SET status = 'APPROVED'
WHERE application_id = 5 AND status = 'PENDING';

<<<<<<< Updated upstream
...
=======
-- Якщо передано дані власника:
UPDATE property_owner
SET last_name = 'Коваленко', first_name = 'Олег', middle_name = NULL,
    phone_number = '+380501234567', passport_data = 'AA123456'
WHERE owner_id = 1;

-- Оновлення самого об'єкта нерухомості:
UPDATE property
SET city = 'Київ', street = 'вул. Нова', building_number = '15', apartment_number = '8'
WHERE property_id = 1
RETURNING *;

COMMIT;
```

**Пояснення:**

- Перевіряється існування `property` за `property_id`
- За наявності `applicationId` перевіряється прив'язка до `property_id` і поточний `status`, після чого статус оновлюється умовним `UPDATE`
- За потреби оновлюється запис у `property_owner`
- Оновлюється `property` і повертаються дані разом із `property_owner`

**Приклад виводу:**

| property_id | owner_id | city | street    | building_number | apartment_number | application_status |
| ----------- | -------- | ---- | --------- | --------------- | ---------------- | ------------------ |
| 1           | 1        | Київ | вул. Нова | 15              | 8                | APPROVED           |

---

## Запит 3: Фізичне видалення об'єкта нерухомості з перевіркою договорів

**Бізнес-питання:**
Як безпечно видалити об'єкт нерухомості, якщо по ньому немає договорів оренди, прибравши пов'язані заявки та (за потреби) власника без об'єктів?

**SQL-запит:**

```sql
BEGIN;

SELECT * FROM property WHERE property_id = 2;

-- Перевірка договорів: запит має повернути 0 рядків
SELECT * FROM lease_agreement WHERE property_id = 2;

DELETE FROM application WHERE property_id = 2;
DELETE FROM property WHERE property_id = 2;

-- Якщо deleteOwnerIfUnused = true і в власника більше немає об'єктів та договорів:
DELETE FROM property_owner WHERE owner_id = 3;

COMMIT;
```

**Пояснення:**

- Спочатку шукається об'єкт у `property`
- Перевіряється відсутність записів у `lease_agreement` за `property_id` (інакше видалення блокується)
- Видаляються заявки (`application`) і сам об'єкт (`property`)
- За умови `deleteOwnerIfUnused` і відсутності інших об'єктів/договорів видаляється власник (`property_owner`)

**Приклад виводу:**

| deletedPropertyCount | deletedApplicationsCount | deletedOwnerCount |
| -------------------- | ------------------------ | ----------------- |
| 1                    | 2                        | 1                 |

---

## Запит 4: Пошук об'єктів нерухомості та орендарів з пагінацією

**Бізнес-питання:**
Як знайти об'єкти нерухомості за містом або вулицею та орендарів за прізвищем, ім'ям або телефоном без урахування регістру з пагінацією?

**SQL-запит:**

```sql
-- Пошук об'єктів нерухомості
SELECT *
FROM property
WHERE street ILIKE '%Київ%' OR city ILIKE '%Київ%'
ORDER BY city ASC, street ASC, property_id ASC
LIMIT 20 OFFSET 0;

-- Пошук орендарів
SELECT *
FROM tenant
WHERE last_name ILIKE '%Шев%'
   OR first_name ILIKE '%Шев%'
   OR phone_number ILIKE '%Шев%'
ORDER BY last_name ASC, first_name ASC, tenant_id ASC
LIMIT 20 OFFSET 0;
```

**Пояснення:**

- Використовується пошук за підрядком без урахування регістру (`contains` + `mode: 'insensitive'` у Prisma відповідає `ILIKE '%...%'`)
- Умови об'єднані через `OR` по кількох текстових полях
- Результати відсортовані та обмежені через `LIMIT` (`take`) і `OFFSET` (`skip`)

**Приклад виводу:**

| property_id | city | street              | building_number | apartment_number |
| ----------- | ---- | ------------------- | --------------- | ---------------- |
| 1           | Київ | вул. Хрещатик       | 1               | 10               |
| 4           | Київ | вул. Саксаганського | 12              | NULL             |

---

## Запит 5: Аналітика орендних виплат по власниках

**Бізнес-питання:**
Яка кількість договорів, загальна сума та середня сума оренди по кожному власнику нерухомості із загальною сумою не нижче заданого порогу?

**SQL-запит:**

```sql
SELECT po.owner_id,
       po.last_name,
       po.first_name,
       COUNT(la.lease_id)::int AS lease_count,
       SUM(la.rental_amount)::numeric AS total_rental_amount,
       AVG(la.rental_amount)::numeric AS avg_rental_amount
FROM property_owner AS po
JOIN property AS p ON po.owner_id = p.owner_id
JOIN lease_agreement AS la ON p.property_id = la.property_id
GROUP BY po.owner_id, po.last_name, po.first_name
HAVING SUM(la.rental_amount) >= 0
ORDER BY total_rental_amount DESC, po.owner_id ASC;
```

**Пояснення:**

- `JOIN` таблиць `property_owner`, `property` та `lease_agreement` (враховуються лише власники з об'єктами та договорами)
- Групування за власником (`owner_id`, `last_name`, `first_name`)
- `COUNT` рахує кількість договорів, `SUM` — загальну суму оренди, `AVG` — середню суму оренди
- `HAVING` фільтрує групи за мінімальною загальною сумою, а `ORDER BY` сортує від найбільшої суми

**Приклад виводу:**

| owner_id | last_name | first_name | lease_count | total_rental_amount | avg_rental_amount      |
| -------- | --------- | ---------- | ----------- | ------------------- | ---------------------- |
| 1        | Ткаченко  | Максим     | 3           | 63000.00            | 21000.0000000000000000 |
| 2        | Мельник   | Ірина      | 1           | 18000.00            | 18000.0000000000000000 |

## Сценарії 6-10:

### Запит 1: Щомісячний дохід рієлторів

**Бізнес-питання:**
Скільки комісії заробляє кожен рієлтор щомісяця?

**SQL-запит:**

```sql
SELECT r.realtor_id,
       r.last_name,
       r.first_name,
       to_char(DATE_TRUNC('month', l.start_date), 'YYYY-MM') AS month,
       COUNT(*)::int AS lease_count,
       ROUND(SUM(l.rental_amount * r.commission_rate / 100), 2) AS income
FROM lease_agreement l
JOIN realtor r ON r.realtor_id = l.realtor_id
WHERE l.start_date BETWEEN DATE '2026-01-01' AND DATE '2026-12-31'
GROUP BY r.realtor_id, DATE_TRUNC('month', l.start_date)
ORDER BY month, income DESC, r.realtor_id
;
```

**Пояснення:**

- JOIN таблиць lease_agreement та realtor (договори без рієлтора не враховуються)
- Фільтрація договорів, що почалися в заданому періоді
- Групування за рієлтором і місяцем (DATE_TRUNC)
- COUNT рахує договори, SUM рахує дохід як суму оренди × відсоток комісії
- Сортування за місяцем, потім за доходом від більшого

**Приклад виводу:**

| realtor_id | last_name | first_name | month   | lease_count | income  |
| ---------- | --------- | ---------- | ------- | ----------- | ------- |
| 1          | Савченко  | Марія      | 2026-01 | 2           | 3500.00 |
| 2          | Романюк   | Андрій     | 2026-02 | 2           | 2250.00 |
| 1          | Савченко  | Марія      | 2026-02 | 1           | 1400.00 |

### Запит 2: Топ-3 об'єкти в кожному місті

**Бізнес-питання:**
Які три об'єкти в кожному місті мають найбільшу суму за договорами?

**SQL-запит:**

```sql
WITH totals AS (
  SELECT p.city, p.property_id, p.street, p.building_number,
         COUNT(*)::int AS lease_count,
         SUM(l.rental_amount) AS total_amount
  FROM property p
  JOIN lease_agreement l ON l.property_id = p.property_id
  GROUP BY p.property_id
),
ranked AS (
  SELECT totals.*,
         ROW_NUMBER() OVER (
           PARTITION BY city
           ORDER BY total_amount DESC, property_id
         )::int AS position
  FROM totals
)
SELECT * FROM ranked
WHERE position <= 3
ORDER BY city, position
;
```

**Пояснення:**

- JOIN таблиць property та lease_agreement
- CTE totals: кількість договорів і сума rental_amount для кожного об'єкта
- CTE ranked: ROW_NUMBER() нумерує об'єкти окремо в кожному місті (PARTITION BY city)
- Фільтрація position <= 3
- Сортування за містом і місцем

**Приклад виводу:**

| city  | property_id | street              | building_number | lease_count | total_amount | position |
| ----- | ----------- | ------------------- | --------------- | ----------- | ------------ | -------- |
| Київ  | 1           | вул. Хрещатик       | 1               | 1           | 20000.00     | 1        |
| Київ  | 3           | вул. Антоновича     | 5               | 1           | 18000.00     | 2        |
| Київ  | 2           | вул. Саксаганського | 12              | 1           | 15000.00     | 3        |
| Львів | 5           | вул. Франка         | 7               | 1           | 14000.00     | 1        |
| Львів | 6           | вул. Городоцька     | 22              | 1           | 11000.00     | 2        |

### Запит 3: Пошук договорів за фільтрами

**Бізнес-питання:**
Які договори рієлтора Савченко діяли в першому півріччі 2026 року із сумою від 14 000 до 25 000?

**SQL-запит:**

```sql
SELECT l.lease_id, p.city, p.street, t.last_name AS tenant, r.last_name AS realtor,
       l.start_date, l.end_date, l.rental_amount
FROM lease_agreement l
JOIN property p ON p.property_id = l.property_id
JOIN tenant t ON t.tenant_id = l.tenant_id
JOIN realtor r ON r.realtor_id = l.realtor_id
WHERE l.realtor_id = 1
  AND l.start_date <= DATE '2026-06-30'
  AND l.end_date >= DATE '2026-01-01'
  AND l.rental_amount BETWEEN 14000 AND 25000
ORDER BY l.start_date, l.lease_id
LIMIT 10 OFFSET 0;
```

**Пояснення:**

- JOIN таблиць lease_agreement, property, tenant та realtor
- Договір входить у період, якщо перетинається з ним
- Фільтрація за рієлтором і діапазоном суми
- Пагінація через LIMIT та OFFSET
- Сортування за датою початку

**Приклад виводу:**

| lease_id | city  | street              | tenant    | realtor  | start_date | end_date   | rental_amount |
| -------- | ----- | ------------------- | --------- | -------- | ---------- | ---------- | ------------- |
| 1        | Київ  | вул. Хрещатик       | Коваленко | Савченко | 2026-01-10 | 2026-06-30 | 20000.00      |
| 2        | Київ  | вул. Саксаганського | Бондар    | Савченко | 2026-01-15 | 2026-12-31 | 15000.00      |
| 5        | Львів | вул. Франка         | Бондар    | Савченко | 2026-02-20 | 2026-08-31 | 14000.00      |

### Запит 4: Пошук рієлторів

**Бізнес-питання:**
Які рієлтори беруть комісію не більше 10%?

**SQL-запит:**

```sql
SELECT realtor_id, last_name, first_name, commission_rate
FROM realtor
WHERE last_name ILIKE '%%' AND commission_rate <= 10
ORDER BY commission_rate, realtor_id;
```

**Пояснення:**

- Вибірка з таблиці realtor
- ILIKE шукає за частиною прізвища без урахування регістру (порожній рядок означає всі)
- Фільтрація за максимальною комісією
- Сортування від найменшої комісії

**Приклад виводу:**

| realtor_id | last_name | first_name | commission_rate |
| ---------- | --------- | ---------- | --------------- |
| 2          | Романюк   | Андрій     | 7.50            |
| 1          | Савченко  | Марія      | 10.00           |

### Запит 5: Укладення договору оренди (транзакція)

**Бізнес-питання:**
Як оформити оренду за заявкою і не здати об'єкт двічі на ті самі дати?

**SQL-запит:**

```sql
BEGIN;
SELECT property_id FROM property WHERE property_id = 1 FOR UPDATE;
SELECT tenant_id FROM tenant WHERE tenant_id = 4 FOR UPDATE;
-- перевірка перетину: запит має не повернути рядків
SELECT lease_id FROM lease_agreement
WHERE property_id = 1 AND start_date <= DATE '2027-06-30' AND end_date >= DATE '2026-07-01';
INSERT INTO lease_agreement (property_id, tenant_id, realtor_id, start_date, end_date, rental_amount)
VALUES (1, 4, 1, DATE '2026-07-01', DATE '2027-06-30', 21000);
UPDATE application SET status = 'APPROVED' WHERE application_id = 1;
COMMIT;
```

**Пояснення:**

- FOR UPDATE блокує об'єкт і орендаря, тому паралельні запити виконуються по черзі
- Перевірка, що дати не перетинаються з іншими договорами
- Створення договору та зміна статусу заявки в одній транзакції
- Помилка на будь-якому кроці відкочує всі зміни

**Приклад виводу:**

| lease_id | property_id | tenant_id | start_date | end_date   | rental_amount | application_status |
| -------- | ----------- | --------- | ---------- | ---------- | ------------- | ------------------ |
| 7        | 1           | 4         | 2026-07-01 | 2027-06-30 | 21000.00      | APPROVED           |

### Запит 6: Продовження договору оренди

**Бізнес-питання:**
Чи можна продовжити договір, не зачепивши інші?

**SQL-запит:**

```sql
BEGIN;
SELECT property_id FROM property WHERE property_id = 3 FOR UPDATE;
-- перевірка перетину з іншими договорами: запит має не повернути рядків
SELECT lease_id FROM lease_agreement
WHERE property_id = 3 AND lease_id <> 3
  AND start_date <= DATE '2026-10-31' AND end_date >= DATE '2026-02-01';
UPDATE lease_agreement SET end_date = DATE '2026-10-31', rental_amount = 19000
WHERE lease_id = 3;
COMMIT;
```

**Пояснення:**

- Блокування об'єкта на час перевірки та оновлення
- Поточний договір виключається з перевірки перетину
- Оновлення дати завершення та суми оренди
- Нова дата має бути пізніше поточної (перевіряється в коді)

**Приклад виводу:**

| lease_id | start_date | end_date   | rental_amount |
| -------- | ---------- | ---------- | ------------- |
| 3        | 2026-02-01 | 2026-10-31 | 19000.00      |

### Запит 7: М'яке видалення орендаря

**Бізнес-питання:**
Як прибрати орендаря, не втративши історію договорів?

**SQL-запит:**

```sql
BEGIN;
SELECT tenant_id FROM tenant WHERE tenant_id = 3 FOR UPDATE;
-- чинні та майбутні договори: запит має не повернути рядків
SELECT lease_id FROM lease_agreement WHERE tenant_id = 3 AND end_date >= DATE '2026-12-14';
UPDATE tenant SET deleted_at = now() WHERE tenant_id = 3 AND deleted_at IS NULL;
COMMIT;
```

**Пояснення:**

- Замість DELETE заповнюється поле deleted_at
- Орендаря з чинним або майбутнім договором видалити не можна
- Пошук орендарів показує лише записи з deleted_at IS NULL
- Договори та заявки орендаря зберігаються

**Приклад виводу:**

| tenant_id | last_name | deleted_at |
| --------- | --------- | ---------- |
| 3         | Шевчук    | 2026-12-14 |
>>>>>>> Stashed changes
