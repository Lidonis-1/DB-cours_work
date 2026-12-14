## Сценарій 1: використання логіки Insert

### запит №1: Регестрація нової нерухомості існуючого міста в відомість системи

#### _опис бізнес процесу_:

пояснення реалізації застосування

...

## Сценарій 2: використання логіки Update

### запит №1: Оновлення запису нерухомості, власника та заявки із статусом в обробці

...

## Сценарій 3: використання логіки soft and hard delete

### запит №1: Жорстке видалення запису про нерухомість з заявкою коли нема пов'язних угод

...

## Сценарій 4: використання логіки select and join

### запит №1: Знаходження пов'язаних записів нерухомості по вулиці або місту

...

### запит №2: Пошук орендарів за шаблоном із сортуванням та пагінацією

...

## Сценарій 5: використання логіки агрегації в аналітичних запитах

### запит №1: Агрегує договори оренди власників з HAVING та RANK

...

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
