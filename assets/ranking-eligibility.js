/** Use the eligible cohort for scoring while keeping the recorded observations intact. */
export function eligibleRankingSnapshot(snapshot) {
  const entries = snapshot.activityExclusions ?? [];
  if (!Array.isArray(entries)) throw new Error('방송 활동 제외 설정이 올바르지 않습니다.');
  if (!entries.length) return snapshot;

  const candidateIds = new Set(snapshot.streamers.map(row => row.soopId));
  const excludedIds = new Set(entries.map(entry => entry?.soopId));
  if (excludedIds.size !== entries.length || [...excludedIds].some(id => !candidateIds.has(id))) {
    throw new Error('방송 활동 제외 후보가 누락되었거나 중복되었습니다.');
  }

  const keep = row => !excludedIds.has(row.soopId);
  const eligible = {...snapshot, activityExclusions: [], streamers: snapshot.streamers.filter(keep)};
  if (snapshot.simulationBaseline?.rows) {
    eligible.simulationBaseline = {...snapshot.simulationBaseline, rows: snapshot.simulationBaseline.rows.filter(keep)};
  }
  if (snapshot.rankingExceptions) {
    eligible.rankingExceptions = {...snapshot.rankingExceptions};
    for (const key of ['reservedTop70', 'fixedSupport']) {
      if (Array.isArray(eligible.rankingExceptions[key])) {
        eligible.rankingExceptions[key] = eligible.rankingExceptions[key].filter(keep);
      }
    }
  }
  return eligible;
}
