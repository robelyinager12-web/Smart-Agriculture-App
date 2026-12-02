ALTER TABLE "reviews" ADD CONSTRAINT reviews_rating_range CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "reviews" ADD CONSTRAINT reviews_no_self_review CHECK ("author_id" <> "target_id");
ALTER TABLE "products" ADD CONSTRAINT products_price_positive CHECK ("price_per_unit" > 0);
ALTER TABLE "products" ADD CONSTRAINT products_qty_nonneg CHECK ("quantity_available" >= 0);
ALTER TABLE "order_items" ADD CONSTRAINT order_items_qty_positive CHECK ("quantity" > 0);
ALTER TABLE "market_prices" ADD CONSTRAINT market_prices_price_positive CHECK ("price" > 0);
ALTER TABLE "disease_detections" ADD CONSTRAINT disease_confidence_range CHECK ("confidence" BETWEEN 0 AND 1);
ALTER TABLE "users" ADD CONSTRAINT users_contact_required CHECK ("email" IS NOT NULL OR "phone" IS NOT NULL);
