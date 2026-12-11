'use strict';

// Cost and time monitoring. Per-job figures are stored on the job record by the
// worker; these helpers aggregate them for GET /v1/metrics.

function estimateComputeCostUsd(renderMs, computePerSecondUsd) {
  return round((renderMs / 1000) * computePerSecondUsd, 6);
}

function percentile(values, p) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

function summarise(jobs) {
  const byStatus = {};
  const renderTimes = [];
  const totalTimes = [];
  let cost = 0;
  let completed = 0;
  let failed = 0;
  let outputBytes = 0;

  for (const job of jobs) {
    byStatus[job.status] = (byStatus[job.status] || 0) + 1;
    if (job.status === 'completed') completed += 1;
    if (job.status === 'failed') failed += 1;
    if (job.metrics) {
      if (typeof job.metrics.renderMs === 'number') renderTimes.push(job.metrics.renderMs);
      if (typeof job.metrics.totalMs === 'number') totalTimes.push(job.metrics.totalMs);
      cost += job.metrics.estimatedComputeCostUsd || 0;
      outputBytes += job.metrics.outputBytes || 0;
    }
  }

  const finished = completed + failed;
  const avg = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

  return {
    total: jobs.length,
    byStatus,
    completed,
    failed,
    successRate: finished ? round(completed / finished, 4) : null,
    render: {
      samples: renderTimes.length,
      avgMs: avg(renderTimes),
      p95Ms: percentile(renderTimes, 95),
    },
    endToEnd: {
      samples: totalTimes.length,
      avgMs: avg(totalTimes),
      p95Ms: percentile(totalTimes, 95),
    },
    cost: {
      estimatedComputeUsd: round(cost, 4),
      avgPerCompletedVideoUsd: completed ? round(cost / completed, 6) : null,
    },
    outputBytes,
  };
}

function round(n, digits) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

module.exports = {estimateComputeCostUsd, summarise, percentile};
