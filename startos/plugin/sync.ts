import { utils } from '@start9labs/start-sdk'
import { stopSharingOverMesh } from '../actions/stopSharingOverMesh'
import { exposures } from '../fileModels/exposures.json'
import { meshStatus } from '../fileModels/meshStatus.json'
import { magicDnsName, nvpnConfig } from '../fileModels/nvpnConfig.toml'
import { sdk } from '../sdk'
import { watchBridgeHost } from '../utils'

export const syncExportedUrls = sdk.plugin.url.setupExportedUrls(
  async ({ effects }) => {
    const tunnelIp = (
      await meshStatus.read((s) => s.tunnel_ip).const(effects)
    )?.split('/')[0]
    if (!tunnelIp) return
    const meshName = utils.once(() =>
      nvpnConfig.read(magicDnsName).const(effects),
    )

    for (const e of (await exposures.read((x) => x.exposures).const(effects)) ??
      []) {
      const addr = await watchBridgeHost(effects, e).const()
      if (!addr) continue
      const hostname = addr.usesMagicDns ? await meshName() : tunnelIp
      if (!hostname) continue

      await sdk.plugin.url
        .exportUrl(effects, {
          hostnameInfo: {
            packageId: e.packageId,
            hostId: e.hostId,
            internalPort: e.internalPort,
            ssl: e.ssl,
            public: false,
            hostname,
            port: e.meshPort,
            info: null,
          },
          removeAction: stopSharingOverMesh,
          overflowActions: [],
        })
        .catch((err) => console.error('Failed to export Nostr VPN url', err))
    }
  },
)
