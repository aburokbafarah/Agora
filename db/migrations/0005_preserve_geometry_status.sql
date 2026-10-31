-- Actual accepted geometry token is valid_original; preserve it, do not recode data.
ALTER TABLE agora.geography_boundary DROP CONSTRAINT geography_boundary_geometry_status_check;
ALTER TABLE agora.geography_boundary ADD CONSTRAINT geography_boundary_geometry_status_check
 CHECK(geometry_status IN('valid_original','repaired_make_valid'));
