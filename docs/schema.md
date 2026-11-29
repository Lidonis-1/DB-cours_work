## ER- діаграма

![alt text](ER-diagrma.png)

## Опис сутностей що представляються таблицями в BD

### Таблиця: `city`

Призначення: Зберігає довідник міст, у яких розташовані об'єкти нерухомості

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| city_id | INT | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор міста |
| city_name | VARCHAR(50) | UNIQUE, NOT NULL | Назва міста |

Зв'язки:

- Один-до-багатьох з `property` (у місті може бути кілька об'єктів нерухомості; кожен об'єкт належить одному місту)

---

### Таблиця: `property_owner`

Призначення: Зберігає інформацію про власників нерухомості

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| owner_id | INT | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор власника |
| last_name | VARCHAR(40) | NOT NULL | Прізвище |
| first_name | VARCHAR(40) | NOT NULL | Ім'я |
| middle_name | VARCHAR(40) | NOT NULL | По батькові |
| phone_number | VARCHAR(20) | UNIQUE, NOT NULL | Номер телефону |
| passport_data | VARCHAR(20) | UNIQUE, NOT NULL | Паспортні дані |

Обмеження рівня таблиці:

- `UNIQUE (last_name, first_name, middle_name)` — заборона повних дублікатів ПІБ

Зв'язки:

- Один-до-багатьох з `property` (власник може мати кілька об'єктів нерухомості; кожен об'єкт має одного власника)

---

### Таблиця: `property`

Призначення: Зберігає інформацію про об'єкти нерухомості та їхні адреси

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| property_id | INT | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор об'єкта |
| owner_id | INT | FOREIGN KEY (`property_owner.owner_id`), NOT NULL | Ідентифікатор власника |
| city_id | INT | FOREIGN KEY (`city.city_id`), NOT NULL | Ідентифікатор міста |
| street | VARCHAR(80) | NOT NULL | Вулиця |
| building_number | VARCHAR(15) | NOT NULL | Номер будинку |
| apartment_number | VARCHAR(15) | NULL | Номер квартири |

Обмеження рівня таблиці:

- `UNIQUE (city_id, street, building_number, apartment_number)` — унікальність повної адреси об'єкта

Зв'язки:

- Багато-до-одного з `city` (об'єкт нерухомості належить одному місту)
- Багато-до-одного з `property_owner` (об'єкт нерухомості має одного власника)
- Один-до-багатьох з `application` (на об'єкт може бути подано кілька заявок на оренду; кожна заявка стосується одного об'єкта)
- Один-до-багатьох з `lease_agreement` (по об'єкту може укладатися кілька договорів оренди в різні періоди; кожен договір стосується одного об'єкта)

---

### Таблиця: `tenant`

Призначення: Зберігає інформацію про орендарів

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| tenant_id | INT | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор орендаря |
| last_name | VARCHAR(40) | NOT NULL | Прізвище |
| first_name | VARCHAR(40) | NOT NULL | Ім'я |
| middle_name | VARCHAR(40) | NOT NULL | По батькові |
| phone_number | VARCHAR(20) | UNIQUE, NOT NULL | Номер телефону |

Обмеження рівня таблиці:

- `UNIQUE (last_name, first_name, middle_name)` — заборона повних дублікатів ПІБ

Зв'язки:

- Один-до-багатьох з `application` (орендар може подати кілька заявок на оренду; кожна заявка належить одному орендарю)
- Один-до-багатьох з `lease_agreement` (орендар може мати кілька договорів оренди; кожен договір належить одному орендарю)

---

### Таблиця: `realtor`

Призначення: Зберігає інформацію про рієлторів та їхню ставку комісійних

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| realtor_id | INT | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор рієлтора |
| last_name | VARCHAR(40) | NOT NULL | Прізвище |
| first_name | VARCHAR(40) | NOT NULL | Ім'я |
| middle_name | VARCHAR(40) | NOT NULL | По батькові |
| phone_number | VARCHAR(20) | UNIQUE, NOT NULL | Номер телефону |
| commission_rate | DECIMAL(4, 2) | NOT NULL, CHECK (commission_rate >= 0) | Відсоток комісійних |

Обмеження рівня таблиці:

- `UNIQUE (last_name, first_name, middle_name)` — заборона повних дублікатів ПІБ

Зв'язки:

- Один-до-багатьох з `lease_agreement` (рієлтор може супроводжувати кілька договорів оренди; договір може бути укладений без рієлтора)

---

### Таблиця: `application_status`

Призначення: Зберігає довідник статусів заявок на оренду

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| status_id | INT | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор статусу |
| status_name | VARCHAR(20) | UNIQUE, NOT NULL | Назва статусу |

Зв'язки:

- Один-до-багатьох з `application` (статус може бути присвоєний багатьом заявкам; кожна заявка має один статус)

---

### Таблиця: `application`

Призначення: Зберігає заявки орендарів на оренду об'єктів нерухомості

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| application_id | INT | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор заявки |
| tenant_id | INT | FOREIGN KEY (`tenant.tenant_id`), NOT NULL | Ідентифікатор орендаря |
| property_id | INT | FOREIGN KEY (`property.property_id`), NOT NULL | Ідентифікатор об'єкта |
| submission_date | DATE | NOT NULL | Дата подачі |
| status_id | INT | FOREIGN KEY (`application_status.status_id`), NOT NULL | Ідентифікатор статусу |

Зв'язки:

- Багато-до-одного з `tenant` (заявка подається одним орендарем)
- Багато-до-одного з `property` (заявка подається на один об'єкт нерухомості)
- Багато-до-одного з `application_status` (заявка має один поточний статус)

---

### Таблиця: `lease_agreement`

Призначення: Зберігає укладені договори оренди об'єктів нерухомості

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| lease_id | INT | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор договору |
| property_id | INT | FOREIGN KEY (`property.property_id`), NOT NULL | Ідентифікатор об'єкта |
| tenant_id | INT | FOREIGN KEY (`tenant.tenant_id`), NOT NULL | Ідентифікатор орендаря |
| realtor_id | INT | FOREIGN KEY (`realtor.realtor_id`), NULL | Ідентифікатор рієлтора |
| start_date | DATE | NOT NULL | Дата початку |
| end_date | DATE | NOT NULL, CHECK (end_date > start_date) | Дата закінчення |
| rental_amount | DECIMAL(12, 2) | NOT NULL, CHECK (rental_amount > 0) | Сума оренди |

Зв'язки:

- Багато-до-одного з `property` (договір укладається щодо одного об'єкта нерухомості)
- Багато-до-одного з `tenant` (договір укладається з одним орендарем)
- Багато-до-одного з `realtor` (договір може бути закріплений за одним рієлтором або не мати його)
