"""Pure file/synthetic graph/deletion decision contract. No writes or SQL enforcement."""
def validate_edges(comments,edges):
    parents={}
    for e in edges:
        child,parent=e['child_comment_id'],e['parent_comment_id']
        if child in parents:raise ValueError('At most one parent')
        if child not in comments or parent not in comments:raise ValueError('Missing endpoint')
        if child==parent or comments[child]['issue_id']!=comments[parent]['issue_id']:raise ValueError('Self/cross-issue edge')
        parents[child]=parent
    for child in parents:
        seen=set();current=child
        while current in parents:
            if current in seen:raise ValueError('Cycle')
            seen.add(current);current=parents[current]
    return parents

def deletion_action(comment_id,comments,edges,reported=()):
    validate_edges(comments,edges)
    if comment_id not in comments:raise ValueError('Unknown comment')
    if comment_id in reported or any(e['parent_comment_id']==comment_id for e in edges):return 'tombstone_keep_edges'
    return 'delete_leaf_and_its_owned_outgoing_reply_edge_atomically'
