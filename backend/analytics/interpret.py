"""Deterministic supported-language parser, not text-to-SQL or a general chatbot.

Only this module creates plans. User text never becomes a SQL identifier/expression.
Unknown qualifiers, multiple tasks and conflicting area selections fail closed.
"""
from dataclasses import asdict, dataclass
from pathlib import Path
import json
import re

COUNTIES = json.loads((Path(__file__).parent / 'counties.json').read_text())
MEASURES = {
    'HOUSINSECU': ('housing insecurity', 'housing insecurity', 'housing'),
    'MHLTH': ('frequent mental distress', 'frequent mental distress', 'mental health', 'mental distress'),
    'LACKTRPT': ('lack of reliable transportation', 'lack of reliable transportation', 'transportation'),
    'ACCESS2': ('adults aged 18–64 without health insurance', 'lack of health insurance', 'uninsured rate', 'uninsured'),
    'DIABETES': ('diagnosed diabetes', 'diagnosed diabetes', 'diabetes'),
    'OBESITY': ('obesity', 'obesity'),
    'B01003_001': ('population', 'population'),
    'B19013_001': ('median household income', 'median household income', 'median income', 'income'),
    'B25064_001': ('median gross rent', 'median gross rent', 'median rent', 'rent'),
}
EXAMPLES = [
    'Summarize housing insecurity across Indiana counties',
    'Which 5 Indiana counties have the highest housing insecurity?',
    'Compare housing insecurity in St. Joseph County with other Indiana counties',
    'Is housing insecurity correlated with mental health across tracts in St. Joseph County?',
    'What is the total population across tracts in St. Joseph County?',
    'Show the trend in median income in tract 18141000100',
]


@dataclass(frozen=True)
class Plan:
    operation: str
    measures: tuple[str, ...]
    area: str | None
    geography: str
    year: int | None = None
    direction: str = 'highest'
    limit: int = 5


def clarification(code, message):
    return {'status': 'needs_clarification', 'code': code, 'message': message,
            'examples': EXAMPLES, 'plan': None}


def describe(plan):
    """Plain-language review text; statistical definitions still come from SQL."""
    measures = ' and '.join(MEASURES[code][0] for code in plan['measures'])
    area = plan['area']
    focus = COUNTIES.get(area, ('County ' if len(area)==5 else 'Census tract ') + area) if area else None
    cohort = ('Indiana counties' if plan['geography']=='county' else
              'tracts in ' + COUNTIES.get(area[:5], 'the selected tract’s parent county'))
    period = f"reference window ending in {plan['year']}" if plan['year'] else 'latest compatible loaded reference window'
    op = plan['operation']
    if op=='comparison':
        action=f'Compare {measures} for {focus} with {cohort}; the cohort includes the selected area'
    elif op=='trend':
        return f'Examine observed, compatible, non-overlapping reference windows for {measures} in {focus}; no trend is reported from a single window.'
    elif op=='correlation':
        action=f'Calculate exploratory area-level Pearson correlation between {measures} across {cohort}'
    elif op=='ranking':
        action=f"List up to {plan['limit']} {plan['direction']} available {measures} point estimates across {cohort}"
    elif op=='total':
        action=f'Sum available population estimates across {cohort}, reporting incomplete coverage explicitly'
    else:
        action=f'Summarize the distribution of {measures} across {cohort}, not a pooled population estimate'
    return action + '; ' + period + '.'


def interpret(question, area=None):
    if not isinstance(question, str) or not 1 <= len(question) <= 500 or not question.strip():
        return clarification('invalid_question', 'Enter one question of 1 to 500 characters.')
    if area is not None and (not isinstance(area, str) or not re.fullmatch(r'18[0-9]{3}(?:[0-9]{6})?', area)):
        return clarification('invalid_area', 'Select an Indiana county or a tract using its GEOID.')
    text = re.sub(r'\s+',' ',question.casefold()).strip().rstrip('?.')
    if any(ord(c) < 32 for c in question) or any(c in text for c in (';', '`', '\\', '/*', '--')):
        return clarification('unsupported_syntax', 'Use a plain-language question, not SQL or commands.')
    if re.search(r'\b(select|drop|delete|insert|update|alter|union|grant|execute)\b', text):
        return clarification('unsupported_syntax', 'SQL and database commands are not accepted.')
    if re.search(r'\b(cause\w*|effect\w*|impact\w*|predict\w*|forecast\w*|why|will)\b', text):
        return clarification('unsupported_inference', 'This engine describes area estimates; it cannot infer causes, forecast or measure intervention effects.')
    if re.search(r'\b(crash\w*|fatalit\w*|road safety|volunteer\w*|participation|upload\w*)\b', text):
        return clarification('unsupported_data', 'This engine uses curated CDC/ACS observations. Crash counts remain in the existing road-safety feature; arbitrary uploads and participation analysis are not supported.')
    if (re.search(r'\b(health insurance|insurance coverage|insured)\b',text)
            and not re.search(r'\b(lack of health insurance|uninsured)\b',text)):
        return clarification('ambiguous_insurance_measure', 'The stored measure is adults aged 18–64 WITHOUT health insurance, not insurance coverage. Ask for the uninsured rate explicitly.')

    found = set()
    # Longest alias first so "median household income" is not partially parsed.
    aliases = sorted([(alias.casefold(), code) for code, names in MEASURES.items()
                      for alias in (*names[1:], code)], key=lambda p: -len(p[0]))
    for alias, code in aliases:
        pattern = r'(?<![a-z0-9_])' + re.escape(alias) + r'(?![a-z0-9_])'
        if re.search(pattern, text):
            found.add(code)
            text = re.sub(pattern, ' metric ', text)
    if not found:
        return clarification('unknown_measure', 'Name a supported measure, such as housing insecurity, mental health, population, income or rent.')
    named = set()
    for geoid, name in COUNTIES.items():
        bare = name.removesuffix(' County').casefold()
        names = [re.escape(bare) + r'\s+county']
        if bare == 'st. joseph':
            names += [r'st\s+joseph\s+county', r'saint\s+joseph\s+county']
        pattern = r'\b(?:' + '|'.join(names) + r')\b'
        if re.search(pattern, text):
            named.add(geoid)
            text = re.sub(pattern, ' place ', text)
    for geoid in re.findall(r'\b18[0-9]{3}(?:[0-9]{6})?\b', text):
        named.add(geoid)
        text = re.sub(r'\b' + geoid + r'\b', ' place ', text)
    if len(named) > 1 or (named and area and area not in named):
        return clarification('conflicting_areas', 'Use one selected area. This version compares an area with its peers, not two named areas.')
    focus = next(iter(named), area)
    years = set(re.findall(r'\b(?:19|20)[0-9]{2}\b', text))
    if len(years) > 1:
        return clarification('multiple_years', 'Ask for one reference year, or a trend without a year filter.')
    year = int(next(iter(years))) if years else None
    if year and not re.search(r'\b(?:in|for|year|reference)\s+'+str(year)+r'\b',text):
        return clarification('ambiguous_year', 'Use “in 2023” or “reference year 2023” for a reference year; a ranking limit must be 1 to 20.')
    for value in years:
        text = re.sub(r'\b' + value + r'\b', ' year ', text)
    correlation = bool(re.search(r'\b(correlat\w*|relationship|associated|association)\b', text))
    trend = bool(re.search(r'\b(trend\w*|over time|changed over time)\b', text))
    ranking = bool(re.search(r'\b(highest|lowest|top|bottom)\b', text))
    comparison = bool(re.search(r'\b(compare|comparison|versus|vs|peers)\b', text))
    total = bool(re.search(r'\b(sum|total)\b', text))
    summary = bool(re.search(r'\b(summar\w*|describe|distribution|median|average|mean|minimum|maximum)\b', text))
    operations = [name for name, yes in [('correlation',correlation),('trend',trend),
                  ('ranking',ranking),('comparison',comparison),('total',total)] if yes]
    if len(operations) != 1 and not (not operations and summary):
        return clarification('ambiguous_operation', 'Ask for one summary, ranking, peer comparison, correlation, population total or trend.')
    operation = operations[0] if operations else 'summary'
    if len(found) != (2 if operation == 'correlation' else 1):
        return clarification('ambiguous_measures', 'A correlation needs exactly two measures; other operations need exactly one.')
    if operation == 'total' and found != {'B01003_001'}:
        return clarification('invalid_total', 'Only population counts can be summed. Percentages and area medians must not be added.')
    if re.search(r'\b(average|mean)\b', text):
        return clarification('invalid_average', 'Unweighted area averages are not population prevalence or a pooled income/rent median. Ask for a distribution summary instead.')
    if re.search(r'\b(highest|top)\b', text) and re.search(r'\b(lowest|bottom)\b', text):
        return clarification('ambiguous_direction', 'Request either highest or lowest, not both.')
    if summary and operations:
        return clarification('multiple_operations', 'Ask for a summary separately from other operations.')
    if operation == 'trend' and year:
        return clarification('trend_year_filter', 'A trend needs multiple periods; remove the single-year filter.')
    if operation == 'trend' and any(not code.startswith('B') for code in found):
        return clarification('cdc_trend_not_supported', 'The loaded CDC snapshot is not an approved local time series. A change in modeled prevalence cannot establish an intervention effect.')
    tracts = bool(re.search(r'\b(tracts?|neighborhoods?)\b', text))
    counties = bool(re.search(r'\bcounties\b', text))
    if tracts and counties:
        return clarification('mixed_geographic_grains', 'Use either tracts within one county or Indiana counties, not both.')
    if operation in ('comparison','trend'):
        if not focus:
            return clarification('area_required', 'Select the county or tract whose estimate you want to examine.')
        geography = 'tract' if len(focus) == 11 else 'county'
        if (tracts and geography != 'tract') or (counties and geography != 'county'):
            return clarification('mixed_geographic_grains', 'The requested peer type must match the selected area.')
    else:
        geography = 'tract' if tracts or (focus and not counties) else 'county'
        if geography == 'tract' and not focus:
            return clarification('county_required', 'Choose a county to define the tract comparison group.')
        if geography == 'county' and focus:
            return clarification('ambiguous_scope', 'For a single county versus other counties, ask Compare. For its neighborhoods, ask across tracts in that county.')
        if not focus and not re.search(r'\bindiana\b', text):
            return clarification('area_required', 'Specify Indiana counties or select a county for tract analysis.')
    if geography=='county' and any(code.startswith('B') for code in found):
        return clarification('unsupported_measure_geography', 'The current ACS import contains tract observations, not county estimates. Ask across tracts in one county, or select a tract for comparison or trends.')
    numbers = re.findall(r'\b[0-9]+\b', text)
    if numbers and (operation != 'ranking' or len(numbers) != 1 or not 1 <= int(numbers[0]) <= 20):
        return clarification('unsupported_filter', 'Only a ranking limit of 1 to 20 is supported; do not silently add numeric thresholds.')
    limit = int(numbers[0]) if numbers else 5
    # Fail closed on qualifiers the parser does not implement (e.g. "women", "2020 boundaries").
    words = set(re.findall(r'[a-z_]+', text))
    allowed = set(('metric place year summarize summary summarise describe distribution give me a an the of '
        'show what is are which how does has have with in across among within for by and between '
        'indiana county counties tract tracts neighborhood neighborhoods other all to '
        'compare comparison versus vs peers correlated correlate correlation relationship associated association '
        'trend trends change changed over time highest lowest top bottom sum total median minimum maximum '
        'latest reference').split())
    if (words - allowed or text.count('metric') != len(found)
            or re.search(r'[^a-z0-9_\s,?\-]', text)):
        return clarification('unsupported_qualifier', 'Some wording or filters are unsupported. Use one of the example question patterns or select an area explicitly.')
    plan = Plan(operation, tuple(sorted(found)), focus, geography, year,
                'lowest' if re.search(r'\b(lowest|bottom)\b', text) else 'highest', limit)
    return {'status': 'ready', 'plan': asdict(plan), 'interpretation': describe(asdict(plan)),
            'message': 'Review this interpretation before using the result.',
            'examples': EXAMPLES}
