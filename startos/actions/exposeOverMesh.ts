import {
  exposureId,
  exposures,
  type ExposureTarget,
} from '../fileModels/exposures.json'
import { magicDnsName, nvpnConfig } from '../fileModels/nvpnConfig.toml'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { bridgeHost, shareBindingFor, shareSsl } from '../utils'

const { InputSpec, Value } = sdk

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
    const target = (prefill as { urlPluginMetadata?: ExposureTarget } | null)
      ?.urlPluginMetadata
    const binding = target ? await shareBindingFor(effects, target) : null
    const required = target ? shareSsl(target, binding) : null

    return InputSpec.of({
      urlPluginMetadata: Value.hidden<ExposureTarget>(),
      meshPort: Value.number({
        name: i18n('Port'),
        description: i18n(
          'The port your other devices will use to reach this service over the mesh.',
        ),
        required: true,
        default:
          (required ? binding?.addSsl?.preferredExternalPort : null) ??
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
    const binding = await shareBindingFor(effects, target)
    if (!binding) throw new Error(i18n('That interface no longer exists.'))

    const ssl = shareSsl(target, binding, input.https) ?? false
    const addr = bridgeHost(binding, ssl)
    if (!addr)
      throw new Error(i18n('That interface is not reachable from this server.'))
    if (addr.usesMagicDns && !(await nvpnConfig.read(magicDnsName).once()))
      throw new Error(
        i18n(
          'This server has no Nostr VPN name yet. Start Nostr VPN and ask the network administrator to name this server on the Devices tab.',
        ),
      )

    const id = exposureId(target)
    await exposures.update(effects, (state) => {
      const retained = (state?.exposures ?? []).filter(
        (e) =>
          exposureId(e) !== id &&
          (e.packageId !== target.packageId ||
            e.interfaceId !== target.interfaceId),
      )
      if (retained.some((e) => e.meshPort === input.meshPort))
        throw new Error(
          i18n('Port ${port} is already shared over Nostr VPN.', {
            port: String(input.meshPort),
          }),
        )

      return {
        ...state,
        exposures: [...retained, { ...target, meshPort: input.meshPort, ssl }],
      }
    })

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
