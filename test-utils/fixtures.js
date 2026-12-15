// Тестові дані. Кожен тестовий файл має власний tag, бо node --test запускає файли паралельно.
export function createFixtures(prisma, tag) {
  const city = `Місто_${tag}`;
  let counter = 0;
  const phone = () => `+38${tag}${String(++counter).padStart(3, "0")}`;
  const person = { last_name: `Тест${tag}`, first_name: "Іван" };

  return {
    city,
    async cleanup() {
      const own = { property: { city } };
      await prisma.lease_agreement.deleteMany({ where: own });
      await prisma.application.deleteMany({ where: own });
      await prisma.property.deleteMany({ where: { city } });
      const byPhone = { phone_number: { startsWith: `+38${tag}` } };
      await prisma.tenant.deleteMany({ where: byPhone });
      await prisma.realtor.deleteMany({ where: byPhone });
      await prisma.property_owner.deleteMany({ where: byPhone });
    },
    async property() {
      const number = phone();
      const owner = await prisma.property_owner.create({
        data: { ...person, phone_number: number, passport_data: number.slice(-9) },
      });
      return prisma.property.create({
        data: { owner_id: owner.owner_id, city, street: "вул. Тестова", building_number: "1" },
      });
    },
    tenant: () => prisma.tenant.create({ data: { ...person, phone_number: phone() } }),
    realtor: (commission_rate = 10) =>
      prisma.realtor.create({ data: { ...person, phone_number: phone(), commission_rate } }),
    application: (tenant, property) =>
      prisma.application.create({
        data: {
          tenant_id: tenant.tenant_id,
          property_id: property.property_id,
          submission_date: new Date("2030-01-01"),
          status: "PENDING",
        },
      }),
    lease: (tenant, property, start, end, amount = 1000, realtor = null) =>
      prisma.lease_agreement.create({
        data: {
          tenant_id: tenant.tenant_id,
          property_id: property.property_id,
          realtor_id: realtor?.realtor_id ?? null,
          start_date: new Date(start),
          end_date: new Date(end),
          rental_amount: amount,
        },
      }),
  };
}
