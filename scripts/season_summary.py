"""Build a small public summary from the saved ranking observations."""

import json
from datetime import datetime, timedelta, timezone


KST = timezone(timedelta(hours=9))
ARCHIVES = (
    '20*.json', 'daily/*.json', 'manual/before-*.json',
    'manual-batch/before-*.json', 'ranking-policy/before-*.json',
)


def viewer_observation(snapshot):
    if snapshot.get('status', 'ok') != 'ok':
        return None
    rows = snapshot.get('streamers', snapshot.get('rows', []))
    target = next((row for row in rows if row.get('soopId') == 'singgyul'), {})
    users = target.get('cumulativeUsers')
    observed = (target.get('metricObservedAt', {}).get('cumulativeUsers')
                or snapshot.get('manualOverride', {}).get('observedAt')
                or snapshot.get('actualObservedAt')
                or snapshot.get('observedAt')
                or snapshot.get('updatedAt'))
    if type(users) is not int or users < 0 or not observed:
        return None
    time = datetime.fromisoformat(observed)
    if time.tzinfo is None:
        return None
    return time.astimezone(KST), users


def season_summary(root):
    latest = json.loads((root / 'assets/data/ranking.json').read_text(encoding='utf-8'))
    end = datetime.fromisoformat(latest['periodEnd']).replace(tzinfo=KST) + timedelta(days=1)
    start = datetime.fromisoformat(latest['periodFrom']).replace(tzinfo=KST)
    observations = {}
    history = root / 'history'
    for pattern in ARCHIVES:
        for path in sorted(history.glob(pattern)):
            point = viewer_observation(json.loads(path.read_text(encoding='utf-8')))
            if point and start <= point[0] < end:
                observations[point[0]] = point[1]
    point = viewer_observation(latest)
    if point:
        time, users = point
        marked_final = latest.get('finalObservationAt')
        at_cutoff = time == end and marked_final and datetime.fromisoformat(marked_final) == end
        if start <= time < end or at_cutoff:
            observations[time] = users
    if not observations:
        return None
    first, last = min(observations), max(observations)
    return {
        'firstAt': first.isoformat(),
        'lastAt': last.isoformat(),
        'observationCount': len(observations),
        'observedDays': len({time.date() for time in observations}),
        'firstUsers': observations[first],
        'lastUsers': observations[last],
    }
