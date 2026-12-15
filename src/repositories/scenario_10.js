export class Scenario10Repository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  // Комісійний дохід рієлторів по місяцях (за договорами, що почалися в цьому місяці)
  async realtorMonthlyIncome({ from, to }) {
    return this.prisma.$queryRaw`
      SELECT r.realtor_id,
             r.last_name,
             r.first_name,
             to_char(DATE_TRUNC('month', l.start_date), 'YYYY-MM') AS month,
             COUNT(*)::int AS lease_count,
             ROUND(SUM(l.rental_amount * r.commission_rate / 100), 2) AS income
      FROM lease_agreement l
      JOIN realtor r ON r.realtor_id = l.realtor_id
      WHERE l.start_date BETWEEN ${from}::date AND ${to}::date
      GROUP BY r.realtor_id, DATE_TRUNC('month', l.start_date)
      ORDER BY month, income DESC, r.realtor_id
    `;
  }

  // Топ-3 об'єкти в кожному місті за сумою орендних платежів у договорах
  async topPropertiesByCity() {
    return this.prisma.$queryRaw`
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
    `;
  }
}
