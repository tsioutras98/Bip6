// Settings page inside the Zepp app (phone): connection + which devices to show on the watch.
const ORANGE = '#F0582F'
const DOMAIN_LABEL = { light: 'Lights', switch: 'Switches & plugs', fan: 'Fans', input_boolean: 'Toggles', scene: 'Scenes', script: 'Scripts' }
const SRC_LABEL = { tuya: 'LSC / Smart Life', govee: 'Govee', ha: 'Home Assistant' }
const REGIONS = [['eu', 'Central Europe'], ['weu', 'Western Europe'], ['us', 'US West'], ['use', 'US East'], ['cn', 'China'], ['in', 'India']]

function section(title, children) {
  return View({ style: { marginTop: '22px' } }, [
    Text({ style: { fontSize: '13px', color: '#888', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' } }, title),
    ...children,
  ])
}

function chip(label, active, onClick) {
  return Button({
    label,
    style: {
      fontSize: '13px', borderRadius: '16px', margin: '0 6px 6px 0', padding: '0 12px',
      background: active ? ORANGE : '#eee', color: active ? 'white' : '#333',
    },
    onClick,
  })
}

function steps(lines) {
  return View({ style: { marginTop: '6px' } }, lines.map((l, i) =>
    Text({ style: { fontSize: '13px', color: '#555', lineHeight: '19px', marginBottom: '4px' } }, i + 1 + '. ' + l)
  ))
}

function secretInput(s, key, label, placeholder) {
  const v = s.getItem(key) || ''
  return TextInput({
    label,
    placeholder,
    value: v ? '•••••••• ' + v.slice(-4) : '',
    onChange: (t) => {
      t = String(t).trim()
      if (t && t.indexOf('••') !== 0) s.setItem(key, t) // ignore the masked placeholder
    },
  })
}

AppSettingsPage({
  build(props) {
    const s = props.settingsStorage
    const showHa = !!(s.getItem('ha_url') || s.getItem('show_ha'))
    const status = s.getItem('status') || ''
    let all = []
    let fav = []
    try { all = JSON.parse(s.getItem('all_entities') || '[]') } catch (e) {}
    try { fav = JSON.parse(s.getItem('favourites') || '[]') } catch (e) {}

    const setFav = (id, on) => {
      const next = fav.filter((x) => x !== id)
      if (on) next.push(id)
      s.setItem('favourites', JSON.stringify(next))
    }

    const tuya = [
      Text({ style: { fontSize: '14px', color: '#333', marginBottom: '6px' } },
        'For LSC Smart Connect, Smart Life and Tuya Smart devices. One-time setup:'),
      steps([
        'Move your lights from the LSC app to the free Smart Life app (reset each light, add it in Smart Life). Re-link Smart Life in Google Home afterwards.',
        'On iot.tuya.com create a free account and a Cloud project (type Smart Home, data center Central Europe).',
        'In the project: Devices → Link App Account → scan the QR code with Smart Life (Me → scan icon).',
        'Copy the Access ID and Access Secret from the project Overview into the fields below.',
      ]),
      TextInput({
        label: 'Access ID',
        placeholder: 'from the project Overview',
        value: s.getItem('tuya_id') || '',
        onChange: (v) => s.setItem('tuya_id', String(v).trim()),
      }),
      secretInput(s, 'tuya_secret', 'Access Secret', 'from the project Overview'),
      Text({ style: { fontSize: '13px', color: '#888', margin: '10px 0 6px' } }, 'Data center (same as your project)'),
      View({ style: { display: 'flex', flexDirection: 'row', flexWrap: 'wrap' } },
        REGIONS.map(([k, label]) => chip(label, (s.getItem('tuya_region') || 'eu') === k, () => s.setItem('tuya_region', k)))),
    ]

    const ha = [
      TextInput({
        label: 'Address',
        placeholder: 'https://xxxx.ui.nabu.casa',
        value: s.getItem('ha_url') || '',
        onChange: (v) => s.setItem('ha_url', String(v).trim()),
      }),
      secretInput(s, 'ha_token', 'Long-lived access token', 'Profile → Security → Long-lived access tokens'),
    ]

    const govee = [
      Text({ style: { fontSize: '14px', color: '#333', marginBottom: '6px' } }, 'For Govee lights. Get a free key:'),
      steps([
        'Govee Home app → Profile → Settings (gear) → Apply for API Key.',
        'Fill in name + reason (e.g. "control my lights from my watch"). The key arrives by email within minutes.',
        'Paste the key below.',
      ]),
      secretInput(s, 'govee_key', 'Govee API key', 'from the email Govee sends you'),
    ]

    const groups = []
    Object.keys(SRC_LABEL).forEach((src) => {
      Object.keys(DOMAIN_LABEL).forEach((d) => {
        const items = all.filter((e) => (e.src || 'ha') === src && e.domain === d)
        if (!items.length) return
        groups.push(section(SRC_LABEL[src] + ' · ' + DOMAIN_LABEL[d], items.map((e) =>
          View({ style: { borderBottom: '1px solid #eee', padding: '4px 0' } }, [
            Toggle({ label: e.name, value: fav.indexOf(e.id) !== -1, onChange: (v) => setFav(e.id, v) }),
          ])
        )))
      })
    })

    return View({ style: { padding: '12px 20px 40px' } }, [
      Text({ style: { fontSize: '26px', fontWeight: 'bold' } }, 'Tall Home'),
      Text({ style: { fontSize: '14px', color: '#666', marginTop: '6px' } }, 'Control your lights and plugs from your Bip 6.'),

      section('LSC / Smart Life (Tuya)', tuya),
      section('Govee', govee),
      showHa
        ? section('Home Assistant (optional)', ha)
        : View({ style: { marginTop: '16px' } }, [Button({ label: '+ Home Assistant (optional)', style: { fontSize: '13px', borderRadius: '16px', background: '#eee', color: '#333' }, onClick: () => s.setItem('show_ha', '1') })]),

      View({ style: { marginTop: '22px' } }, [
        status ? Text({ style: { fontSize: '14px', color: status.indexOf('Cannot') === -1 && status.indexOf('rejected') === -1 && status.indexOf('wrong') === -1 && status.indexOf('error') === -1 && status.indexOf('expired') === -1 ? '#2a9d55' : ORANGE, whiteSpace: 'pre-line' } }, status) : View({}, []),
        Button({
          label: 'Connect / refresh devices',
          style: { marginTop: '12px', fontSize: '14px', borderRadius: '20px', background: ORANGE, color: 'white' },
          onClick: () => s.setItem('refresh', String(Date.now())),
        }),
      ]),

      all.length
        ? section('Show on watch', [
            Text({ style: { fontSize: '13px', color: '#666', marginBottom: '6px' } },
              fav.length ? fav.length + ' selected · shown in this order' : 'Nothing selected — the watch shows all devices'),
          ])
        : View({}, []),
      ...groups,
    ])
  },
})
