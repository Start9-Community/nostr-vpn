import { exposureId, exposures } from '../fileModels/exposures.json'
import { magicDnsName, nvpnConfig } from '../fileModels/nvpnConfig.toml'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { syncExportedUrls } from '../plugin/sync'
import { bridgeHost, findIface, hostFor, requiredSsl } from '../utils'

const { InputSpec, Value } = sdk

type TableMetadata = {
  packageId: string
  interfaceId: string
  hostId: string
  internalPort: number
}

export const exposeOverMesh = sdk.Action.withInput(
  'expose-over-mesh',

  async () => ({
    name: i18n('Share Over Nostr VPN'),
    description: i18n(
      'Make this interface reachable from your other Nostr VPN devices, at this server’s mesh address. Nothing is published to the internet.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'hidden',
  }),

  async ({ effects, prefill }) => {
    const target = (prefill as { urlPluginMetadata?: TableMetadata } | null)
      ?.urlPluginMetadata
    const host = target ? await hostFor(effects, target) : null
    const required = target ? requiredSsl(host, target) : null

    return InputSpec.of({
      urlPluginMetadata: Value.hidden<TableMetadata>(),
      meshPort: Value.number({
        name: i18n('Port'),
        description: i18n(
          'The port your other devices will use to reach this service over the mesh.',
        ),
        required: true,
        default:
          (required && target
            ? host?.bindings[target.internalPort]?.options.addSsl
                ?.preferredExternalPort
            : null) ??
          target?.internalPort ??
          null,
        min: 1,
        max: 65535,
        integer: true,
        warning: null,
        units: null,
        placeholder: null,
        immutable: false,
      }),
      https: Value.toggle({
        name: i18n('HTTPS'),
        description: i18n(
          'Share at this server’s Nostr VPN name, with a certificate from your server’s Root CA. Your other devices must trust that Root CA. Turn this on for a service that only works over a secure connection.',
        ),
        default: false,
      }),
    }).filter({ https: required === null }, true)
  },

  async () => null,

  async ({ effects, input }) => {
    const target = input.urlPluginMetadata
    const host = await hostFor(effects, target)
    if (!findIface(host, target.interfaceId))
      throw new Error(i18n('That interface no longer exists.'))

    const ssl = requiredSsl(host, target) ?? input.https ?? false
    if (!bridgeHost(host, target.internalPort, ssl))
      throw new Error(i18n('That interface is not reachable from this server.'))
    if (ssl && !(await nvpnConfig.read(magicDnsName).once()))
      throw new Error(
        i18n(
          'This server has no Nostr VPN name yet. Start Nostr VPN, name this server on the Devices tab of its control panel, then try again.',
        ),
      )

    const current = (await exposures.read((e) => e.exposures).once()) ?? []
    const id = exposureId(target)
    if (
      current.some((e) => e.meshPort === input.meshPort && exposureId(e) !== id)
    )
      throw new Error(
        i18n('Port ${port} is already shared over Nostr VPN.', {
          port: String(input.meshPort),
        }),
      )

    await exposures.merge(effects, {
      exposures: [
        ...current.filter((e) => exposureId(e) !== id),
        { ...target, meshPort: input.meshPort, ssl },
      ],
    })

    await syncExportedUrls(effects)

    return {
      version: '1' as const,
      title: i18n('Shared Over Nostr VPN'),
      message: i18n(
        'Saved. The address appears in this service’s list once the mesh is up.',
      ),
      result: null,
    }
  },
)
