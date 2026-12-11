import { expect, test } from '@playwright/test';

test('removes the top masthead while retaining the language control', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('link', { name: 'RelayLab home' })).toHaveCount(0);
  await expect(page.getByText('Interactive webhook reliability sandbox', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'RelayLab' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Language' })).toBeVisible();
});

test('shows a dark Fooway-style sandbox with the flow visible at desktop load', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');

  await expect(page.locator('main')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('img', { name: 'Webhook event flow' })).toBeInViewport({ ratio: 0.25 });
});

test('organizes existing controls into traffic and failure panels with a full-width metrics strip', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');

  const controls = page.getByRole('region', { name: 'Simulation controls' });
  await expect(controls.getByRole('heading', { name: 'Traffic & capacity' })).toBeVisible();
  await expect(controls.getByRole('heading', { name: 'Failure injection' })).toBeVisible();

  const flowBounds = await page.getByRole('region', { name: 'Live traffic flow' }).boundingBox();
  const metricsBounds = await page.getByRole('region', { name: 'Simulation metrics' }).boundingBox();
  expect(metricsBounds?.width).toBeGreaterThan(flowBounds?.width ?? 0);

  await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'Svenska' }).click();
  await expect(page.getByRole('region', { name: 'Simuleringskontroller' }).getByRole('heading', { name: 'Trafik och kapacitet' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Simuleringskontroller' }).getByRole('heading', { name: 'Feltest' })).toBeVisible();
});

test('gives the delivery flow more canvas space on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');

  const canvasBounds = await page.getByRole('img', { name: 'Webhook event flow' }).boundingBox();
  expect(canvasBounds?.height).toBeGreaterThan((canvasBounds?.width ?? 0) * 0.25);
});

test('keeps flow node details inside their label cards', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');

  const overflows = await page.locator('svg g[class*="node"]').evaluateAll((nodes) =>
    nodes.flatMap((node) => {
      const card = node.querySelector('rect') as SVGGraphicsElement | null;
      const detail = node.querySelector('text:last-of-type') as SVGGraphicsElement | null;
      if (!card || !detail) return ['missing node text or card'];

      const cardBounds = card.getBBox();
      const detailBounds = detail.getBBox();
      const overflow = detailBounds.x + detailBounds.width - (cardBounds.x + cardBounds.width);
      return overflow > 1 ? [`${detail.textContent}: ${overflow.toFixed(1)} units`] : [];
    }),
  );
  expect(overflows).toEqual([]);
});

test('keeps the language switch compact', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');

  const bounds = await page.getByRole('group', { name: 'Language' }).evaluate((element) => {
    const { width, height } = element.getBoundingClientRect();
    return { width, height };
  });
  expect(bounds.width).toBeLessThanOrEqual(144);
  expect(bounds.height).toBeLessThanOrEqual(38);
});

test('fits the language switch and primary controls in a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport);
  await expect(page.getByRole('group', { name: 'Language' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Run outage scenario' })).toBeVisible();
  const mobileFlow = page.getByRole('list', { name: 'Webhook event flow' });
  await expect(mobileFlow).toBeVisible();
  await expect(mobileFlow.getByRole('listitem')).toHaveCount(5);
});

test('shows the RelayLab sandbox entry point', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'RelayLab' })).toBeVisible();
  await expect(page.getByText('A visual webhook reliability sandbox')).toBeVisible();
});

test('recovers queued events after a receiver outage', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');

  await expect(page.getByLabel('Retrying events')).toHaveText('0');
  await page.getByRole('button', { name: 'Take receiver offline' }).click();
  await expect(
    page.getByRole('region', { name: 'Simulation controls' }).getByText('Receiver offline', { exact: true }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(page.getByRole('button', { name: 'Pause simulation' })).toBeVisible();
  await page.clock.fastForward(1_000);
  await expect(page.getByLabel('Delivering events')).toHaveText('3');
  await expect(page.getByLabel('Retrying events')).toHaveText('0');

  await page.getByRole('button', { name: 'Restore receiver' }).click();
  await expect(page.getByText('Receiver online', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await page.clock.fastForward(3_000);
  await expect(page.getByLabel('Delivered events')).toHaveText('0');

  await page.getByRole('button', { name: 'Start simulation' }).click();
  await page.clock.fastForward(1_000);
  await expect(page.getByLabel('Delivered events')).toHaveText('3');

  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect(page.getByRole('button', { name: 'Start simulation' })).toBeVisible();
});

test('shows queue growth when incoming traffic exceeds worker capacity', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');

  const incomingRate = page.getByRole('slider', { name: 'Incoming rate' });
  await incomingRate.press('End');
  await expect(page.getByLabel('Incoming rate value')).toHaveText('8 events/s');

  const workerCapacity = page.getByRole('slider', { name: 'Worker capacity' });
  await workerCapacity.press('Home');
  await workerCapacity.press('ArrowRight');
  await workerCapacity.press('ArrowRight');
  await expect(page.getByLabel('Worker capacity value')).toHaveText('2 events/s');

  await page.getByRole('button', { name: 'Take receiver offline' }).click();
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await page.clock.fastForward(1_000);

  await expect(page.getByLabel('Events received')).toHaveText('11');
  await expect(page.getByLabel('Queued events')).toHaveText('9');
  await expect(page.getByLabel('Retrying events')).toHaveText('0');
  await expect(page.getByLabel('Delivering events')).toHaveText('2');
});

test('reset restores the initial simulation state', async ({ page }) => {
  test.setTimeout(15_000);
  await page.clock.install();
  await page.goto('/');

  await page.getByRole('slider', { name: 'Incoming rate' }).press('End');
  const workerCapacity = page.getByRole('slider', { name: 'Worker capacity' });
  await workerCapacity.press('Home');
  await workerCapacity.press('ArrowRight');
  await page.getByRole('button', { name: 'Take receiver offline' }).click();
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await page.clock.fastForward(1_000);
  await expect(page.getByLabel('Events received')).toHaveText('11');

  await page.getByRole('button', { name: 'Reset simulation' }).click({ timeout: 3_000 });

  await expect(page.getByRole('button', { name: 'Start simulation' })).toBeVisible();
  await expect(page.getByText('Receiver online', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Incoming rate value')).toHaveText('2 events/s');
  await expect(page.getByLabel('Worker capacity value')).toHaveText('3 events/s');
  await expect(page.getByLabel('Events received')).toHaveText('3');
  await expect(page.getByLabel('Queued events')).toHaveText('3');
  await expect(page.getByLabel('Delivered events')).toHaveText('0');

  await page.clock.fastForward(3_000);
  await expect(page.getByLabel('Events received')).toHaveText('3');
});

test('shows selected event details and delivery-attempt history', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');

  const eventList = page.getByRole('region', { name: 'Recent events' });
  const details = page.getByRole('region', { name: 'Event details' });
  await eventList.getByRole('button', { name: /evt-002/ }).click({ timeout: 3_000 });
  await expect(details).toContainText('payment.received');
  await expect(details).toContainText('pay-731');

  await eventList.getByRole('button', { name: /evt-001/ }).click();
  await page.getByRole('button', { name: 'Take receiver offline' }).click();
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await page.clock.fastForward(1_000);
  await page.clock.fastForward(1_000);

  await expect(details).toContainText('Attempt 1');
  await expect(details).toContainText('Failed');
});


test('replays an event from the dead-letter queue', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('slider', { name: 'Incoming rate' }).press('Home');
  await page.getByRole('button', { name: 'Take receiver offline' }).click();
  await page.getByRole('button', { name: 'Start simulation' }).click();
  for (let second = 0; second < 12; second += 1) {
    await page.clock.fastForward(1_000);
  }
  await expect(page.getByLabel('Dead-letter events')).toHaveText('3');

  const eventList = page.getByRole('region', { name: 'Recent events' });
  const details = page.getByRole('region', { name: 'Event details' });
  await eventList.getByRole('button', { name: /evt-001/ }).click();
  await expect(details).toContainText('Attempt 4');
  await page.getByRole('button', { name: 'Replay event' }).click({ timeout: 3_000 });

  await expect(details).toContainText('Attempt 5');
  await expect(details).toContainText('Queued');
  await expect(page.getByLabel('Queued events')).toHaveText('1');

  await page.getByRole('button', { name: 'Restore receiver' }).click();
  await page.clock.fastForward(1_000);
  await page.clock.fastForward(1_000);
  await expect(details).toContainText('Delivered');
  await expect(page.getByLabel('Delivered events')).toHaveText('1');
});


test('maps in-flight event markers to the SVG delivery curve', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('slider', { name: 'Incoming rate' }).press('Home');
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await page.clock.fastForward(1_000);

  const eventToken = page.locator('[data-event-id="evt-001"]');
  await expect(eventToken).toHaveAttribute('data-status', 'delivering');
  await expect(eventToken).toHaveAttribute(
    'data-motion-path',
    'M 110 340 C 220 340 240 280 350 280 C 460 280 490 220 600 220 C 710 220 740 160 850 160',
  );
  await expect(eventToken).toHaveAttribute('data-motion-duration', '1000');
  await expect(eventToken.locator('[data-packet-body]')).toHaveCount(1);
  await expect(eventToken.locator('[data-packet-glyph]')).toHaveCount(1);
  const packetRendersBehindNodes = await eventToken.evaluate((token) => {
    const svg = (token as SVGElement).ownerSVGElement;
    return ['producer', 'queue', 'workers', 'receiver'].every((nodeId) => {
      const node = svg?.querySelector(`[data-node-id="${nodeId}"]`);
      return Boolean(node && (token.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING));
    });
  });
  expect(packetRendersBehindNodes).toBe(true);

});

test('keeps large producer counts within the SVG label', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('slider', { name: 'Incoming rate' }).press('End');
  await page.getByRole('button', { name: 'Start simulation' }).click();
  for (let second = 0; second < 125; second += 1) {
    await page.clock.fastForward(1_000);
  }
  await expect(page.getByLabel('Events received')).toHaveText('1003');

  const detail = page.locator('[data-node-id="producer"] [data-node-detail]');
  const fitsInsideLabel = () => detail.evaluate((element) => {
    const text = element as SVGTextElement;
    const label = text.closest('g')?.querySelector('[data-node-label-box]') as SVGGraphicsElement | null;
    if (!label) return false;
    const textBounds = text.getBBox();
    const labelBounds = label.getBBox();
    return textBounds.x + textBounds.width <= labelBounds.x + labelBounds.width;
  });
  await expect(detail).toContainText('events received');
  expect(await fitsInsideLabel()).toBe(true);

  await page.getByRole('button', { name: 'Svenska' }).click();
  await expect(detail).toContainText('webhooks');
  expect(await fitsInsideLabel()).toBe(true);
});

test('keeps large DLQ counts inside their SVG label', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('slider', { name: 'Incoming rate' }).press('End');
  await page.getByRole('slider', { name: 'Worker capacity' }).press('End');
  await page.getByRole('button', { name: 'Take receiver offline' }).click();
  await page.getByRole('button', { name: 'Start simulation' }).click();
  for (let second = 0; second < 45; second += 1) {
    await page.clock.fastForward(1_000);
  }
  const deadLetterCount = Number(await page.getByLabel('Dead-letter events').textContent());
  expect(deadLetterCount).toBeGreaterThan(50);

  await page.getByRole('button', { name: 'Svenska' }).click();
  const detail = page.locator('[data-node-id="dead-letter"] [data-node-detail]');
  await expect(detail).toContainText('i DLQ');
  const fitsInsideLabel = await detail.evaluate((element) => {
    const text = element as SVGTextElement;
    const label = text.closest('g')?.querySelector('[data-node-label-box]') as SVGGraphicsElement | null;
    if (!label) return false;
    const textBounds = text.getBBox();
    const labelBounds = label.getBBox();
    return textBounds.x + textBounds.width <= labelBounds.x + labelBounds.width;
  });
  expect(fitsInsideLabel).toBe(true);
});

test('animates event packets along the delivery path and freezes when paused', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('slider', { name: 'Incoming rate' }).press('Home');
  await page.getByRole('button', { name: 'Start simulation' }).click();

  const eventToken = page.locator('[data-event-id="evt-003"]');
  await expect(eventToken).toHaveAttribute('data-status', 'delivering');
  const position = () => eventToken.getAttribute('transform');

  const before = await position();
  await page.waitForTimeout(250);
  const moving = await position();
  expect(moving).not.toBe(before);

  const activeTransforms = await page.locator('[data-status="delivering"]').evaluateAll((elements) =>
    elements.map((element) => element.getAttribute('transform')),
  );
  expect(activeTransforms.length).toBeGreaterThan(1);
  expect(new Set(activeTransforms).size).toBeGreaterThan(1);

  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect(eventToken).toHaveAttribute('data-running', 'false');
  const paused = await position();
  await page.waitForTimeout(250);
  expect(await position()).toBe(paused);

});

test('shows retry, dead-letter, and replay transitions on their paths', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('slider', { name: 'Incoming rate' }).press('Home');
  await page.getByRole('button', { name: 'Take receiver offline' }).click();
  await page.getByRole('button', { name: 'Start simulation' }).click();

  const eventToken = page.locator('[data-event-id="evt-001"]');
  await page.clock.fastForward(1_000);
  await expect(eventToken).toHaveAttribute('data-status', 'delivering');
  await expect(eventToken).toHaveAttribute(
    'data-motion-path',
    'M 110 340 C 220 340 240 280 350 280 C 460 280 490 220 600 220 C 710 220 740 160 850 160',
  );

  await page.clock.fastForward(1_000);
  await expect(eventToken).toHaveAttribute('data-status', 'retry_wait');
  await expect(eventToken).toHaveAttribute(
    'data-motion-path',
    'M 850 160 C 810 270 710 300 600 220',
  );

  await page.clock.fastForward(1_000);
  await expect(eventToken).toHaveAttribute('data-status', 'delivering');
  await expect(eventToken).toHaveAttribute(
    'data-motion-path',
    'M 600 220 C 710 220 740 160 850 160',
  );

  for (let second = 0; second < 9; second += 1) {
    await page.clock.fastForward(1_000);
  }
  await expect(page.getByLabel('Dead-letter events')).toHaveText('3');
  await expect(eventToken).toHaveAttribute('data-status', 'dead_letter');
  await expect(eventToken).toHaveAttribute(
    'data-motion-path',
    'M 850 160 C 900 220 870 330 800 370',
  );
  const flow = page.getByRole('region', { name: 'Live traffic flow' });
  await expect(flow).toContainText('After 3 retries → DLQ');
  const replayLatest = page.getByRole('button', { name: 'Replay latest · evt-003' });
  await expect(replayLatest).toBeVisible();
  await page.getByRole('button', { name: 'Svenska' }).click();
  const swedishFlow = page.getByRole('region', { name: 'Trafikflöde' });
  await expect(swedishFlow).toContainText('När Retry tar slut → DLQ');
  const swedishReplay = page.getByRole('button', { name: 'Replay senaste · evt-003' });
  await expect(swedishReplay).toBeVisible();
  await swedishReplay.click();

  const replayedEvent = page.locator('[data-event-id="evt-003"]');
  await expect(replayedEvent).toHaveAttribute('data-status', 'queued');
  await expect(replayedEvent).toHaveAttribute(
    'data-motion-path',
    'M 800 370 C 660 410 430 400 350 280',
  );
  await page.clock.fastForward(1_000);
  await expect(replayedEvent).toHaveAttribute('data-status', 'delivering');
  await expect(replayedEvent).toHaveAttribute(
    'data-motion-path',
    'M 350 280 C 460 280 490 220 600 220 C 710 220 740 160 850 160',
  );
});

test('estimates delivery delay from queue, rates, capacity, and receiver status', async ({ page }) => {
  await page.goto('/');
  const estimate = page.getByLabel('Estimated delivery delay');
  await expect(estimate).toHaveText('~3.0s');

  await page.getByRole('slider', { name: 'Incoming rate' }).press('End');
  await expect(estimate).toHaveText('Growing');

  await page.getByRole('button', { name: 'Take receiver offline' }).click();
  await expect(estimate).toHaveText('Receiver offline');

  await page.getByRole('button', { name: 'Restore receiver' }).click();
  await page.getByRole('slider', { name: 'Incoming rate' }).press('Home');
  await page.getByRole('slider', { name: 'Worker capacity' }).press('Home');
  await expect(estimate).toHaveText('No capacity');
});

test('structures the delivery lifecycle and explains when events enter the DLQ', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('note')).toHaveCount(0);
  const guide = page.getByRole('region', { name: 'Delivery lifecycle' });
  await expect(guide.getByRole('heading', { name: 'Queue', exact: true })).toBeVisible();
  await expect(guide.getByRole('heading', { name: 'Retry', exact: true })).toBeVisible();
  await expect(guide.getByRole('heading', { name: 'Dead-letter queue (DLQ)', exact: true })).toBeVisible();
  await expect(guide).toContainText('After 3 retries (4 failed delivery attempts), the event moves here.');
  await expect(page.getByRole('button', { name: /Replay latest/ })).toHaveCount(0);
});


test('summarizes older completed events while preserving totals', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('slider', { name: 'Incoming rate' }).press('End');
  await page.getByRole('slider', { name: 'Worker capacity' }).press('End');
  await page.getByRole('button', { name: 'Start simulation' }).click();
  for (let second = 0; second < 15; second += 1) {
    await page.clock.fastForward(1_000);
  }
  await page.getByRole('button', { name: 'Pause simulation' }).click();

  await expect(page.getByLabel('Events received')).toHaveText('123');
  await expect(page.getByLabel('Delivered events')).toHaveText('112');
  const eventList = page.getByRole('region', { name: 'Recent events' });
  await expect(eventList).toContainText('123 total');
  await expect(eventList).toContainText('12 older events summarized');
  await expect(eventList.getByRole('listitem')).toHaveCount(8);
});

test('switches the complete interface between English and Swedish', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'Svenska' }).click({ timeout: 3_000 });

  await expect(page.getByRole('heading', { name: 'Simuleringskontroller' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Starta simulering' })).toBeVisible();
  await expect(page.getByText('En visuell sandlåda för webhooks', { exact: true })).toBeVisible();
  const flow = page.getByRole('region', { name: 'Trafikflöde' });
  await expect(flow).toContainText('Retry');
  await expect(flow).toContainText('Replay');
  await expect(page.getByLabel('Händelser mottagna')).toHaveText('3');
  await expect(page.getByRole('note')).toHaveCount(0);

  const eventList = page.getByRole('region', { name: 'Senaste händelser' });
  await expect(eventList.getByRole('button', { name: /evt-001.*I kö/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Händelsedetaljer' })).toContainText('Leveransförsök');
  await expect(page.getByRole('region', { name: 'Trafikflöde' })).toContainText('Händelser väntar här');

  await page.getByRole('button', { name: 'Stäng av mottagaren' }).click();
  await page.getByRole('button', { name: 'Starta simulering' }).click();
  await page.clock.fastForward(2_000);
  const details = page.getByRole('region', { name: 'Händelsedetaljer' });
  await expect(details).toContainText('Försök 1');
  await expect(details).toContainText('Misslyckades');

  await page.getByRole('button', { name: 'Pausa simulering' }).click();
  const receivedCount = await page.getByLabel('Händelser mottagna').textContent();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('heading', { name: 'Simulation controls' })).toBeVisible();
  await expect(page.getByLabel('Events received')).toHaveText(receivedCount ?? '');
});


test('runs a bilingual outage scenario that recovers after five simulated seconds', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');

  const controls = page.getByRole('region', { name: 'Simulation controls' });
  await expect(controls.getByRole('button', { name: 'Run outage scenario' })).toBeVisible({ timeout: 3_000 });

  const languages = page.getByRole('group', { name: 'Language' });
  await languages.getByRole('button', { name: 'Svenska' }).click();
  const swedishControls = page.getByRole('region', { name: 'Simuleringskontroller' });
  await swedishControls.getByRole('button', { name: 'Kör avbrottsscenario' }).click();
  await expect(swedishControls.getByText('Avbrottsscenariot pågår; återställning om 5 s.')).toBeVisible();
  await expect(swedishControls.getByText('Mottagare offline', { exact: true })).toBeVisible();
  await expect(swedishControls.getByRole('button', { name: 'Pausa simulering' })).toBeVisible();

  await page.clock.fastForward(4_000);
  await expect(swedishControls.getByText('Avbrottsscenariot pågår; återställning om 1 s.')).toBeVisible();
  await page.clock.fastForward(1_000);
  await expect(swedishControls.getByText('Mottagare online', { exact: true })).toBeVisible();
  await expect(swedishControls.getByText(/Avbrottsscenariot pågår/)).toHaveCount(0);
});


test('replays selected dead-letter events as a batch', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('slider', { name: 'Incoming rate' }).press('Home');
  await page.getByRole('button', { name: 'Take receiver offline' }).click();
  await page.getByRole('button', { name: 'Start simulation' }).click();
  for (let second = 0; second < 12; second += 1) {
    await page.clock.fastForward(1_000);
  }
  await expect(page.getByLabel('Dead-letter events')).toHaveText('3');

  const eventList = page.getByRole('region', { name: 'Recent events' });
  const firstSelection = eventList.getByRole('checkbox', { name: 'Select evt-001 to replay' });
  const secondSelection = eventList.getByRole('checkbox', { name: 'Select evt-002 to replay' });
  await firstSelection.check({ timeout: 3_000 });
  await secondSelection.check();
  await expect(page.getByRole('button', { name: 'Replay selected (2)' })).toBeEnabled();

  await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'Svenska' }).click();
  const swedishEventList = page.getByRole('region', { name: 'Senaste händelser' });
  await expect(swedishEventList.getByRole('checkbox', { name: 'Välj evt-001 för Replay' })).toBeChecked();
  await page.getByRole('button', { name: 'Replay valda (2)' }).click();

  const details = page.getByRole('region', { name: 'Händelsedetaljer' });
  await expect(details).toContainText('Försök 5');
  await expect(details).toContainText('I kö');
  await expect(page.getByLabel('Händelser i kö')).toHaveText('2');
  await expect(page.getByLabel('Händelser i dead letter-kön')).toHaveText('1');
  await expect(swedishEventList.getByRole('button', { name: /evt-003.*Dead letter/ })).toBeVisible();
  await expect(swedishEventList.getByRole('checkbox')).toHaveCount(1);
});
