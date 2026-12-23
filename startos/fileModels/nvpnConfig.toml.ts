import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'
import { configSubpath } from '../utils'

const shape = z.looseObject({
  nostr: z
    .looseObject({ public_key: z.string().optional().catch(undefined) })
    .optional()
    .catch(undefined),
  peer_aliases: z.record(z.string(), z.string()).optional().catch(undefined),
})

/** Owned and written by `nvpn`. The package only reads it. */
export const nvpnConfig = FileHelper.toml(
  { base: sdk.volumes.main, subpath: configSubpath },
  shape,
)

/** The MagicDNS name mesh peers resolve to this server. */
export const magicDnsName = (config: z.infer<typeof shape>) => {
  const alias = config.peer_aliases?.[config.nostr?.public_key ?? '']
  return alias ? `${alias}.nvpn` : null
}
