import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createConnectedListener } from '../src/lifecycle.js';

test('a configuration read refused right after the connection does not stop the integration', async () => {
  const gladys = createFakeGladys({ config: { username: 'me@example.com' } });
  const read = gladys.getConfig.bind(gladys);
  let reads = 0;
  gladys.getConfig = async () => {
    reads += 1;
    if (reads > 1) throw new Error('GET /config failed (503)');
    return read();
  };
  const configured = [];
  let restarts = 0;
  gladys.on(
    'connected',
    createConnectedListener(gladys, {
      configure: (config) => configured.push(config),
      restart: async () => {
        restarts += 1;
      },
    }),
  );
  await gladys.connect();
  assert.equal(reads, 2);
  assert.equal(
    configured[0].username,
    'me@example.com',
    'falls back on the configuration the SDK read',
  );
  assert.equal(restarts, 1);
});

test('a failing start is logged, never thrown out of the listener', async () => {
  const gladys = createFakeGladys();
  const listener = createConnectedListener(gladys, {
    configure: () => {},
    restart: async () => {
      throw new Error('boom');
    },
  });
  await assert.doesNotReject(listener());
});
