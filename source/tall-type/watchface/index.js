import '../shared/device-polyfill'
import { BIG_W, BIG_H, SM_H } from './metrics'

// ---- layout (Bip 6: 390 x 450, corner radius 86) ----
const HOUR_RIGHT = 182 // hour column is right-aligned to this x
const MIN_LEFT = 196 // minute column is left-aligned to this x
const CUR_Y = 160 // current minute row
const PITCH = 124 // distance between minute rows
const HOUR_Y = CUR_Y // hour sits on the same line as the current minute
const MASK_H = 74 // previous minute is cut off under the top data row

const COL1 = 32
const COL2 = 196
const COL3 = 312
const TOP_Y = 30
const LABEL_Y = TOP_Y + SM_H + 4
const BOTTOM_Y = 408
const BOTTOM_MASK_Y = CUR_Y + PITCH + BIG_H + 2 // hides the row rolling in from below
const ROLL_MS = 650 // duration of the minute roll
const FRAME_MS = 25

const big = (d) => `big/${d}.png`
const small = (d) => `small/${d}.png`
const SMALL_ARR = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(small)
const BIG_ARR = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(big)
const WEEK_ARR = [1, 2, 3, 4, 5, 6, 7].map((i) => `week/${i}.png`)

const MAX_W = Math.max(...Object.keys(BIG_W).map((k) => BIG_W[k]))
const NORMAL =hmUI.show_level.ONLY_NORMAL
const AOD = hmUI.show_level.ONAL_AOD

let timeSensor = null
let hourDigits = []
let rows = [] // 4 rows: [prev, current, next, incoming] -> each [tensWidget, onesWidget]
let visible = true
let rollTimer = null

function pad2(n) {
  return n < 10 ? '0' + n : '' + n
}

function digitPair(y) {
  return [0, 1].map(() =>
    // w is the widest glyph so any digit fits when the src changes
    hmUI.createWidget(hmUI.widget.IMG, { x: 0, y, w: MAX_W, h: BIG_H, src: big(0), show_level: NORMAL }),
  )
}

function placeLeft(widgets, str, x, y) {
  let cx = x
  for (let i = 0; i < widgets.length; i++) {
    const ch = str[i]
    if (ch === undefined) {
      widgets[i].setProperty(hmUI.prop.VISIBLE, false)
      continue
    }
    widgets[i].setProperty(hmUI.prop.X, cx)
    widgets[i].setProperty(hmUI.prop.SRC, big(ch))
    widgets[i].setProperty(hmUI.prop.VISIBLE, true)
    cx += BIG_W[ch]
  }
}

function placeRight(widgets, str, right, y) {
  let w = 0
  for (let i = 0; i < str.length; i++) w += BIG_W[str[i]]
  placeLeft(widgets, str, right - w, y)
}

function getHourMinute() {
  const is24 = hmSetting.getTimeFormat() !== 0
  let h = timeSensor.hour
  const m = timeSensor.minute
  if (!is24) {
    h = h % 12
    if (h === 0) h = 12
    return { h: '' + h, m }
  }
  return { h: pad2(h), m }
}

const rowBaseY = (i) => CUR_Y + (i - 1) * PITCH

// show the minute column with `first` as the top (previous) row, shifted up by `offset` px
function placeColumn(first, offset) {
  for (let i = 0; i < rows.length; i++) {
    placeLeft(rows[i], pad2((first + i + 120) % 60), MIN_LEFT, 0)
  }
  setColumnY(offset, offset)
}

// tens digits and ones digits are separate "wheels" with their own offsets
function setColumnY(onesOffset, tensOffset) {
  for (let i = 0; i < rows.length; i++) {
    rows[i][0].setProperty(hmUI.prop.Y, Math.round(rowBaseY(i) - tensOffset))
    rows[i][1].setProperty(hmUI.prop.Y, Math.round(rowBaseY(i) - onesOffset))
  }
}

function stopRoll() {
  if (rollTimer !== null) {
    timer.stopTimer(rollTimer)
    rollTimer = null
  }
}

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

// instant redraw (screen wake, first build)
function update() {
  if (!timeSensor) return
  stopRoll()
  const t = getHourMinute()
  placeRight(hourDigits, t.h, HOUR_RIGHT, HOUR_Y)
  placeColumn(t.m - 1, 0)
}

// minute changed: roll the column up by one row, then settle
function onMinute() {
  if (!timeSensor) return
  if (!visible) return update()
  stopRoll()
  const t = getHourMinute()
  placeColumn(t.m - 2, 0) // the previous state, exactly as it was on screen
  // the first digit stays still; it only rolls when it changes (e.g. 49 -> 50, 59 -> 00)
  const rollTens = t.m % 10 === 0
  let elapsed = 0
  let swapped = rollTens
  rollTimer = timer.createTimer(0, FRAME_MS, () => {
    elapsed += FRAME_MS
    const p = Math.min(1, elapsed / ROLL_MS)
    const off = PITCH * easeInOutCubic(p)
    setColumnY(off, rollTens ? off : 0)
    if (!swapped && p >= 0.5) {
      // halfway: give each still-standing first digit its new value (e.g. next row 4 -> 5 at 48 -> 49)
      swapped = true
      for (let i = 0; i < rows.length; i++) {
        rows[i][0].setProperty(hmUI.prop.SRC, big(pad2((t.m - 1 + i + 120) % 60)[0]))
      }
    }
    if (p >= 1) update() // swap in the settled column (identical picture) + new hour
  }, {})
}

WatchFace({
  build() {
    hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0, y: 0, w: 390, h: 450, color: 0x000000,
      show_level: NORMAL | AOD,
    })

    // ---------- big time (normal mode, script-driven) ----------
    for (let i = 0; i < 4; i++) rows.push(digitPair(rowBaseY(i)))
    hourDigits = digitPair(HOUR_Y)

    // mask that crops the previous minute under the data row
    hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0, y: 0, w: 390, h: MASK_H, color: 0x000000, show_level: NORMAL,
    })
    // mask under the column, so the incoming row stays hidden until it rolls up
    hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0, y: BOTTOM_MASK_Y, w: 390, h: 450 - BOTTOM_MASK_Y, color: 0x000000, show_level: NORMAL,
    })

    // ---------- top data row ----------
    hmUI.createWidget(hmUI.widget.TEXT_IMG, {
      x: COL1, y: TOP_Y, w: 140, font_array: SMALL_ARR, h_space: 0,
      align_h: hmUI.align.LEFT, type: hmUI.data_type.STEP, show_level: NORMAL,
    })
    hmUI.createWidget(hmUI.widget.IMG, { x: COL1, y: LABEL_Y, src: 'label/steps.png', show_level: NORMAL })

    hmUI.createWidget(hmUI.widget.TEXT_IMG, {
      x: COL2, y: TOP_Y, w: 100, font_array: SMALL_ARR, h_space: 0,
      align_h: hmUI.align.LEFT, type: hmUI.data_type.HEART,
      invalid_image: 'small/none.png', show_level: NORMAL,
    })
    hmUI.createWidget(hmUI.widget.IMG, { x: COL2, y: LABEL_Y, src: 'label/bpm.png', show_level: NORMAL })

    hmUI.createWidget(hmUI.widget.IMG_DATE, {
      day_startX: COL3, day_startY: TOP_Y, day_zero: 1, day_space: 0,
      day_align: hmUI.align.LEFT,
      day_en_array: SMALL_ARR, day_sc_array: SMALL_ARR, day_tc_array: SMALL_ARR,
      show_level: NORMAL,
    })
    hmUI.createWidget(hmUI.widget.IMG_WEEK, {
      x: COL3, y: LABEL_Y, week_en: WEEK_ARR, week_tc: WEEK_ARR, week_sc: WEEK_ARR,
      show_level: NORMAL,
    })

    // ---------- bottom row ----------
    // distance walked today (from steps), e.g. "5.3 km"
    hmUI.createWidget(hmUI.widget.TEXT_IMG, {
      x: 40, y: BOTTOM_Y, w: 110, font_array: SMALL_ARR, h_space: 0,
      align_h: hmUI.align.LEFT, type: hmUI.data_type.DISTANCE,
      dot_image: 'small/dot.png', invalid_image: 'small/none.png',
      unit_en: 'small/km_unit.png', unit_sc: 'small/km_unit.png', unit_tc: 'small/km_unit.png',
      show_level: NORMAL,
    })
    hmUI.createWidget(hmUI.widget.IMG, { x: 336, y: BOTTOM_Y, src: 'label/m.png', show_level: NORMAL })
    // outside temperature (from the Zepp app's weather), aligned under Bpm
    hmUI.createWidget(hmUI.widget.TEXT_IMG, {
      x: COL2, y: BOTTOM_Y, w: 100, font_array: SMALL_ARR, h_space: 0,
      align_h: hmUI.align.LEFT, type: hmUI.data_type.WEATHER_CURRENT,
      negative_image: 'small/minus.png', invalid_image: 'small/none.png',
      unit_en: 'small/deg.png', unit_sc: 'small/deg.png', unit_tc: 'small/deg.png',
      show_level: NORMAL,
    })

    // ---------- tap areas -> native apps ----------
    const tap = (x, y, w, h, url) =>
      hmUI.createWidget(hmUI.widget.BUTTON, {
        x, y, w, h, text: '',
        normal_src: 'empty.png', press_src: 'empty.png',
        click_func: () => hmApp.startApp({ appid: 1, url, native: true }),
        show_level: NORMAL,
      })
    tap(20, 20, 150, 60, 'activityAppScreen') // steps
    tap(186, 20, 110, 60, 'heart_app_Screen') // heart rate
    tap(300, 20, 80, 60, 'ScheduleCalScreen') // date -> calendar
    tap(186, 392, 110, 50, 'WeatherScreen') // temperature
    tap(22, 392, 100, 50, 'activityAppScreen') // km
    tap(300, 392, 80, 50, 'CountdownAppScreen') // m -> timer

    // ---------- always-on display: hour + minute only ----------
    hmUI.createWidget(hmUI.widget.IMG_TIME, {
      hour_startX: 14, hour_startY: HOUR_Y, hour_zero: 1, hour_space: 0,
      hour_array: BIG_ARR, hour_align: hmUI.align.LEFT,
      minute_startX: MIN_LEFT, minute_startY: CUR_Y, minute_zero: 1, minute_space: 0,
      minute_array: BIG_ARR, minute_follow: 0, minute_align: hmUI.align.LEFT,
      show_level: AOD,
    })

    // ---------- time updates ----------
    timeSensor = hmSensor.createSensor(hmSensor.id.TIME)
    timeSensor.addEventListener(timeSensor.event.MINUTEEND, onMinute)
    hmUI.createWidget(hmUI.widget.WIDGET_DELEGATE, {
      resume_call: () => {
        visible = true
        update()
      },
      pause_call: () => {
        visible = false
        stopRoll()
      },
    })
    update()
  },

  onDestroy() {
    stopRoll()
    if (timeSensor) timeSensor.removeEventListener(timeSensor.event.MINUTEEND, onMinute)
  },
})
