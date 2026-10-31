"""Generate field-by-field scope/mapping coverage for the completed curated release."""
import argparse
import json
from pathlib import Path
from curate import ROOT


def mapping(source, field):
    if source=='cdc':
        rules={
          'locationid':('Geography + SourceRecord','Validate 11-digit text; resolve reporting identity; no missing geography rows invented.'),
          'countyfips':('Scope validation + SourceValue','Validate code composition with tract; no patient location interpretation.'),
          'stateabbr':('Scope validation','Require IN; not an extra observation.'),
          'measureid':('Indicator.code + SourceRecord','Allow only six documentation-approved codes for initial outputs.'),
          'year':('Period through ObservationSeries + SourceValue','Preserve 2023 reference for selected measures; do not substitute 2025 release.'),
          'datavaluetypeid':('ObservationSeries.estimate_type + SourceValue','Retain CrdPrv; no synthetic age-adjusted rows.'),
          'data_value':('Observation.value + SourceValue','Finite decimal percentage; modeled point estimate, not patient data.'),
          'low_confidence_limit':('ObservationUncertainty.ci_low + SourceValue','Keep publisher interval; validate ordering.'),
          'high_confidence_limit':('ObservationUncertainty.ci_high + SourceValue','Keep publisher interval; validate ordering.'),
          'data_value_unit':('Indicator.unit + SourceValue','Verify source %; normalized unit name percent is a documented transformation.'),
          'measure':('Indicator via pinned review registry','Registry retains acquired label; raw source field stays in immutable assets.'),
          'data_value_type':('Estimate-type review/context','Raw-only label; normalized CrdPrv code retained.'),
          'data_value_footnote':('SourceValue if present','Keep original optional token; do not infer absence reason.'),
          'data_value_footnote_symbol':('SourceValue if present','Keep original optional token; do not infer suppression.')}
        return rules.get(field,('raw_only_initial_exclusion','Retain immutable raw context; not necessary for the six initial application measures. No population totals, category labels or representative points are counted as extra health observations.'))
    if source.startswith('acs:'):
        if field in ('state','county','tract'):return ('Geography + SourceRecord + SourceValue','Width-validate text; concatenate state+county+tract; join only unique reporting identities.')
        if field=='NAME':return ('SourceValue audit only','Do not overwrite TIGER boundary labels or invent Location/civic records.')
        suffix=next((s for s in ('EA','MA','E','M') if field.endswith(s)),None)
        if suffix in ('EA','MA'):return ('SourceValue + parsed quality/censor status','Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers.')
        if suffix=='E':return ('Observation + SourceValue','Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates.')
        if suffix=='M':return ('ObservationUncertainty + SourceValue','Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE.')
        return ('raw_only','Not selected; retained in immutable source asset.')
    if source in ('tiger','tiger2020_reference'):
        rules={'GEOID':('Geography + SourceRecord','One 11-digit tract identifier within 2020 definition scheme; core identity not duplicated across polygon versions.'),
               'STATEFP':('Geography hierarchy + SourceValue','Validate width; derive existing state reporting identity.'),
               'COUNTYFP':('Geography hierarchy + SourceValue','Validate width; derive county identity and local-pilot scope 18141.'),
               'TRACTCE':('Geography composition validation + SourceValue','Preserve six-digit text; never float-convert.'),
               'NAMELSAD':('GeographyBoundary.label + SourceValue','Version-specific boundary label.'),
               'ALAND':('GeographyBoundary.land_area_m2 + SourceValue','Integer m², not polygon-computed area.'),
               'AWATER':('GeographyBoundary.water_area_m2 + SourceValue','Integer m², not a derived prevalence denominator.'),
               'INTPTLAT':('GeographyBoundary.internal_latitude + SourceValue','Source internal point; not a guaranteed centroid.'),
               'INTPTLON':('GeographyBoundary.internal_longitude + SourceValue','Source internal point; not a geocoded address.')}
        return rules.get(field,('SourceValue audit/raw only','Retain raw attribute; not an initial application identity or statistical measure.'))
    if source=='irs':
        if field=='EIN':return ('Organization + SourceRecord + SourceValue','Exactly nine text digits; stable ein: identity, no float conversion/padding.')
        simple={'NAME':'name','CITY':'mailing_city','STATE':'mailing_state','NTEE_CD':'ntee_code','STATUS':'status_code','SUBSECTION':'subsection_code'}
        if field in simple:return ('OrganizationSnapshot.'+simple[field]+' + SourceValue','Retain source meaning; empty -> NULL where allowed; never infer service area, eligibility or verified civic relevance.')
        if field in ('RULING','TAX_PERIOD'):return ('OrganizationSnapshot period/status + SourceValue','Distinguish missing, 000000 zero token, valid YYYYMM and invalid tokens; do not invent a day.')
        if field in ('ASSET_AMT','INCOME_AMT','REVENUE_AMT'):return ('OrganizationSnapshot financial attribute + SourceValue','Empty != zero; finite integer-valued decimal; retain legitimate signed income/revenue.')
        if field in ('STREET','ICO','SORT_NAME','ZIP'):return ('raw_only_privacy_exclusion','No contact/residential-address fields in application snapshots or duplicated SourceValue audit output.')
        return ('raw_only_initial_exclusion','Not retained for current application use; original bytes remain private and immutable.')
    if source=='fars:accident':
        if field in ('YEAR','ST_CASE'):return ('Crash identity + SourceRecord + SourceValue','Year + six-character source case identifies event across captures; versioned facts live on CrashRecord.')
        if field in ('MONTH','DAY'):return ('CrashRecord.occurred_on + SourceValue','Validate real calendar date with source YEAR. No timestamp/timezone derived.')
        if field=='STATE':return ('Scope validation + SourceValue','Only numeric state code 18 retained; other national rows explicitly excluded by scope.')
        if field=='COUNTY':return ('CrashRecord.county_geography_id + SourceValue','Known numeric GSA county code padded to three digits under documented FARS code domain, prefixed 18. Special codes are not invented counties.')
        if field in ('HOUR','MINUTE'):return ('CrashRecord optional components + SourceValue','Known 24-hour components retained; 99 -> NULL with warning. Never create 99:99 or guess timezone.')
        if field=='FATALS':return ('CrashRecord.fatalities + SourceValue','Positive count; count crash rows separately from summed fatalities.')
        return ('raw_only_initial_exclusion','Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review.')
    raise ValueError('Unmapped source family')


def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--bundle',type=Path,required=True);args=parser.parse_args()
    columns=json.loads((args.bundle/'source_columns.json').read_text())
    rows=[]
    for source,fields in sorted(columns.items()):
        for field in fields:
            target,rule=mapping(source,field)
            rows.append({'source':source,'source_field':field,'target_or_disposition':target,'rule':rule})
    rules=json.loads((ROOT/'data/phase2_rules.json').read_text())
    document={'policy_version':rules['policy_version'],'coverage':'Every observed column in the curated release source_columns.json has an explicit mapping or raw-only disposition.',
              'fields':rows,'non_tabular_inputs':[
                {'source':'TIGER .shp/.shx/.prj','target':'GeometryLayer + CRS + GeographyBoundary.geometry_wkb_hex','rule':'Read complete geometry with PyShp, validate/explicit make_valid only if needed, retain raw NAD83. EPSG:5070 transform is validation only.'},
                {'source':'data/phase2_rules.json + docs/data/cdc_measure_acceptance.json + source dictionaries','target':'Indicator, Period, Scope, Transformation and typed interpretation rules','rule':'Documented configuration/review inputs hashed in canonical manifest; no fabricated civic activity.'},
                {'source':'acquisition manifests','target':'Dataset, DatasetVersion, SourceAsset','rule':'Pin actual captures/bytes and redacted provenance. No mandatory human uploader.'}]}
    (ROOT/'docs/data/PHASE2_MAPPING.json').write_text(json.dumps(document,indent=2,ensure_ascii=False)+'\n')
    text=['# Phase 2 source-to-target field mappings','',document['coverage'],'',
          'Initial scope: Indiana comparisons, St. Joseph County pilot, six accepted CDC measures; ACS components and two explicit rates; county-level Indiana FARS; IRS identity/snapshot facts.',
          'All original assets stay unchanged. SourceRecord retains canonical source keys and row locators; SourceValue retains selected raw tokens/annotations. Raw-only exclusions are intentional projections, never a claim of recovering omitted fields from app outputs.',
          'See data/phase2_rules.json for pinned captures and policy version, and data/manifests/curated/phase2-v1.json for file hashes/counts.','',
          '| Source | Field | Target/disposition | Rule |','|---|---|---|---|']
    text += ['| '+r['source']+' | '+r['source_field']+' | '+r['target_or_disposition']+' | '+r['rule']+' |' for r in rows]
    text += ['','## Derived rent-burden lineage','',
             '`RENT_BURDEN_GE30 = 100*(B25070_007+008+009+010)/(B25070_001-B25070_011)`.',
             '`RENT_BURDEN_GE50 = 100*B25070_010/(B25070_001-B25070_011)`.',
             'Require exact usable component estimates, positive denominator and numerator within [0,denominator]. Retain numerator, denominator, original component observation IDs and formula roles; round half-even to six decimal places. Invalid components or nonpositive denominator produce NULL rate with status. Derived MOE/CI stay NULL, explicitly not computed.','',
             'Source B25070 universe is renter-occupied housing units; the derived universe excludes the not-computed category. B25064 instead covers cash-rent units. Do not substitute one universe for the other.','',
             '## Geography/version and fanout policy','',
             'Geography identity is scheme+GEOID; versioned polygons are separate. CDC has documented 2020 reporting geography and a 2020 map-layer alignment; candidate 2024 joins are explicitly identifier-only. ACS reporting context and 2024 geometry are reviewed with the official 2024 geographic-boundaries documentation. All measured 2020/2024 shape differences remain visible; no areal interpolation or population redistribution is performed.',
             'Observation→Series and Observation→Geography joins must be many-to-one and preserve observation count. County crash summaries preaggregate crashes once by source version/year/county; they are not joined raw to health measures and do not estimate exposure or causal health effects.',
             'IRS city labels never establish service geography. No Issue/Opportunity/User/Contribution/Participation records or membership are generated.','']
    (ROOT/'docs/data/PHASE2_MAPPING.md').write_text('\n'.join(text))
    print('Wrote explicit mappings/dispositions for',len(rows),'observed source columns.')


if __name__=='__main__':main()
