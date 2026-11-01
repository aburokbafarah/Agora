-- closure-v1 portable local foundation. No auth.users or application password store.
CREATE SCHEMA agora AUTHORIZATION agora_owner;
REVOKE ALL ON SCHEMA agora FROM PUBLIC;
CREATE DOMAIN agora.exact_number AS numeric
 CHECK (VALUE IS NULL OR (VALUE NOT IN ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric) AND scale(VALUE)<=9));
CREATE TABLE agora.dataset (
 dataset_id text PRIMARY KEY, name text NOT NULL CHECK(name<>''), namespace text NOT NULL UNIQUE,
 publisher text NOT NULL CHECK(publisher<>''));
CREATE TABLE agora.dataset_version (
 version_id text PRIMARY KEY,dataset_id text NOT NULL REFERENCES agora.dataset,
 captured_at timestamptz NOT NULL,geographic_basis text NOT NULL,release_label text NOT NULL,
 declared_crs text CHECK(declared_crs IS NULL OR declared_crs='EPSG:4269'));
CREATE TABLE agora.source_asset (
 asset_id text PRIMARY KEY,version_id text NOT NULL REFERENCES agora.dataset_version,
 asset_name text NOT NULL,byte_count bigint NOT NULL CHECK(byte_count>0),format text NOT NULL,
 raw_path text NOT NULL UNIQUE,role text NOT NULL,sha256 text NOT NULL CHECK(sha256 ~ '^[0-9a-f]{64}$'),
 url text NOT NULL CHECK(url ~ '^https?://' AND url !~* '[?&](key|api_key|token)=[A-Za-z0-9_-]{12,}'),
 UNIQUE(version_id,asset_name));
CREATE TABLE agora.source_record (
 record_id text PRIMARY KEY,asset_id text NOT NULL REFERENCES agora.source_asset,
 disposition text NOT NULL CHECK(disposition IN('accepted','accepted_reference_geometry')),
 reason text,row_ordinal integer NOT NULL CHECK(row_ordinal>0),source_key text NOT NULL
 CHECK(jsonb_typeof(source_key::jsonb)='object'),
 UNIQUE(asset_id,source_key),UNIQUE(asset_id,row_ordinal));
CREATE TABLE agora.geography (
 geography_id text PRIMARY KEY,namespace text NOT NULL CHECK(namespace='US_CENSUS'),
 geo_type text NOT NULL CHECK(geo_type IN('state','county','tract')),
 definition_vintage text NOT NULL CHECK(definition_vintage ~ '^[0-9]{4}$'),
 geoid text NOT NULL CHECK(geoid ~ '^[0-9]+$'),
 parent_geography_id text REFERENCES agora.geography DEFERRABLE INITIALLY DEFERRED,
 UNIQUE(namespace,geo_type,definition_vintage,geoid),
 CHECK(geography_id='geo:'||definition_vintage||':'||geo_type||':'||geoid),
 CHECK((geo_type='state' AND length(geoid)=2 AND parent_geography_id IS NULL)
 OR (geo_type='county' AND length(geoid)=5 AND parent_geography_id IS NOT NULL)
 OR (geo_type='tract' AND length(geoid)=11 AND parent_geography_id IS NOT NULL)));
CREATE TABLE agora.uncertainty_method (
 method_id text PRIMARY KEY CHECK(method_id IN('acs_moe_90','cdc_simulation_95')),
 confidence_level agora.exact_number NOT NULL CHECK(confidence_level>0 AND confidence_level<1),description text NOT NULL);
CREATE TABLE agora.period (
 period_id text PRIMARY KEY,period_kind text NOT NULL CHECK(period_kind IN('survey_reference_year','acs_five_year')),
 start_date date NOT NULL,end_date date NOT NULL CHECK(end_date>=start_date),label text NOT NULL,
 UNIQUE(period_kind,start_date));
CREATE TABLE agora.indicator (
 indicator_id text PRIMARY KEY,namespace text NOT NULL CHECK(namespace IN('ACS','CDC_PLACES')),
 code text NOT NULL,definition_version text NOT NULL,label text NOT NULL,definition text NOT NULL,
 universe text NOT NULL CHECK(universe<>''),unit text NOT NULL CHECK(unit IN('persons','USD_2024','USD_per_month','renter_occupied_housing_units','percent')),
 case_definition_period text NOT NULL,definition_url text NOT NULL CHECK(definition_url ~ '^https://'),
 interpretation_limit text NOT NULL,value_kind text NOT NULL CHECK(value_kind IN('source_estimate','modeled_prevalence')),
 definition_asset_id text NOT NULL REFERENCES agora.source_asset,
 UNIQUE(namespace,code,definition_version),
 CHECK((namespace='CDC_PLACES' AND code IN('ACCESS2','DIABETES','OBESITY','MHLTH','LACKTRPT','HOUSINSECU') AND unit='percent' AND value_kind='modeled_prevalence') OR
 (namespace='ACS' AND code IN('B01003_001','B19013_001','B25064_001','B25070_001','B25070_002','B25070_003','B25070_004','B25070_005','B25070_006','B25070_007','B25070_008','B25070_009','B25070_010','B25070_011') AND value_kind='source_estimate')));
CREATE TABLE agora.observation_series (
 series_id text PRIMARY KEY,version_id text NOT NULL REFERENCES agora.dataset_version,
 indicator_id text NOT NULL REFERENCES agora.indicator,period_id text NOT NULL REFERENCES agora.period,
 estimate_type text NOT NULL CHECK(estimate_type IN('CrdPrv','acs5_estimate')),
 method_id text NOT NULL REFERENCES agora.uncertainty_method,
 UNIQUE(version_id,indicator_id,estimate_type));
CREATE TABLE agora.evidence (
 evidence_id text PRIMARY KEY,evidence_kind text NOT NULL CHECK(evidence_kind IN('observation','crash_record')));
CREATE TABLE agora.observation (
 evidence_id text PRIMARY KEY REFERENCES agora.evidence,
 geography_id text NOT NULL REFERENCES agora.geography,
 series_id text NOT NULL REFERENCES agora.observation_series,
 value agora.exact_number,quality_status text NOT NULL CHECK(quality_status IN('exact','unavailable','suppressed','not_applicable','missing','top_coded','bottom_coded')),
 censor_threshold agora.exact_number,source_record_id text NOT NULL REFERENCES agora.source_record,
 moe agora.exact_number CHECK(moe>=0),moe_status text NOT NULL CHECK(moe_status IN('exact','moe_unavailable','moe_unavailable_censored_median','not_provided','missing','suppressed','not_applicable')),
 ci_low agora.exact_number,ci_high agora.exact_number,
 UNIQUE(series_id,geography_id),
 CHECK((quality_status='exact' AND value IS NOT NULL AND value>=0) OR (quality_status<>'exact' AND value IS NULL)),
 CHECK((quality_status IN('top_coded','bottom_coded') AND censor_threshold IS NOT NULL AND censor_threshold>=0) OR (quality_status NOT IN('top_coded','bottom_coded') AND censor_threshold IS NULL)),
 CHECK((moe_status='exact' AND moe IS NOT NULL) OR (moe_status<>'exact' AND moe IS NULL)),
 CHECK((ci_low IS NULL AND ci_high IS NULL) OR (ci_low IS NOT NULL AND ci_high IS NOT NULL AND value IS NOT NULL AND ci_low<=value AND value<=ci_high)));
CREATE TABLE agora.geography_boundary (
 geography_id text NOT NULL REFERENCES agora.geography,
 version_id text NOT NULL REFERENCES agora.dataset_version,
 source_record_id text NOT NULL UNIQUE REFERENCES agora.source_record,
 geometry_status text NOT NULL CHECK(geometry_status IN('valid','repaired_make_valid')),
 geometry_wkb bytea NOT NULL CHECK(octet_length(geometry_wkb)>=21 AND get_byte(geometry_wkb,0) IN(0,1)),
 internal_latitude agora.exact_number NOT NULL CHECK(internal_latitude BETWEEN -90 AND 90),
 internal_longitude agora.exact_number NOT NULL CHECK(internal_longitude BETWEEN -180 AND 180),
 label text NOT NULL,land_area_m2 bigint NOT NULL CHECK(land_area_m2>=0),water_area_m2 bigint NOT NULL CHECK(water_area_m2>=0),
 PRIMARY KEY(geography_id,version_id));
CREATE TABLE agora.crash_record (
 evidence_id text PRIMARY KEY REFERENCES agora.evidence,
 version_id text NOT NULL REFERENCES agora.dataset_version,
 st_case text NOT NULL CHECK(st_case ~ '^18[0-9]{4}$'),occurred_on date NOT NULL,
 county_geography_id text REFERENCES agora.geography,
 fatalities smallint NOT NULL CHECK(fatalities>0),hour smallint CHECK(hour BETWEEN 0 AND 23),minute smallint CHECK(minute BETWEEN 0 AND 59),
 source_record_id text NOT NULL UNIQUE REFERENCES agora.source_record,UNIQUE(version_id,st_case));
CREATE TABLE agora.location (
 location_id text PRIMARY KEY,city text NOT NULL,state text NOT NULL,country text NOT NULL CHECK(country ~ '^[A-Z]{2}$'),
 latitude agora.exact_number CHECK(latitude BETWEEN -90 AND 90),longitude agora.exact_number CHECK(longitude BETWEEN -180 AND 180),
 UNIQUE(city,state,country));
CREATE TABLE agora.app_user (
 user_id uuid PRIMARY KEY,auth_subject uuid,username text,display_name text NOT NULL,
 account_state text NOT NULL CHECK(account_state IN('active','suspended','closing','deleted')),
 bio text,latitude agora.exact_number CHECK(latitude BETWEEN -90 AND 90),longitude agora.exact_number CHECK(longitude BETWEEN -180 AND 180),
 map_visibility text NOT NULL CHECK(map_visibility IN('hidden','city_only','approximate')),joined_on timestamptz NOT NULL,
 location_id text REFERENCES agora.location,
 CHECK(username IS NULL OR username ~ '^[a-z0-9_]{3,32}$'),
 CHECK((account_state='deleted' AND auth_subject IS NULL AND username IS NULL AND bio IS NULL AND location_id IS NULL AND latitude IS NULL AND longitude IS NULL AND display_name='Deleted user' AND map_visibility='hidden')
 OR (account_state<>'deleted' AND auth_subject IS NOT NULL AND username IS NOT NULL)));
CREATE UNIQUE INDEX app_user_subject_present ON agora.app_user(auth_subject) WHERE auth_subject IS NOT NULL;
CREATE UNIQUE INDEX app_user_username_present ON agora.app_user(username) WHERE username IS NOT NULL;
CREATE TABLE agora.admin (user_id uuid PRIMARY KEY REFERENCES agora.app_user,role_active boolean NOT NULL);
CREATE TABLE agora.issue (
 issue_id text PRIMARY KEY,title text NOT NULL CHECK(title<>''),description text NOT NULL CHECK(description<>''),
 created_at timestamptz NOT NULL,poster_id uuid NOT NULL REFERENCES agora.app_user,
 content_origin text NOT NULL CHECK(content_origin IN('administrator_curated','user_authored')),
 publication_state text NOT NULL CHECK(publication_state IN('draft','pending_review','published','archived')),
 publisher_id uuid REFERENCES agora.admin,published_at timestamptz,
 CHECK((publisher_id IS NULL)=(published_at IS NULL)),
 CHECK(publication_state<>'published' OR publisher_id IS NOT NULL));
CREATE TABLE agora.local_issue (
 issue_id text PRIMARY KEY REFERENCES agora.issue,status text NOT NULL CHECK(status IN('open','in_progress','resolved')),
 photo_url text,location_id text REFERENCES agora.location);
-- No LocalIssue/WorldIssue totality or exclusivity assertion is introduced.
CREATE TABLE agora.category (category_id text PRIMARY KEY,name text NOT NULL UNIQUE,description text NOT NULL);
CREATE TABLE agora.belongs_to (
 issue_id text NOT NULL REFERENCES agora.issue ON DELETE CASCADE,
 category_id text NOT NULL REFERENCES agora.category,PRIMARY KEY(issue_id,category_id));
CREATE TABLE agora.local_issue_geography (
 issue_id text NOT NULL REFERENCES agora.local_issue,geography_id text NOT NULL REFERENCES agora.geography,
 reviewer_id uuid NOT NULL REFERENCES agora.admin,source_url text,note text NOT NULL CHECK(note<>''),reviewed_at timestamptz NOT NULL,
 PRIMARY KEY(issue_id,geography_id));
CREATE TABLE agora.issue_evidence (
 issue_id text NOT NULL REFERENCES agora.issue,evidence_id text NOT NULL REFERENCES agora.evidence,
 author_id uuid NOT NULL REFERENCES agora.app_user,rationale text NOT NULL CHECK(rationale<>''),linked_at timestamptz NOT NULL,
 PRIMARY KEY(issue_id,evidence_id));
CREATE TABLE agora.comment (
 comment_id text PRIMARY KEY,issue_id text NOT NULL REFERENCES agora.issue,
 author_id uuid NOT NULL REFERENCES agora.app_user,body text,created_at timestamptz NOT NULL,
 visibility_state text NOT NULL CHECK(visibility_state IN('visible','hidden','tombstoned')),
 CHECK((visibility_state='tombstoned' AND body IS NULL) OR (visibility_state<>'tombstoned' AND body IS NOT NULL AND body<>'')));
CREATE TABLE agora.geography_compatibility (
 compatibility_id text PRIMARY KEY,source_version_id text NOT NULL REFERENCES agora.dataset_version,
 geography_id text NOT NULL REFERENCES agora.geography,target_version_id text NOT NULL REFERENCES agora.dataset_version,
 operation text NOT NULL CHECK(operation IN('identifier_link','display','compare','aggregate')),
 policy_revision text NOT NULL CHECK(policy_revision ~ '^[0-9a-f]{64}$'),
 decision text NOT NULL CHECK(decision IN('proposed','approved','revoked')),
 valid_from timestamptz NOT NULL,valid_until timestamptz NOT NULL,
 reviewer_id uuid REFERENCES agora.admin,rationale text NOT NULL CHECK(rationale<>''),
 CHECK(valid_until>valid_from AND valid_until-valid_from<=interval '90 days'),
 CHECK(decision<>'approved' OR reviewer_id IS NOT NULL),
 UNIQUE(source_version_id,geography_id,target_version_id,operation,policy_revision));
-- Bounded lookup indexes beyond PK/alternate-key indexes.
CREATE INDEX observation_geography_series ON agora.observation(geography_id,series_id);
CREATE INDEX observation_source_record ON agora.observation(source_record_id);
CREATE INDEX source_record_asset ON agora.source_record(asset_id);
CREATE INDEX geography_parent ON agora.geography(parent_geography_id);
CREATE INDEX crash_county_capture ON agora.crash_record(county_geography_id,version_id);
CREATE INDEX issue_evidence_reverse ON agora.issue_evidence(evidence_id);
CREATE INDEX comment_issue ON agora.comment(issue_id);
REVOKE ALL ON ALL TABLES IN SCHEMA agora FROM PUBLIC;
