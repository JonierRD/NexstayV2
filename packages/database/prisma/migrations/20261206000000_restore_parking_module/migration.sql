-- Restaura el modulo de parqueadero removido en 20261019110000_remove_parking_module.
-- Es idempotente: algunas bases (como la local) ya tienen las tablas porque
-- fueron creadas por la rama de trabajo, y no deben romper al aplicar la migracion.

DO $$ BEGIN
    CREATE TYPE "ParkingBillingType" AS ENUM ('DIARIO', 'MENSUAL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ParkingStatus" AS ENUM ('ACTIVO', 'CERRADO');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "tipos_vehiculo_parqueadero" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "tarifa_diaria" DECIMAL(65,30) NOT NULL,
    "tarifa_mensual" DECIMAL(65,30) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "tipos_vehiculo_parqueadero_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "movimientos_parqueadero" (
    "id" SERIAL NOT NULL,
    "cliente_id" INTEGER,
    "placa" TEXT NOT NULL,
    "marca" TEXT NOT NULL,
    "tipo_vehiculo_id" INTEGER NOT NULL,
    "tipo_cobro" "ParkingBillingType" NOT NULL,
    "estado" "ParkingStatus" NOT NULL DEFAULT 'ACTIVO',
    "ingreso" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "salida" TIMESTAMP(3),
    "cliente" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "es_huesped" BOOLEAN NOT NULL DEFAULT false,
    "hospedaje_id" INTEGER,
    "tarifa_aplicada" DECIMAL(65,30) NOT NULL,
    "valor" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "pagado" BOOLEAN NOT NULL DEFAULT false,
    "notas" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "movimientos_parqueadero_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tipos_vehiculo_parqueadero_nombre_key" ON "tipos_vehiculo_parqueadero"("nombre");
CREATE INDEX IF NOT EXISTS "movimientos_parqueadero_estado_ingreso_idx" ON "movimientos_parqueadero"("estado", "ingreso");
CREATE INDEX IF NOT EXISTS "movimientos_parqueadero_placa_estado_idx" ON "movimientos_parqueadero"("placa", "estado");
CREATE INDEX IF NOT EXISTS "movimientos_parqueadero_cliente_id_idx" ON "movimientos_parqueadero"("cliente_id");

DO $$ BEGIN
    ALTER TABLE "movimientos_parqueadero" ADD CONSTRAINT "movimientos_parqueadero_tipo_vehiculo_id_fkey" FOREIGN KEY ("tipo_vehiculo_id") REFERENCES "tipos_vehiculo_parqueadero"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "movimientos_parqueadero" ADD CONSTRAINT "movimientos_parqueadero_hospedaje_id_fkey" FOREIGN KEY ("hospedaje_id") REFERENCES "hospedajes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "movimientos_parqueadero" ADD CONSTRAINT "movimientos_parqueadero_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
