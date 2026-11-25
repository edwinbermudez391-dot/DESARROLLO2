const hour = 3600000;
const mean = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;

function metrics({ deployments, incidents, changes, start, end }) {
  const inWindow = date => date >= start && date < end;
  const shipped = deployments.filter(d => inWindow(d.at));
  const ids = new Set(shipped.map(d => d.id));
  const failed = new Set(incidents.filter(i => i.opened < end && ids.has(i.deploymentId))
    .map(i => i.deploymentId));
  const started = incidents.filter(i => inWindow(i.opened));
  const restored = started.filter(i => i.closed !== null && i.closed >= i.opened && i.closed < end);
  const lead = changes.filter(c => ids.has(c.deploymentId) && c.committed <= c.deployed);
  const weeks = (end - start) / (24 * hour * 7);

  return {
    deployments: shipped.length,
    deploymentsPerWeek: shipped.length / weeks,
    leadTimeHours: mean(lead.map(c => (c.deployed - c.committed) / hour)),
    leadTimeSamples: lead.length,
    failedDeployments: failed.size,
    changeFailureRate: shipped.length ? 100 * failed.size / shipped.length : null,
    restorationHours: mean(restored.map(i => (i.closed - i.opened) / hour)),
    restoredIncidents: restored.length,
    openIncidents: started.length - restored.length
  };
}

function markdown(result, start, end) {
  const fmt = (value, unit) => value === null ? 'Sin datos suficientes' : value.toFixed(2) + ' ' + unit;
  return [
    '# Informe técnico DORA · Catálogo',
    '',
    `Ventana UTC [inicio, fin) · ${new Date(start).toISOString()} a ${new Date(end).toISOString()}`,
    '',
    '| Métrica | Resultado | Muestra |',
    '| --- | --- | --- |',
    `| Frecuencia de despliegue | ${fmt(result.deploymentsPerWeek, 'por semana')} | ${result.deployments} despliegues |\n` +
    `| Tiempo medio de entrega | ${fmt(result.leadTimeHours, 'h')} | ${result.leadTimeSamples} commits |\n` +
    `| Tasa de fallos en cambios | ${fmt(result.changeFailureRate, '%')} | ${result.failedDeployments} con incidentes de ${result.deployments} despliegues |\n` +
    `| Tiempo medio de restauración | ${fmt(result.restorationHours, 'h')} | ${result.restoredIncidents} resueltos y ${result.openIncidents} pendientes al corte |`,
    '',
    'Fuente GitHub Deployments, historial Git e issues incidentes. El MTTR aproxima la restauración con el cierre del issue.',
    ''
  ].join('\n');
}

module.exports = { metrics, markdown };
