CREATE TABLE "assistant_usage" (
    "id" SERIAL NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "conversacion_id" TEXT NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assistant_usage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "assistant_usage_usuario_id_creado_en_idx"
    ON "assistant_usage"("usuario_id", "creado_en");

CREATE INDEX "assistant_usage_usuario_id_conversacion_id_creado_en_idx"
    ON "assistant_usage"("usuario_id", "conversacion_id", "creado_en");

CREATE INDEX "assistant_usage_creado_en_idx"
    ON "assistant_usage"("creado_en");

ALTER TABLE "assistant_usage"
    ADD CONSTRAINT "assistant_usage_usuario_id_fkey"
    FOREIGN KEY ("usuario_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
