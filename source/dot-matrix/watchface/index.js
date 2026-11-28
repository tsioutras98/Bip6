import '../shared/device-polyfill'
import { BIG_SPACE, HR_SPACE, ST_SPACE, PL_SPACE, RING } from './metrics'

// ---- layout (Bip 6: 390 x 450) ----
const TIME_X = 200
const HOUR_Y = 104
const MIN_Y = 244
const HR_C = [82, 152] // heart-rate ring centre
const ST_C = [82, 292] // step ring centre
const TOP_PILL = { x: 133, y: 22, w: 124, h: 34 }
const BOT_PILL = { x: 77, y: 396, w: 236, h: 38 }

const arr = (dir) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `${dir}/${i}.png`)
const NORMAL = hmUI.show_level.ONLY_NORMAL
const BOTH = hmUI.show_level.ONLY_NORMAL | hmUI.show_level.ONAL_AOD

function img(x, y, src, level) {
  return hmUI.createWidget(hmUI.widget.IMG, { x, y, src, show_level: level || NORMAL })
}

function tap(x, y, w, h, url) {
  hmUI.createWidget(hmUI.widget.BUTTON, {
    x, y, w, h, text: '',
    normal_src: 'empty.png', press_src: 'empty.png',
    click_func: () => hmApp.startApp({ appid: 1, url, native: true }),
    show_level: NORMAL,
  })
}

WatchFace({
  build() {
    hmUI.createWidget(hmUI.widget.FILL_RECT, { x: 0, y: 0, w: 390, h: 450, color: 0x000000, show_level: BOTH })

    // ---------- time: orange hour, white minutes ----------
    hmUI.createWidget(hmUI.widget.IMG_TIME, {
      hour_startX: TIME_X, hour_startY: HOUR_Y, hour_zero: 1, hour_space: BIG_SPACE,
      hour_array: arr('hour'), hour_align: hmUI.align.LEFT,
      minute_startX: TIME_X, minute_startY: MIN_Y, minute_zero: 1, minute_space: BIG_SPACE,
      minute_array: arr('min'), minute_follow: 0, minute_align: hmUI.align.LEFT,
      show_level: BOTH,
    })

    // ---------- battery pill ----------
    img(TOP_PILL.x, TOP_PILL.y, 'pill/top.png')
    img(TOP_PILL.x + 17, TOP_PILL.y + 10, 'icon/batt.png')
    hmUI.createWidget(hmUI.widget.TEXT_IMG, {
      x: TOP_PILL.x + 51, y: TOP_PILL.y + 7, w: 70, font_array: arr('pl'), h_space: PL_SPACE,
      align_h: hmUI.align.LEFT, type: hmUI.data_type.BATTERY, unit_en: 'pl/pct.png', unit_sc: 'pl/pct.png', unit_tc: 'pl/pct.png',
      show_level: NORMAL,
    })

    // ---------- heart-rate ring ----------
    img(HR_C[0] - RING / 2, HR_C[1] - RING / 2, 'ring/hr.png')
    img(HR_C[0] - 11, HR_C[1] - 48, 'icon/heart.png')
    hmUI.createWidget(hmUI.widget.TEXT_IMG, {
      x: HR_C[0] - 50, y: HR_C[1] - 18, w: 100, font_array: arr('hr'), h_space: HR_SPACE,
      align_h: hmUI.align.CENTER_H, type: hmUI.data_type.HEART, invalid_image: 'hr/none.png',
      show_level: NORMAL,
    })
    img(HR_C[0] - 21, HR_C[1] + 20, 'label/bpm.png')

    // ---------- step ring (orange ticks = progress to goal) ----------
    hmUI.createWidget(hmUI.widget.IMG_LEVEL, {
      x: HR_C[0] - RING / 2, y: ST_C[1] - RING / 2,
      image_array: Array.from({ length: 31 }, (_, i) => `ring/st${i}.png`), image_length: 31,
      type: hmUI.data_type.STEP, show_level: NORMAL,
    })
    img(ST_C[0] - 9, ST_C[1] - 46, 'icon/walk.png')
    hmUI.createWidget(hmUI.widget.TEXT_IMG, {
      x: ST_C[0] - 55, y: ST_C[1] - 12, w: 110, font_array: arr('st'), h_space: ST_SPACE,
      align_h: hmUI.align.CENTER_H, type: hmUI.data_type.STEP, show_level: NORMAL,
    })
    img(ST_C[0] - 36, ST_C[1] + 14, 'label/steps.png')

    // ---------- weather pill: temperature + condition ----------
    img(BOT_PILL.x, BOT_PILL.y, 'pill/bottom.png')
    hmUI.createWidget(hmUI.widget.TEXT_IMG, {
      x: BOT_PILL.x + 8, y: BOT_PILL.y + 9, w: 70, font_array: arr('pl'), h_space: PL_SPACE,
      align_h: hmUI.align.RIGHT, type: hmUI.data_type.WEATHER_CURRENT,
      negative_image: 'pl/minus.png', invalid_image: 'pl/none.png',
      unit_en: 'pl/degc.png', unit_sc: 'pl/degc.png', unit_tc: 'pl/degc.png',
      show_level: NORMAL,
    })
    hmUI.createWidget(hmUI.widget.IMG_LEVEL, {
      x: BOT_PILL.x + 90, y: BOT_PILL.y + 9,
      image_array: Array.from({ length: 29 }, (_, i) => `weather/${i}.png`), image_length: 29,
      type: hmUI.data_type.WEATHER_CURRENT, show_level: NORMAL,
    })

    // ---------- tap areas ----------
    tap(HR_C[0] - 62, HR_C[1] - 62, 124, 124, 'heart_app_Screen')
    tap(ST_C[0] - 62, ST_C[1] - 62, 124, 124, 'activityAppScreen')
    tap(BOT_PILL.x, BOT_PILL.y - 6, BOT_PILL.w, BOT_PILL.h + 12, 'WeatherScreen')
  },
})
