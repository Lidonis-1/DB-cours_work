## Обраний домен: Система купівлі продажі нерухомості з додатковою взаємодією з реєлтором

## Перелік сутностей

- **Місто** (`city`):
- **Власник нерухомості** (`property_owner`):
- **Об'єкт нерухомості** (`property`):
- **Орендар** (`tenant`):
- **Рієлтор** (`realtor`):
- **Довідник статусів заявок** (`application_status`):
- **Заявка на оренду** (`application`):
- **Договір оренди** (`lease_agreement`):

## Опис сутностей що представляються таблицями в BD

- **Місто** (`city`):
  - `INT` | `city_id` (ID міста) | `PK`, `GENERATED ALWAYS AS IDENTITY`
  - `VARCHAR(50)` | `city_name` (назва міста) | `NOT NULL`, `UNIQUE`

- **Власник нерухомості** (`property_owner`):
  - `INT` | `owner_id` (ID власника) | `PK`, `GENERATED ALWAYS AS IDENTITY`
  - `VARCHAR(40)` | `last_name` (прізвище) | `NOT NULL`
  - `VARCHAR(40)` | `first_name` (ім'я) | `NOT NULL`
  - `VARCHAR(40)` | `middle_name` (по батькові) | `NOT NULL`
  - `VARCHAR(20)` | `phone_number` (номер телефону) | `NOT NULL`, `UNIQUE`
  - `VARCHAR(20)` | `passport_data` (паспортні дані) | `NOT NULL`, `UNIQUE`
  - _Обмеження рівня таблиці:_ `UNIQUE (last_name, first_name, middle_name)` — заборона повних дублікатів ПІБ.

- **Об'єкт нерухомості** (`property`):
  - `INT` | `property_id` (ID об'єкта) | `PK`, `GENERATED ALWAYS AS IDENTITY`
  - `INT` | `owner_id` (ID власника) | `FK` (`property_owner.owner_id`), `NOT NULL`
  - `INT` | `city_id` (ID міста) | `FK` (`city.city_id`), `NOT NULL`
  - `VARCHAR(80)` | `street` (вулиця) | `NOT NULL`
  - `VARCHAR(15)` | `building_number` (номер будинку) | `NOT NULL`
  - `VARCHAR(15)` | `apartment_number` (номер квартири) | `NULLABLE`
  - _Обмеження рівня таблиці:_ `UNIQUE (city_id, street, building_number, apartment_number)` — унікальність повної адреси об'єкта.

- **Орендар** (`tenant`):
  - `INT` | `tenant_id` (ID орендаря) | `PK`, `GENERATED ALWAYS AS IDENTITY`
  - `VARCHAR(40)` | `last_name` (прізвище) | `NOT NULL`
  - `VARCHAR(40)` | `first_name` (ім'я) | `NOT NULL`
  - `VARCHAR(40)` | `middle_name` (по батькові) | `NOT NULL`
  - `VARCHAR(20)` | `phone_number` (номер телефону) | `NOT NULL`, `UNIQUE`
  - _Обмеження рівня таблиці:_ `UNIQUE (last_name, first_name, middle_name)` — заборона повних дублікатів ПІБ.

- **Рієлтор** (`realtor`):
  - `INT` | `realtor_id` (ID рієлтора) | `PK`, `GENERATED ALWAYS AS IDENTITY`
  - `VARCHAR(40)` | `last_name` (прізвище) | `NOT NULL`
  - `VARCHAR(40)` | `first_name` (ім'я) | `NOT NULL`
  - `VARCHAR(40)` | `middle_name` (по батькові) | `NOT NULL`
  - `VARCHAR(20)` | `phone_number` (номер телефону) | `NOT NULL`, `UNIQUE`
  - `DECIMAL(4, 2)` | `commission_rate` (відсоток комісійних) | `NOT NULL`, `CHECK (commission_rate >= 0)`
  - _Обмеження рівня таблиці:_ `UNIQUE (last_name, first_name, middle_name)` — заборона повних дублікатів ПІБ.

- **Довідник статусів заявок** (`application_status`):
  - `INT` | `status_id` (ID статусу) | `PK`, `GENERATED ALWAYS AS IDENTITY`
  - `VARCHAR(20)` | `status_name` (назва статусу) | `NOT NULL`, `UNIQUE`

- **Заявка на оренду** (`application`):
  - `INT` | `application_id` (ID заявки) | `PK`, `GENERATED ALWAYS AS IDENTITY`
  - `INT` | `tenant_id` (ID орендаря) | `FK` (`tenant.tenant_id`), `NOT NULL`
  - `INT` | `property_id` (ID об'єкта) | `FK` (`property.property_id`), `NOT NULL`
  - `DATE` | `submission_date` (дата подачі) | `NOT NULL`
  - `INT` | `status_id` (ID статусу) | `FK` (`application_status.status_id`), `NOT NULL`

- **Договір оренди** (`lease_agreement`):
  - `INT` | `lease_id` (ID договору) | `PK`, `GENERATED ALWAYS AS IDENTITY`
  - `INT` | `property_id` (ID об'єкта) | `FK` (`property.property_id`), `NOT NULL`
  - `INT` | `tenant_id` (ID орендаря) | `FK` (`tenant.tenant_id`), `NOT NULL`
  - `INT` | `realtor_id` (ID рієлтора) | `FK` (`realtor.realtor_id`), `NULLABLE`
  - `DATE` | `start_date` (дата початку) | `NOT NULL`
  - `DATE` | `end_date` (дата закінчення) | `NOT NULL`, `CHECK (end_date > start_date)`
  - `DECIMAL(12, 2)` | `rental_amount` (сума оренди) | `NOT NULL`, `CHECK (rental_amount > 0)`

## Опис зв'язків між сутностями

- Місто (`city`) — Об'єкт нерухомості (`property`) (1 : N, `1..1` — `0..N`)
- Власник (`property_owner`) — Об'єкт нерухомості (`property`) (1 : N, `1..1` — `0..N`)
- Статус заявки (`application_status`) — Заявка (`application`) (1 : N, `1..1` — `0..N`)
- Об'єкт нерухомості (`property`) — Заявка (`application`) (1 : N, `1..1` — `0..N`)
- Орендар (`tenant`) — Заявка (`application`) (1 : N, `1..1` — `0..N`)
- Об'єкт нерухомості (`property`) — Угода оренди (`lease_agreement`) (1 : N, `1..1` — `0..N`)
- Орендар (`tenant`) — Угода оренди (`lease_agreement`) (1 : N, `1..1` — `0..N`)
- Рієлтор (`realtor`) — Угода оренди (`lease_agreement`) (1 : N, `0..1` — `0..N`)

## ER- діаграма

![alt text](ER-diagrma.png)
