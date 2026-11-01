"""Executable review examples for application invariants; no persistence or SQL."""

def check_comments(comments, replies):
    lookup = {r['comment_id']: r for r in comments}
    if len(lookup) != len(comments):
        raise ValueError('Duplicate comment')
    parents = {}
    for row in replies:
        child, parent = row['child_comment_id'], row['parent_comment_id']
        if child in parents or child not in lookup or parent not in lookup or child == parent:
            raise ValueError('Invalid reply key/reference')
        if lookup[child]['issue_id'] != lookup[parent]['issue_id']:
            raise ValueError('Reply crosses issues')
        parents[child] = parent
    for child in parents:
        seen = set()
        while child in parents:
            if child in seen:
                raise ValueError('Reply cycle')
            seen.add(child)
            child = parents[child]


def check_report(report, admins, issues, comments):
    targets = [report.get('issue_id'), report.get('comment_id')]
    if sum(v is not None for v in targets) != 1:
        raise ValueError('Report target must be exclusive and present')
    if targets[0] is not None and targets[0] not in issues:
        raise ValueError('Unknown issue target')
    if targets[1] is not None and targets[1] not in comments:
        raise ValueError('Unknown comment target')
    if report.get('reviewer_id') is not None and report['reviewer_id'] not in admins:
        raise ValueError('Reviewer is not an admin')
    if report['status'] != 'pending' and report.get('reviewer_id') is None:
        raise ValueError('Completed review requires accountable reviewer')


def contribution_issue(contribution_id, direct_links, through_links, opportunities):
    direct = [r for r in direct_links if r['contribution_id'] == contribution_id]
    through = [r for r in through_links if r['contribution_id'] == contribution_id]
    if len(direct)+len(through) != 1:
        raise ValueError('Contribution must use exactly one support path')
    if direct:
        return direct[0]['issue_id']
    lookup = {r['opportunity_id']: r['issue_id'] for r in opportunities}
    if len(lookup) != len(opportunities) or through[0]['opportunity_id'] not in lookup:
        raise ValueError('Invalid opportunity reference')
    return lookup[through[0]['opportunity_id']]
