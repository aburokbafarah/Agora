"""One comparison SQL implementation for existing insights and question analytics.

Legacy callers keep the original four parameters and result types. Question
analytics can pin the already-validated series instead of silently selecting a
different latest release. Only fixed SQL fragments are composed here; the series
is always a bound value, never interpolated SQL or a transaction-global setting.
"""
from pathlib import Path

SQL = Path(__file__).parent / 'sql' / 'comparison.sql'
SERIES_MARKER = '/* optional_analytics_series */'
NUMERIC_MARKER = '/* optional_analytics_numeric_guard */'


def comparison_row(c, area, measure, issue=None, *, series_id=None):
    sql = SQL.read_text()
    if series_id is None:
        # Both markers are ordinary SQL comments. Existing direct SQL users and
        # EXPLAIN tests still execute the same four-placeholder query unchanged.
        params = (measure, area, issue, issue)
    else:
        if sql.count(SERIES_MARKER) != 1 or sql.count(NUMERIC_MARKER) != 1:
            raise RuntimeError('Canonical comparison query markers changed')
        sql = sql.replace(SERIES_MARKER, 'AND o.series_id=%s')
        sql = sql.replace(NUMERIC_MARKER, "AND value::text NOT IN ('NaN','Infinity','-Infinity')")
        params = (measure, series_id, area, issue, issue)
        # Keep the legacy peer_median double-precision type intact. The explicit
        # descriptive aliases preserve analytics' decimal-string API contract.
        sql = '''SELECT shared.*,
                 shared.peer_median::numeric AS descriptive_peer_median,
                 shared.value-shared.peer_median::numeric AS descriptive_gap
                 FROM (\n''' + sql.rstrip().removesuffix(';') + '\n) AS shared'
    return c.execute(sql, params).fetchone()
