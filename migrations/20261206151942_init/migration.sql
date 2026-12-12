-- CreateTable
CREATE TABLE "property_owner" (
    "owner_id" SERIAL NOT NULL,
    "last_name" VARCHAR(40) NOT NULL,
    "first_name" VARCHAR(40) NOT NULL,
    "middle_name" VARCHAR(40),
    "phone_number" VARCHAR(20) NOT NULL,
    "passport_data" VARCHAR(20) NOT NULL,

    CONSTRAINT "property_owner_pkey" PRIMARY KEY ("owner_id")
);

-- CreateTable
CREATE TABLE "property" (
    "property_id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "city" VARCHAR(50) NOT NULL,
    "street" VARCHAR(80) NOT NULL,
    "building_number" VARCHAR(15) NOT NULL,
    "apartment_number" VARCHAR(15),

    CONSTRAINT "property_pkey" PRIMARY KEY ("property_id")
);

-- CreateTable
CREATE TABLE "tenant" (
    "tenant_id" SERIAL NOT NULL,
    "last_name" VARCHAR(40) NOT NULL,
    "first_name" VARCHAR(40) NOT NULL,
    "middle_name" VARCHAR(40),
    "phone_number" VARCHAR(20) NOT NULL,

    CONSTRAINT "tenant_pkey" PRIMARY KEY ("tenant_id")
);

-- CreateTable
CREATE TABLE "realtor" (
    "realtor_id" SERIAL NOT NULL,
    "last_name" VARCHAR(40) NOT NULL,
    "first_name" VARCHAR(40) NOT NULL,
    "middle_name" VARCHAR(40),
    "phone_number" VARCHAR(20) NOT NULL,
    "commission_rate" DECIMAL(5,2) NOT NULL,

    CONSTRAINT "realtor_pkey" PRIMARY KEY ("realtor_id")
);

-- CreateTable
CREATE TABLE "application" (
    "application_id" SERIAL NOT NULL,
    "tenant_id" INTEGER NOT NULL,
    "property_id" INTEGER NOT NULL,
    "submission_date" DATE NOT NULL,
    "status" VARCHAR(20) NOT NULL,

    CONSTRAINT "application_pkey" PRIMARY KEY ("application_id")
);

-- CreateTable
CREATE TABLE "lease_agreement" (
    "lease_id" SERIAL NOT NULL,
    "property_id" INTEGER NOT NULL,
    "tenant_id" INTEGER NOT NULL,
    "realtor_id" INTEGER,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "rental_amount" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "lease_agreement_pkey" PRIMARY KEY ("lease_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "property_owner_phone_number_key" ON "property_owner"("phone_number");

-- CreateIndex
CREATE UNIQUE INDEX "property_owner_passport_data_key" ON "property_owner"("passport_data");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_phone_number_key" ON "tenant"("phone_number");

-- CreateIndex
CREATE UNIQUE INDEX "realtor_phone_number_key" ON "realtor"("phone_number");

-- AddForeignKey
ALTER TABLE "property" ADD CONSTRAINT "property_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "property_owner"("owner_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "application" ADD CONSTRAINT "application_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("tenant_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "application" ADD CONSTRAINT "application_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "property"("property_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "lease_agreement" ADD CONSTRAINT "lease_agreement_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "property"("property_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "lease_agreement" ADD CONSTRAINT "lease_agreement_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("tenant_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "lease_agreement" ADD CONSTRAINT "lease_agreement_realtor_id_fkey" FOREIGN KEY ("realtor_id") REFERENCES "realtor"("realtor_id") ON DELETE NO ACTION ON UPDATE NO ACTION;


-- 1. property_owner (10 записів)
INSERT INTO property_owner (last_name, first_name, middle_name, phone_number, passport_data) VALUES
  ('Коваленко', 'Олег', 'Іванович', '+380501000001', 'AA100001'),
  ('Бондаренко', 'Марія', 'Сергіївна', '+380501000002', 'AA100002'),
  ('Ткаченко', 'Андрій', 'Петрович', '+380501000003', 'AA100003'),
  ('Кравченко', 'Олена', 'Миколаївна', '+380501000004', 'AA100004'),
  ('Шевчук', 'Дмитро', 'Васильович', '+380501000005', 'AA100005'),
  ('Поліщук', 'Ірина', 'Олександрівна', '+380501000006', 'AA100006'),
  ('Савченко', 'Віктор', 'Анатолійович', '+380501000007', 'AA100007'),
  ('Романюк', 'Наталія', 'Юріївна', '+380501000008', 'AA100008'),
  ('Лисенко', 'Максим', 'Олегович', '+380501000009', 'AA100009'),
  ('Гончарук', 'Тетяна', 'Богданівна', '+380501000010', 'AA100010');

-- 2. property (10 записів)
INSERT INTO property (owner_id, city, street, building_number, apartment_number) VALUES
  (1, 'Київ', 'Хрещатик', '12', '4'),
  (2, 'Київ', 'Володимирська', '28', '15'),
  (3, 'Львів', 'Свободи', '7', '2'),
  (4, 'Львів', 'Дорошенка', '19', NULL),
  (5, 'Одеса', 'Дерибасівська', '14', '8'),
  (6, 'Одеса', 'Пушкінська', '31', '21'),
  (7, 'Дніпро', 'Дмитра Яворницького', '55', '11'),
  (8, 'Харків', 'Сумська', '40', '6'),
  (9, 'Житомир', 'Київська', '23', '9'),
  (10, 'Вінниця', 'Соборна', '62', NULL);

-- 3. tenant (10 записів)
INSERT INTO tenant (last_name, first_name, middle_name, phone_number) VALUES
  ('Мельник', 'Артем', 'Сергійович', '+380672000001'),
  ('Мороз', 'Анна', 'Ігорівна', '+380672000002'),
  ('Клименко', 'Павло', 'Вікторович', '+380672000003'),
  ('Павленко', 'Софія', 'Андріївна', '+380672000004'),
  ('Руденко', 'Денис', 'Олегович', '+380672000005'),
  ('Марченко', 'Юлія', 'Михайлівна', '+380672000006'),
  ('Семенюк', 'Богдан', 'Тарасович', '+380672000007'),
  ('Захарченко', 'Дарина', 'Романівна', '+380672000008'),
  ('Василенко', 'Роман', 'Петрович', '+380672000009'),
  ('Тимошенко', 'Катерина', 'Павлівна', '+380672000010');

-- 4. realtor (10 записів)
INSERT INTO realtor (last_name, first_name, middle_name, phone_number, commission_rate) VALUES
  ('Кузьменко', 'Ігор', 'Володимирович', '+380933000001', 5.00),
  ('Гаврилюк', 'Оксана', 'Петрівна', '+380933000002', 4.50),
  ('Левченко', 'Сергій', 'Миколайович', '+380933000003', 6.00),
  ('Соколов', 'Вадим', 'Олександрович', '+380933000004', 5.50),
  ('Козак', 'Вікторія', 'Іванівна', '+380933000005', 4.00),
  ('Кравчук', 'Євген', 'Сергійович', '+380933000006', 5.00),
  ('Олійник', 'Аліна', 'Дмитрівна', '+380933000007', 3.50),
  ('Швець', 'Олександр', 'Юрійович', '+380933000008', 5.25),
  ('Бєлов', 'Артур', 'Максимович', '+380933000009', 4.75),
  ('Назаренко', 'Марина', 'Василівна', '+380933000010', 6.50);

-- 5. application (10 записів)
INSERT INTO application (tenant_id, property_id, submission_date, status) VALUES
  (1, 1, '2026-11-01', 'APPROVED'),
  (2, 2, '2026-11-03', 'PENDING'),
  (3, 3, '2026-11-05', 'APPROVED'),
  (4, 4, '2026-11-07', 'NEW'),
  (5, 5, '2026-11-09', 'APPROVED'),
  (6, 6, '2026-11-11', 'REJECTED'),
  (7, 7, '2026-11-13', 'APPROVED'),
  (8, 8, '2026-11-15', 'PENDING'),
  (9, 9, '2026-11-17', 'APPROVED'),
  (10, 10, '2026-11-19', 'CANCELLED');

-- 6. lease_agreement (10 записів)
INSERT INTO lease_agreement (property_id, tenant_id, realtor_id, start_date, end_date, rental_amount) VALUES
  (1, 1, 1, '2026-12-01', '2027-05-31', 22000.00),
  (2, 2, 2, '2026-12-01', '2027-11-30', 25000.00),
  (3, 3, 3, '2026-12-05', '2027-06-05', 18500.00),
  (4, 4, 4, '2026-12-10', '2027-12-10', 16000.00),
  (5, 5, 5, '2026-12-01', '2027-08-31', 21000.00),
  (6, 6, 6, '2026-12-02', '2027-04-02', 14500.00),
  (7, 7, 7, '2026-12-01', '2027-11-30', 15000.00),
  (8, 8, 8, '2026-12-15', '2027-06-15', 13500.00),
  (9, 9, 9, '2026-12-01', '2027-05-31', 11000.00),
  (10, 10, NULL, '2026-12-20', '2027-12-20', 12500.00);