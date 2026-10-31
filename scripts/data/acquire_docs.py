"""Acquire documentation separately without replacing a successful data snapshot."""
import argparse

from acquire import Run, SOURCES, now


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources', nargs='+', choices=list(SOURCES))
    args = parser.parse_args()
    for source in args.sources:
        run = Run(source)
        # The profiler selects only status=acquired; documentation has no data rows.
        run.manifest['status'] = 'documentation_only'
        run.save()
        run.documentation()
        run.manifest['documentation_complete'] = all(
            a['status'] == 'acquired' for a in run.manifest['assets'])
        run.manifest['finished_at'] = now()
        run.save()
        print(source + ': documentation recorded (' + run.id + ')')


if __name__ == '__main__':
    main()
