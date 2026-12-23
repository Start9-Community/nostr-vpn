import { utils, type T } from '@start9labs/start-sdk'
import type { Exposure, ExposureTarget } from './fileModels/exposures.json'
import { sdk } from './sdk'

export const controlPanelPort = 38080

// Loopback sockets conflict with wildcard mesh listeners even when those bind utun100.
export const findControlPanelBackendPort = (meshPorts: number[]) => {
  const unavailable = new Set([controlPanelPort, ...meshPorts])
  for (let port = 65535; port > 0; port--) {
    if (!unavailable.has(port)) return port
  }
  throw new Error('No TCP port is available for the control panel.')
}

export const controlPanelUsername = 'admin'

export const meshStatusPath = '/data/mesh-status.json'

export const configSubpath = 'config/nvpn/config.toml'
export const configPath = `/data/${configSubpath}`

export const dataMount = sdk.Mounts.of().mountVolume({
  volume: sdk.volumes.main,
  subpath: null,
  mountpoint: '/data',
  readonly: false,
})

/** A share applies only to the selected interface on its original binding. */
const findShareBinding = (
  host: utils.FilledHost | null,
  target: ExposureTarget,
) => {
  const binding = host?.bindings[target.internalPort]
  const iface = binding?.interfaces[target.interfaceId]
  return binding && iface
    ? { addSsl: binding.options.addSsl, bridge: iface.addressInfo.bridge }
    : null
}

type ShareBinding = ReturnType<typeof findShareBinding>

export const bridgeHost = (binding: ShareBinding, ssl: boolean) => {
  if (!binding) return null
  const addr = binding.bridge.filter({
    kind: 'ipv4',
    predicate: (h) => h.ssl === ssl,
  }).hostnames[0]
  if (addr?.port == null) return null

  return {
    hostname: addr.hostname,
    port: addr.port,
    // Passthrough does not guarantee a certificate for the mesh name.
    usesMagicDns: ssl && binding.addSsl != null,
  }
}

export const shareBindingFor = (effects: T.Effects, target: ExposureTarget) =>
  sdk.host
    .get(
      effects,
      { packageId: target.packageId, hostId: target.hostId },
      (host) => findShareBinding(host, target),
    )
    .once()

export const watchBridgeHost = (effects: T.Effects, share: Exposure) =>
  sdk.host.get(
    effects,
    { packageId: share.packageId, hostId: share.hostId },
    (host) => bridgeHost(findShareBinding(host, share), share.ssl),
  )

/** Null if both legs are available and neither is selected. */
export const shareSsl = (
  target: ExposureTarget,
  binding: ShareBinding,
  selected?: boolean,
): boolean | null => {
  if (target.packageId === 'start-os') return true
  if (selected !== undefined) return selected
  if (!bridgeHost(binding, true)) return false
  return bridgeHost(binding, false) ? null : true
}
