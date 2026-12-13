export class ScenarioAnalyticsRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async getOwnerRentalAnalytics(data) {
    const { minTotalRental = 0, limit = 20, offset = 0 } = data;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const rows = await tx.$queryRaw`
          SELECT
            po.owner_id,
            po.last_name,
            po.first_name,
            COUNT(la.lease_id)::int AS lease_count,
            COALESCE(SUM(la.rental_amount), 0)::numeric AS total_rental_amount,
            COALESCE(AVG(la.rental_amount), 0)::numeric AS avg_rental_amount,
            RANK() OVER (
              ORDER BY COALESCE(SUM(la.rental_amount), 0) DESC
            )::int AS revenue_rank
          FROM property_owner AS po
          LEFT JOIN property AS p
            ON po.owner_id = p.owner_id
          LEFT JOIN lease_agreement AS la
            ON p.property_id = la.property_id
          GROUP BY
            po.owner_id,
            po.last_name,
            po.first_name
          HAVING COALESCE(SUM(la.rental_amount), 0) >= ${minTotalRental}
          ORDER BY
            total_rental_amount DESC,
            po.owner_id ASC
          LIMIT ${limit} OFFSET ${offset};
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
}