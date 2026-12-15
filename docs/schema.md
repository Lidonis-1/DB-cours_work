## ER-діаграма

![alt text](ER-diagrma.png)

## Опис сутностей, що представляються таблицями в БД

### Таблиця: `property_owner`

Призначення: Зберігає інформацію про власників нерухомості

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| `owner_id` | INTEGER | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор власника |
| `last_name` | VARCHAR(40) | NOT NULL | Прізвище |
| `first_name` | VARCHAR(40) | NOT NULL | Ім'я |
| `middle_name` | VARCHAR(40) | NULL | По батькові |
| `phone_number` | VARCHAR(20) | UNIQUE, NOT NULL | Номер телефону |
| `passport_data` | VARCHAR(20) | UNIQUE, NOT NULL | Паспортні дані |

Обмеження:

- `PRIMARY KEY (owner_id)` — автоінкрементний первинний ключ (`SERIAL`)
- `UNIQUE (phone_number)` — унікальність номера телефону власника
- `UNIQUE (passport_data)` — унікальність паспортних даних власника
- `NOT NULL` на обов'язкових полях (`last_name`, `first_name`, `phone_number`, `passport_data`)

Зв'язки:

- Один-до-багатьох з `property` (власник може мати кілька об'єктів нерухомості; кожен об'єкт має одного власника)

---

### Таблиця: `property`

Призначення: Зберігає інформацію про об'єкти нерухомості та їхні адреси

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| `property_id` | INTEGER | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор об'єкта |
| `owner_id` | INTEGER | FOREIGN KEY (`property_owner.owner_id`), NOT NULL | Ідентифікатор власника |
| `city` | VARCHAR(50) | NOT NULL, INDEX | Назва міста |
| `street` | VARCHAR(80) | NOT NULL | Вулиця |
| `building_number` | VARCHAR(15) | NOT NULL | Номер будинку |
| `apartment_number` | VARCHAR(15) | NULL | Номер квартири |

Обмеження:

- `PRIMARY KEY (property_id)` — автоінкрементний первинний ключ (`SERIAL`)
- `FOREIGN KEY (owner_id) REFERENCES property_owner(owner_id) ON DELETE NO ACTION ON UPDATE NO ACTION` — прив'язка до власника без каскадного видалення/оновлення
- `NOT NULL` на обов'язкових полях (`owner_id`, `city`, `street`, `building_number`)
- `INDEX (city)` — індекс для пришвидшення пошуку та групування об'єктів за містом

Зв'язки:

- Багато-до-одного з `property_owner` (об'єкт нерухомості має одного власника)
- Один-до-багатьох з `application` (на об'єкт може бути подано кілька заявок на оренду; кожна заявка стосується одного об'єкта)
- Один-до-багатьох з `lease_agreement` (по об'єкту може укладатися кілька договорів оренди в різні періоди; кожен договір стосується одного об'єкта)

---

### Таблиця: `tenant`

Призначення: Зберігає інформацію про орендарів та стан їхньої активності (м'яке видалення)

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| `tenant_id` | INTEGER | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор орендаря |
| `last_name` | VARCHAR(40) | NOT NULL | Прізвище |
| `first_name` | VARCHAR(40) | NOT NULL | Ім'я |
| `middle_name` | VARCHAR(40) | NULL | По батькові |
| `phone_number` | VARCHAR(20) | UNIQUE, NOT NULL | Номер телефону |
| `deleted_at` | TIMESTAMPTZ(6) | NULL | Дата й час м'якого видалення орендаря (`NULL` — запис активний) |

Обмеження:

- `PRIMARY KEY (tenant_id)` — автоінкрементний первинний ключ (`SERIAL`)
- `UNIQUE (phone_number)` — унікальність номера телефону орендаря
- `NOT NULL` на обов'язкових полях (`last_name`, `first_name`, `phone_number`)

Зв'язки:

- Один-до-багатьох з `application` (орендар може подати кілька заявок на оренду; кожна заявка належить одному орендарю)
- Один-до-багатьох з `lease_agreement` (орендар може мати кілька договорів оренди; кожен договір належить одному орендарю)

---

### Таблиця: `realtor`

Призначення: Зберігає інформацію про рієлторів та їхню ставку комісійних

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| `realtor_id` | INTEGER | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор рієлтора |
| `last_name` | VARCHAR(40) | NOT NULL | Прізвище |
| `first_name` | VARCHAR(40) | NOT NULL | Ім'я |
| `middle_name` | VARCHAR(40) | NULL | По батькові |
| `phone_number` | VARCHAR(20) | UNIQUE, NOT NULL | Номер телефону |
| `commission_rate` | DECIMAL(5, 2) | NOT NULL | Відсоток комісійних |

Обмеження:

- `PRIMARY KEY (realtor_id)` — автоінкрементний первинний ключ (`SERIAL`)
- `UNIQUE (phone_number)` — унікальність номера телефону рієлтора
- `NOT NULL` на обов'язкових полях (`last_name`, `first_name`, `phone_number`, `commission_rate`)

Зв'язки:

- Один-до-багатьох з `lease_agreement` (рієлтор може супроводжувати кілька договорів оренди; договір може бути укладений без рієлтора)

---

### Таблиця: `application`

Призначення: Зберігає заявки орендарів на оренду об'єктів нерухомості

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| `application_id` | INTEGER | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор заявки |
| `tenant_id` | INTEGER | FOREIGN KEY (`tenant.tenant_id`), NOT NULL | Ідентифікатор орендаря |
| `property_id` | INTEGER | FOREIGN KEY (`property.property_id`), NOT NULL | Ідентифікатор об'єкта |
| `submission_date` | DATE | NOT NULL | Дата подачі |
| `status` | VARCHAR(20) | NOT NULL | Статус заявки |

Обмеження:

- `PRIMARY KEY (application_id)` — автоінкрементний первинний ключ (`SERIAL`)
- `FOREIGN KEY (tenant_id) REFERENCES tenant(tenant_id) ON DELETE NO ACTION ON UPDATE NO ACTION` — прив'язка заявки до орендаря
- `FOREIGN KEY (property_id) REFERENCES property(property_id) ON DELETE NO ACTION ON UPDATE NO ACTION` — прив'язка заявки до об'єкта нерухомості
- `NOT NULL` на всіх робочих полях (`tenant_id`, `property_id`, `submission_date`, `status`)

Зв'язки:

- Багато-до-одного з `tenant` (заявка подається одним орендарем)
- Багато-до-одного з `property` (заявка подається на один об'єкт нерухомості)

---

### Таблиця: `lease_agreement`

Призначення: Зберігає укладені договори оренди об'єктів нерухомості

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| `lease_id` | INTEGER | PRIMARY KEY, GENERATED ALWAYS AS IDENTITY | Ідентифікатор договору |
| `property_id` | INTEGER | FOREIGN KEY (`property.property_id`), NOT NULL, INDEX | Ідентифікатор об'єкта |
| `tenant_id` | INTEGER | FOREIGN KEY (`tenant.tenant_id`), NOT NULL, INDEX | Ідентифікатор орендаря |
| `realtor_id` | INTEGER | FOREIGN KEY (`realtor.realtor_id`), NULL, INDEX | Ідентифікатор рієлтора |
| `start_date` | DATE | NOT NULL, INDEX | Дата початку |
| `end_date` | DATE | NOT NULL, INDEX | Дата закінчення |
| `rental_amount` | DECIMAL(12, 2) | NOT NULL | Сума оренди |

Обмеження:

- `PRIMARY KEY (lease_id)` — автоінкрементний первинний ключ (`SERIAL`)
- `FOREIGN KEY (property_id) REFERENCES property(property_id) ON DELETE NO ACTION ON UPDATE NO ACTION` — прив'язка договору до об'єкта нерухомості
- `FOREIGN KEY (tenant_id) REFERENCES tenant(tenant_id) ON DELETE NO ACTION ON UPDATE NO ACTION` — прив'язка договору до орендаря
- `FOREIGN KEY (realtor_id) REFERENCES realtor(realtor_id) ON DELETE NO ACTION ON UPDATE NO ACTION` — необов'язкова прив'язка договору до рієлтора (`NULL` дозволено)
- `NOT NULL` на обов'язкових полях (`property_id`, `tenant_id`, `start_date`, `end_date`, `rental_amount`)
- `INDEX (property_id, start_date, end_date)` — складений індекс для перевірки перетину періодів оренди по об'єкту
- `INDEX (tenant_id)` — індекс для пошуку договорів орендаря
- `INDEX (realtor_id, start_date)` — складений індекс для фільтрації та аналітики договорів рієлтора за датами

Зв'язки:

- Багато-до-одного з `property` (договір укладається щодо одного об'єкта нерухомості)
- Багато-до-одного з `tenant` (договір укладається з одним орендарем)
- Багато-до-одного з `realtor` (договір може бути закріплений за одним рієлтором або не мати його)

---

## Індекси

| Індекс                                               | Навіщо                           |
| ---------------------------------------------------- | -------------------------------- |
| `property(city)`                                     | Пошук і групування за містом     |
| `lease_agreement(property_id, start_date, end_date)` | Перевірка перетину дат договорів |
| `lease_agreement(tenant_id)`                         | Пошук договорів орендаря         |
| `lease_agreement(realtor_id, start_date)`            | Фільтри та звіти по рієлторах    |

---

## Чому така схема

Власники, об'єкти, орендарі та рієлтори є незалежними сутностями, тому кожна має свою таблицю. Заявка відображає намір орендувати, а договір фіксує погоджені умови: дати, суму та, за наявності, рієлтора. Тому `realtor_id` може бути порожнім. Зовнішні ключі не дозволяють видалити запис, на який посилаються інші. Орендарі видаляються м'яко (`deleted_at`), щоб зберегти історію заявок і договорів.

---

## Відповідність 3НФ

- **1НФ:** атрибути атомарні (ПІБ та адреса розділені на окремі поля), повторюваних груп немає.
- **2НФ:** кожна таблиця має простий первинний ключ, тому часткових залежностей бути не може.
- **3НФ:** неключові атрибути залежать лише від ключа своєї таблиці. Дані власника, орендаря, рієлтора й об'єкта не дублюються в заявках і договорах, а зберігаються як посилання.
