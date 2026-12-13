## ER- діаграма

![alt text](ER-diagrma.png)

## Опис сутностей що представляються таблицями в BD

### Таблиця: `property_owner`

Призначення: Зберігає інформацію про власників нерухомості

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| owner_id | INTEGER | PRIMARY KEY, SERIAL | Ідентифікатор власника |
| last_name | VARCHAR(40) | NOT NULL | Прізвище |
| first_name | VARCHAR(40) | NOT NULL | Ім'я |
| middle_name | VARCHAR(40) | NULL | По батькові |
| phone_number | VARCHAR(20) | UNIQUE, NOT NULL | Номер телефону |
| passport_data | VARCHAR(20) | UNIQUE, NOT NULL | Паспортні дані |

Зв'язки:

- Один-до-багатьох з `property` (власник може мати кілька об'єктів нерухомості; кожен об'єкт має одного власника)

---

### Таблиця: `property`

Призначення: Зберігає інформацію про об'єкти нерухомості та їхні адреси

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| property_id | INTEGER | PRIMARY KEY, SERIAL | Ідентифікатор об'єкта |
| owner_id | INTEGER | FOREIGN KEY (`property_owner.owner_id`), NOT NULL | Ідентифікатор власника |
| city | VARCHAR(50) | NOT NULL | Назва міста |
| street | VARCHAR(80) | NOT NULL | Вулиця |
| building_number | VARCHAR(15) | NOT NULL | Номер будинку |
| apartment_number | VARCHAR(15) | NULL | Номер квартири |

Зв'язки:

- Багато-до-одного з `property_owner` (об'єкт нерухомості має одного власника)
- Один-до-багатьох з `application` (на об'єкт може бути подано кілька заявок на оренду; кожна заявка стосується одного об'єкта)
- Один-до-багатьох з `lease_agreement` (по об'єкту може укладатися кілька договорів оренди в різні періоди; кожен договір стосується одного об'єкта)

---

### Таблиця: `tenant`

Призначення: Зберігає інформацію про орендарів

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| tenant_id | INTEGER | PRIMARY KEY, SERIAL | Ідентифікатор орендаря |
| last_name | VARCHAR(40) | NOT NULL | Прізвище |
| first_name | VARCHAR(40) | NOT NULL | Ім'я |
| middle_name | VARCHAR(40) | NULL | По батькові |
| phone_number | VARCHAR(20) | UNIQUE, NOT NULL | Номер телефону |

Зв'язки:

- Один-до-багатьох з `application` (орендар може подати кілька заявок на оренду; кожна заявка належить одному орендарю)
- Один-до-багатьох з `lease_agreement` (орендар може мати кілька договорів оренди; кожен договір належить одному орендарю)

---

### Таблиця: `realtor`

Призначення: Зберігає інформацію про рієлторів та їхню ставку комісійних

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| realtor_id | INTEGER | PRIMARY KEY, SERIAL | Ідентифікатор рієлтора |
| last_name | VARCHAR(40) | NOT NULL | Прізвище |
| first_name | VARCHAR(40) | NOT NULL | Ім'я |
| middle_name | VARCHAR(40) | NULL | По батькові |
| phone_number | VARCHAR(20) | UNIQUE, NOT NULL | Номер телефону |
| commission_rate | DECIMAL(5, 2) | NOT NULL | Відсоток комісійних |

Зв'язки:

- Один-до-багатьох з `lease_agreement` (рієлтор може супроводжувати кілька договорів оренди; договір може бути укладений без рієлтора)

---

### Таблиця: `application`

Призначення: Зберігає заявки орендарів на оренду об'єктів нерухомості

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| application_id | INTEGER | PRIMARY KEY, SERIAL | Ідентифікатор заявки |
| tenant_id | INTEGER | FOREIGN KEY (`tenant.tenant_id`), NOT NULL | Ідентифікатор орендаря |
| property_id | INTEGER | FOREIGN KEY (`property.property_id`), NOT NULL | Ідентифікатор об'єкта |
| submission_date | DATE | NOT NULL | Дата подачі |
| status | VARCHAR(20) | NOT NULL | Статус заявки |

Зв'язки:

- Багато-до-одного з `tenant` (заявка подається одним орендарем)
- Багато-до-одного з `property` (заявка подається на один об'єкт нерухомості)

---

### Таблиця: `lease_agreement`

Призначення: Зберігає укладені договори оренди об'єктів нерухомості

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| lease_id | INTEGER | PRIMARY KEY, SERIAL | Ідентифікатор договору |
| property_id | INTEGER | FOREIGN KEY (`property.property_id`), NOT NULL | Ідентифікатор об'єкта |
| tenant_id | INTEGER | FOREIGN KEY (`tenant.tenant_id`), NOT NULL | Ідентифікатор орендаря |
| realtor_id | INTEGER | FOREIGN KEY (`realtor.realtor_id`), NULL | Ідентифікатор рієлтора |
| start_date | DATE | NOT NULL | Дата початку |
| end_date | DATE | NOT NULL | Дата закінчення |
| rental_amount | DECIMAL(12, 2) | NOT NULL | Сума оренди |

Зв'язки:

- Багато-до-одного з `property` (договір укладається щодо одного об'єкта нерухомості)
- Багато-до-одного з `tenant` (договір укладається з одним орендарем)
- Багато-до-одного з `realtor` (договір може бути закріплений за одним рієлтором або не мати його)
