/**
 * Репозиторій аналітичних запитів (об'єднано з scenario_5 та scenario_10).
 * Жоден запит не видалено.
 */
export class AnalyticsRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  // --- scenario_5: getOwnerRentalAnalytics ---
  async getOwnerRentalAnalytics(data) {
    const { minTotalRental = 0 } = data;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const rows = await tx.$queryRaw`
          SELECT
            po.owner_id,
            po.last_name,
            po.first_name,
            COUNT(la.lease_id)::int AS lease_count,
            SUM(la.rental_amount)::numeric AS total_rental_amount,
            AVG(la.rental_amount)::numeric AS avg_rental_amount
          FROM property_owner AS po
          JOIN property AS p
            ON po.owner_id = p.owner_id
          JOIN lease_agreement AS la
            ON p.property_id = la.property_id
          GROUP BY
            po.owner_id,
            po.last_name,
            po.first_name
          HAVING SUM(la.rental_amount) >= ${minTotalRental}
          ORDER BY
            total_rental_amount DESC,
            po.owner_id ASC;
        `;

        return {
          items: rows,
          count: rows.length,
        };
      });
    } catch (err) {
      if (err?.code === "P2010" || err?.code === "42883") {
        throw new Error("Помилка виконання аналітичного SQL-запиту");
      }

      throw err;
    }
  }

  // --- scenario_10: realtorMonthlyIncome, topPropertiesByCity ---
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
