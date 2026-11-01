-- This slice contains only the reviewed annual 2023 FARS capture. A later year
-- requires a separately reviewed projection/migration, never inference from labels.
ALTER TABLE agora.crash_record ADD CONSTRAINT stage3_fars_2023_capture
 CHECK(occurred_on>=date '2023-01-01' AND occurred_on<date '2024-01-01');
