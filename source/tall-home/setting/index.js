// Settings page inside the Zepp app (phone): Home Assistant address, token, and which devices to show.
const ORANGE = '#F0582F'
const DOMAIN_LABEL = { light: 'Lights', switch: 'Switches', fan: 'Fans', input_boolean: 'Toggles', scene: 'Scenes', script: 'Scripts' }

function section(title, children) {
  return View({ style: { marginTop: '22px' } }, [
    Text({ style: { fontSize: '13px', color: '#888', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' } }, title),
    ...children,
  ])
}

AppSettingsPage({
  build(props) {
    const s = props.settingsStorage
    const url = s.getItem('ha_url') || ''
    const token = s.getItem('ha_token') || ''
    const status = s.getItem('status') || (url && token ? '' : 'Enter your Home Assistant address and token')
    let all = []
    let fav = []
    try { all = JSON.parse(s.getItem('all_entities') || '[]') } catch (e) {}
    try { fav = JSON.parse(s.getItem('favourites') || '[]') } catch (e) {}

    const setFav = (id, on) => {
      const next = fav.filter((x) => x !== id)
      if (on) next.push(id)
      s.setItem('favourites', JSON.stringify(next))
    }

    // device toggles grouped by type
    const groups = []
    Object.keys(DOMAIN_LABEL).forEach((d) => {
      const items = all.filter((e) => e.domain === d)
      if (!items.length) return
      groups.push(section(DOMAIN_LABEL[d], items.map((e) =>
        View({ style: { borderBottom: '1px solid #eee', padding: '4px 0' } }, [
          Toggle({ label: e.name, value: fav.indexOf(e.id) !== -1, onChange: (v) => setFav(e.id, v) }),
        ])
      )))
    })

    return View({ style: { padding: '12px 20px 40px' } }, [
      Text({ style: { fontSize: '26px', fontWeight: 'bold' } }, 'Tall Home'),
      Text({ style: { fontSize: '14px', color: '#666', marginTop: '6px' } }, 'Control Home Assistant from your Bip 6.'),

      section('Home Assistant', [
        TextInput({
          label: 'Address',
          placeholder: 'https://xxxx.ui.nabu.casa',
          value: url,
          subStyle: { color: '#333' },
          onChange: (v) => s.setItem('ha_url', String(v).trim()),
        }),
        TextInput({
          label: 'Long-lived access token',
          placeholder: 'Profile → Security → Long-lived access tokens',
          value: token ? '•••••••• ' + token.slice(-6) : '',
          onChange: (v) => {
            const t = String(v).trim()
            if (t && t.indexOf('••') !== 0) s.setItem('ha_token', t) // ignore the masked placeholder
          },
        }),
        Text({ style: { fontSize: '14px', marginTop: '10px', color: status.indexOf('Connected') === 0 ? '#2a9d55' : ORANGE } }, status),
        Button({
          label: 'Refresh devices',
          style: { marginTop: '12px', fontSize: '14px', borderRadius: '20px', background: ORANGE, color: 'white' },
          onClick: () => s.setItem('refresh', String(Date.now())),
        }),
      ]),

      all.length
        ? section('Show on watch', [
            Text({ style: { fontSize: '13px', color: '#666', marginBottom: '6px' } },
              fav.length ? fav.length + ' selected · shown in this order' : 'Nothing selected — the watch shows all lights and switches'),
          ])
        : View({}, []),
      ...groups,
    ])
  },
})
