ALTER TABLE "chunks" ADD COLUMN "embedding_profile_id" uuid;--> statement-breakpoint
ALTER TABLE "chunks" ADD CONSTRAINT "chunks_embedding_profile_id_embedding_profiles_id_fk" FOREIGN KEY ("embedding_profile_id") REFERENCES "public"."embedding_profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chunks_embedding_profile_idx" ON "chunks" USING btree ("embedding_profile_id");--> statement-breakpoint
ALTER TABLE "chunks" ADD CONSTRAINT "chunks_token_count_positive" CHECK ("chunks"."token_count" is null or "chunks"."token_count" > 0);