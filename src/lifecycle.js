import { logger } from '@gladysassistant/integration-sdk';

/**
 * The 'connected' listener: read the configuration, then (re)start the service.
 *
 * Nobody awaits this listener: an error escaping it would stop the container.
 * When Gladys refuses the read, the SDK still holds the configuration it read
 * just before emitting 'connected'.
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 * @param {{ configure: (config: object) => void, restart: () => Promise<unknown> }} hooks
 */
export function createConnectedListener(gladys, { configure, restart }) {
  const onConnected = async () => {
    const config = await gladys.getConfig().catch((err) => {
      logger.warn(`Configuration read failed, using the last one: ${err.message}`);
      return gladys.config;
    });
    configure(config);
    await restart();
  };
  return () => onConnected().catch((err) => logger.error(`Start failed: ${err.message}`));
}
