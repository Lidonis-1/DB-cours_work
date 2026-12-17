export class Scenario5Repository {
  constructor(prisma) {
    this.prisma = prisma;
  }
/*
аналітичний запит повернення статистики придбання нерухомості власником в системі
*/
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
}