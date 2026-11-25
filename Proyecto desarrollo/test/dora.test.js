const assert = require('node:assert/strict');
const { metrics } = require('../scripts/dora-metrics');
const h = 3600000;

describe('Métricas DORA', () => {
  it('calcula las cuatro métricas y cuenta una sola vez los despliegues con varios incidentes', () => {
    const result = metrics({
      start: 0, end: 168 * h,
      deployments: [{ id: 1, at: 12 * h }, { id: 2, at: 36 * h }, { id: 3, at: 168 * h }],
      changes: [
        { deploymentId: 1, committed: 6 * h, deployed: 12 * h },
        { deploymentId: 2, committed: 22 * h, deployed: 36 * h }
      ],
      incidents: [
        { deploymentId: 1, opened: 13 * h, closed: 15 * h },
        { deploymentId: 1, opened: 14 * h, closed: null }
      ]
    });
    assert.equal(result.deploymentsPerWeek, 2);
    assert.equal(result.leadTimeHours, 10);
    assert.equal(result.changeFailureRate, 50);
    assert.equal(result.restorationHours, 2);
    assert.equal(result.openIncidents, 1);
  });

  it('representa las métricas sin muestra como null', () => {
    const result = metrics({ start: 0, end: 168 * h, deployments: [], changes: [], incidents: [] });
    assert.equal(result.deploymentsPerWeek, 0);
    assert.equal(result.leadTimeHours, null);
    assert.equal(result.changeFailureRate, null);
    assert.equal(result.restorationHours, null);
  });
});
