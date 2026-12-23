import type { T } from '@start9labs/start-sdk'
import { exposureId, exposures } from '../fileModels/exposures.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

export const stopSharingOverMesh = sdk.Action.withInput(
  'stop-sharing-over-mesh',

  async () => ({
    name: i18n('Stop Sharing Over Nostr VPN'),
    description: i18n(
      'Stop making this interface reachable from your other Nostr VPN devices.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'hidden',
  }),

  async () =>
    InputSpec.of({
      urlPluginMetadata: Value.hidden<
        T.PluginHostnameInfo & { interfaceId: string }
      >(),
    }),

  async () => null,

  async ({ effects, input }) => {
    const id = exposureId(input.urlPluginMetadata)
    await exposures.update(
      effects,
      (state) =>
        state && {
          ...state,
          exposures: state.exposures.filter((e) => exposureId(e) !== id),
        },
    )

    return {
      version: '1' as const,
      title: i18n('No Longer Shared'),
      message: i18n('That service is no longer reachable over Nostr VPN.'),
      result: null,
    }
  },
)
