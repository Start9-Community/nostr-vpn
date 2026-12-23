import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '4.1.18:2',
  releaseNotes: {
    en_US:
      'The StartOS dashboard now works over Nostr VPN: it is shared over HTTPS, at this server’s Nostr VPN name. If you already shared it, share it again. Other services can be shared over HTTPS too.',
    es_ES:
      'El panel de StartOS ahora funciona a través de Nostr VPN: se comparte por HTTPS, en el nombre de Nostr VPN de este servidor. Si ya lo habías compartido, compártelo de nuevo. Otros servicios también se pueden compartir por HTTPS.',
    de_DE:
      'Das StartOS-Dashboard funktioniert jetzt über Nostr VPN: Es wird per HTTPS unter dem Nostr-VPN-Namen dieses Servers freigegeben. Falls du es bereits freigegeben hast, gib es erneut frei. Auch andere Dienste lassen sich per HTTPS freigeben.',
    pl_PL:
      'Panel StartOS działa teraz przez Nostr VPN: jest udostępniany przez HTTPS pod nazwą Nostr VPN tego serwera. Jeśli był już udostępniony, udostępnij go ponownie. Inne usługi też można udostępniać przez HTTPS.',
    fr_FR:
      'Le tableau de bord StartOS fonctionne désormais via Nostr VPN : il est partagé en HTTPS, sous le nom Nostr VPN de ce serveur. Si vous l’aviez déjà partagé, partagez-le à nouveau. D’autres services peuvent aussi être partagés en HTTPS.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
