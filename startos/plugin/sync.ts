import { exposures } from '../fileModels/exposures.json'
import { meshStatus } from '../fileModels/meshStatus.json'
import { magicDnsName, nvpnConfig } from '../fileModels/nvpnConfig.toml'
import { stopSharingOverMesh } from '../actions/stopSharingOverMesh'
import { sdk } from '../sdk'
import { findIface } from '../utils'

// Mirrors the shared set into the StartOS url-v0 table. Kept free of any import
// from `./register` so both actions can call it without an import cycle.
export const syncExportedUrls = sdk.plugin.url.setupExportedUrls(
  async ({ effects }) => {
    const tunnelIp = (
      await meshStatus.read((s) => s.tunnel_ip).const(effects)
    )?.split('/')[0]
    if (!tunnelIp) return
    const name = await nvpnConfig.read(magicDnsName).const(effects)

    for (const e of (await exposures.read((x) => x.exposures).const(effects)) ??
      []) {
      const exported = await sdk.host
        .get(
          effects,
          { packageId: e.packageId, hostId: e.hostId },
          (host) => !!findIface(host, e.interfaceId),
        )
        .const()
      if (!exported) continue

      await sdk.plugin.url
        .exportUrl(effects, {
          hostnameInfo: {
            packageId: e.packageId,
            hostId: e.hostId,
            internalPort: e.internalPort,
            ssl: e.ssl,
            public: false,
            // StartOS serves a certificate for an exported name, never for a
            // tunnel address.
            hostname: (e.ssl && name) || tunnelIp,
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
