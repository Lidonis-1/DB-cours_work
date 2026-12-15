
ALTER TABLE "tenant" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);

ALTER TABLE "lease_agreement"
    ADD CONSTRAINT "lease_agreement_dates_check" CHECK ("end_date" > "start_date"),
    ADD CONSTRAINT "lease_agreement_amount_check" CHECK ("rental_amount" > 0);

ALTER TABLE "realtor"
    ADD CONSTRAINT "realtor_commission_check" CHECK ("commission_rate" BETWEEN 0 AND 100);

CREATE INDEX "property_city_idx" ON "property"("city");
CREATE INDEX "lease_agreement_property_id_start_date_end_date_idx" ON "lease_agreement"("property_id", "start_date", "end_date");
CREATE INDEX "lease_agreement_tenant_id_idx" ON "lease_agreement"("tenant_id");
CREATE INDEX "lease_agreement_realtor_id_start_date_idx" ON "lease_agreement"("realtor_id", "start_date");
