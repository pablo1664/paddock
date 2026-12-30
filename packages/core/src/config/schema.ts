/**
 * Paddock configuration: which Home Assistant entities appear where. This is the shape of paddock.yaml.
 * Kept as plain data so a future visual editor can read and write it.
 * When a field changes here, change validate.ts (the same shape, checked at startup) and configuration.md in docs/en and docs/fr.
 */

export interface LightConfig {
  id: string
  /** A `light.` entity, or a `switch.` / `input_boolean.` for a lamp on a plain relay (shown as a simple switch). */
  entity: string
  name: string
  room: string
  /** Material Symbols name, e.g. 'table_lamp'. */
  icon: string
  /** Optional occupancy sensor shown as "· presence" on the tile. */
  presence?: string
  /**
   * `false`: a simple switch on the wall, even for a lamp that could dim.
   * Without it, Paddock looks at what Home Assistant says the lamp can do.
   */
  dimmable?: boolean
}

export interface SceneConfig {
  id: string
  entity: string
  name: string
  icon: string
}

/** One row of the Lighting page: a room of lights, or the scenes + "all off" row. */
export type LightingRow = { type: 'room'; room: string } | { type: 'scenes' }

export interface PersonConfig {
  name: string
  entity: string
  /** 'initials' (the default): the letter. 'photo': the person's Home Assistant picture, when there is one. */
  avatar?: 'photo' | 'initials'
}

export interface CalendarConfig {
  entity: string
  name: string
  /** Where it comes from, shown in the agenda details (e.g. "iCloud") */
  source?: string
  /** Initials of the people concerned by every event of this calendar ('' = none). */
  people?: string
  /** Hour (0 to 23) from which an all-day event of the next day is an alert on the Home page (bins to take out…). */
  remindFrom?: number
}

export interface IndoorSensorConfig {
  label: string
  icon: string
  tone: 'accent' | 'blue'
  temperature: string
  humidity?: string
}

export interface CoverConfig {
  id: string
  entity: string
  name: string
  group: string
  /** A window that opens (roof window…): only moved from its own tile, never by "open / close all". */
  window?: boolean
}

export interface ClimateConfig {
  entity: string
  name: string
  /** Used when the thermostat does not report its own current temperature. */
  temperatureSensor?: string
}

export interface GateConfig {
  entity: string
  name: string
  /** Show an alert when open longer than this (minutes). */
  alertAfterMinutes: number
  /**
   * 'card' (default): a big card next to the thermostat. 'quick': a button in the row of quick actions;
   * opening then takes a second press, closing one.
   */
  place?: 'card' | 'quick'
}

export interface CinemaConfig {
  /** input_boolean that runs your "cinema mode" automations. */
  toggle: string
  /** Lights that must be off (ids from lighting.lights). */
  dimLights: string[]
  screen: { down: string; up: string }
  projector: { on: string; off: string }
  amplifier: string
  /** Light tile shown on the cinema page (id from lighting.lights). */
  light?: string
  /** TV / Apple TV of the room: now playing card and remote. */
  player?: { name: string; media: string; remote: string }
}

export interface AlertsConfig {
  batteries: string[]
  batteryLow: number
  /** Météo-France vigilance sensor (yellow / orange / red, or Jaune / Orange / Rouge). */
  vigilance?: string
  /** Météo-France next rain sensor (1_hour_forecast attribute). */
  nextRain?: string
  /** Person sensors; defaults to the cameras' person sensors */
  people?: { name: string; sensor: string }[]
  /** Equipment to keep an eye on (boiler, stove, internet…): shown only when something is wrong. */
  watch?: WatchConfig[]
}

/** An alert on any entity. Without a condition: when it is on. With several: when one of them is met. */
export interface WatchConfig {
  /** Title of the alert, e.g. "Boiler pressure". */
  name: string
  entity: string
  /** Material Symbols name. Default: a wrench. */
  icon?: string
  /** What is wrong, in a few words. Default: the value or the state. */
  detail?: string
  /** Alert when the state is this one. Write 'on' and 'off' between quotes. */
  state?: string
  /** Alert when the state is anything else than this normal one. */
  notState?: string
  /** Alert when the number is under this. */
  below?: number
  /** Alert when the number is over this. */
  above?: number
  /** Only once the state has lasted this long (not for `below` and `above`). */
  afterMinutes?: number
}

export interface TvConfig {
  media: string
  remote: string
  name: string
  /** Word that identifies this TV's Plex player (passed to the play script). */
  plexKeyword: string
  /** "au cinéma", "in the living room" — used in "Open Plex …". */
  where: string
  /** Remote title, e.g. "Apple TV du cinéma". */
  remoteTitle: string
}

export interface MoviesConfig {
  /** plex-info service (see server/plex-info). */
  server: string
  /** Script that opens the movie in Plex on the chosen TV. */
  playScript: string
  tvs: TvConfig[]
}

export interface SpeakerConfig {
  /** Music Assistant player */
  entity: string
  name: string
  /** Players grouped with it before playing (e.g. the second HomePod of a stereo pair). */
  members?: string[]
  /**
   * What it looks like on the Music screen: a Material Symbols name (`speaker`, `speaker_group`, `tv`…)
   * or one of Paddock's own: `round_speaker`, `round_speaker_pair`.
   * Without it: two speakers when `members` is set, one otherwise.
   */
  icon?: string
}

export interface MusicConfig {
  /** Default player (Music Assistant). */
  player: string
  speakers: SpeakerConfig[]
  /** Playlist shown in the queue. */
  playlist?: string
}

/** One colour (or level) of a rate with coloured days. */
export interface RateColourConfig {
  /** The sensor's state for this colour, as Home Assistant reports it, e.g. "Rouge" or "RED". */
  state: string
  /** Shown name, e.g. "Red day". */
  name: string
  /** Colour of the swatch. */
  tone: 'blue' | 'white' | 'red' | 'green' | 'yellow'
  /** An alert on the Home page: on such a day (`day`), the day before (`eve`), or both. */
  alert?: 'day' | 'eve' | 'both'
  /** Sensor counting the days of this colour left in the season. */
  left?: string
}

/** A rate whose price depends on the colour of the day (for instance Tempo in France). */
export interface RateConfig {
  /** Title of the card, e.g. the name of the offer. */
  name: string
  /** Sensor whose state is today's colour (one of `colours[].state`). */
  today: string
  /** Same for tomorrow, often published during the day: unknown until then. */
  tomorrow?: string
  colours: RateColourConfig[]
  /** binary_sensor that is on during off-peak hours: the period is shown with the electricity of `home.status`. */
  offPeak?: string
  /** Sensor giving the time of the next change of period. */
  offPeakChange?: string
}

export interface EnergyConfig {
  /** Live rates (%) used until today's statistics are loaded */
  autonomy?: string
  selfConsumption?: string
  /** Battery level in kWh */
  battery?: string
  /** Capacity in kWh; omit for a virtual battery (no %) */
  batteryCapacityKwh?: number
  /** Shown under the battery when there is no capacity, e.g. "Virtual battery" */
  batteryNote?: string
  /**
   * For a battery without capacity: the kWh at which its card looks full (the level is drawn in its background).
   * Default 100.
   */
  batteryScaleKwh?: number
  /** Cumulative energy sensors (kWh) */
  solar?: string
  grid?: string
  green?: string
  discharge?: string
  charge?: string
  /** Live power drawn from the grid (a sensor in W, kW or VA): the grid card shows it instead of the last half hour's average. */
  power?: string
  /** Cumulative gas sensor (kWh). Gas meters often report a day or two late: the last day known is shown, with its date. */
  gas?: string
  /**
   * Cost sensors of the electricity, one per period of the rate: today's total is shown. Home Assistant makes them
   * for each meter of its Energy dashboard that has a price (`sensor.…_cost`). The standing charge is not in them.
   */
  cost?: string[]
  /** Rate of the day: today's and tomorrow's colour on the Energy page, alerts on the Home page. */
  rate?: RateConfig
}

export interface DeviceConfig {
  entity: string
  name: string
  icon: string
  /** Status texts, e.g. "Filtering" / "Stopped" */
  on: string
  off: string
  /**
   * A `select` or `input_select` with two to five options (e.g. On / Auto / Off): the tile then shows them as one
   * button with several states, in place of its switch. What each state does is set up in Home Assistant.
   */
  mode?: string
}

export interface OutdoorConfig {
  /** Pool water temperature */
  pool?: string
  /** Big tile under the pool (pump) */
  poolDevice?: DeviceConfig
  devices: DeviceConfig[]
}

/**
 * Cleaning modes as two choices: what (vacuum, mop, both) and how hard (quick, normal…).
 * `options[kind][level]` is the matching option of the select entity; a missing pair is not offered.
 */
/** Game console (PlayStation Network integration + optional power switch, e.g. ps5-mqtt). */
export interface GamingConfig {
  /** Column title */
  name: string
  /** Console media player from the PlayStation Network integration (game title and artwork) */
  console: string
  account?: {
    /** sensor: online status (online, away, offline…) */
    status?: string
    /** sensor: last online */
    lastOnline?: string
    /** sensor: now playing (its history gives the last game played) */
    nowPlaying?: string
    /** sensor: trophy level */
    trophyLevel?: string
    /** sensor: online ID */
    onlineId?: string
    /** image: avatar */
    avatar?: string
    /** binary_sensor: PlayStation Plus */
    plus?: string
    /** sensors: progress to the next trophy level (%) and trophy counts */
    nextLevel?: string
    platinum?: string
    gold?: string
    silver?: string
    bronze?: string
  }
  /** switch: on = awake, off = rest mode (ps5-mqtt) */
  power?: string
  /** Free personal key from rawg.io (developer, publisher, genres, Metacritic score). Keep it in the private config. */
  rawgKey?: string
  /**
   * Sound of the wall tablet while a trailer plays: its media player (Fully Kiosk) is set to `volume` %
   * when a trailer opens and back to `restore` % (default 0) when it closes. Only on the Android tablet.
   */
  trailerSound?: { player: string; volume?: number; restore?: number }
  /** Wikipedia language for the game description (default: the interface language) */
  wikipedia?: string
}

export interface RobotModesConfig {
  kinds: { id: string; label: string; icon?: string }[]
  levels: { id: string; label: string; icon?: string }[]
  options: Record<string, Record<string, string>>
  /** Mode preselected for the next run (defaults to the robot's current mode) */
  default?: { kind: string; level: string }
}

export interface RobotConfig {
  entity: string
  /** Panel title (room) and robot model */
  name: string
  model: string
  battery?: string
  /** select entity with the cleaning modes */
  mode?: string
  /** Modes as a "what × intensity" grid. Without it, a button cycles through the modes. */
  modes?: RobotModesConfig
  /** Display names of the modes (button without grid) */
  modeLabels?: Record<string, string>
  /** Sensor reporting error codes */
  error?: string
  /** Rooms for vacuum.clean_area (HA areas linked to the robot's rooms) */
  rooms?: { area: string; name: string }[]
  /** Rooms grouped in zones (area ids): the panel then shows the zones, rooms on demand */
  zones?: { id: string; name: string; icon: string; rooms: string[] }[]
}

export interface CameraConfig {
  entity: string
  name: string
  /** binary_sensor "person detected" */
  person?: string
  /** Refresh the snapshot every few seconds in the grid */
  live?: boolean
}

export interface CamerasConfig {
  list: CameraConfig[]
  /**
   * The doorbell: `event` is an `event` entity that fires at each ring, or a `binary_sensor` that turns on
   * when someone rings (e.g. the "Visitor" sensor of a Reolink doorbell); `camera` is the camera to show.
   */
  doorbell?: { event: string; camera: string }
  /** select entities of the security system; the first one is read, all are set */
  security?: string[]
  /**
   * Media folder of Home Assistant holding the recorded detections, one folder per camera
   * (`<camera>/<YYYY-MM-DD>_<HH-MM-SS>_<camera>_<kind>.jpg|png|mp4`), e.g.
   * `media-source://media_source/local/eufy_home_security`. Without it the Events tab stays empty.
   */
  eventsRoot?: string
}

export interface AutomationsConfig {
  /**
   * false: no schedules or modes made on the wall. The Automations tab and the badges on the tiles disappear,
   * and Home Assistant refuses to save or run any (useful when Home Assistant's own automations already drive the home).
   * A time range already started when it is turned off still ends, so what it switched on does not stay on.
   * On when absent.
   */
  enabled?: boolean
  /**
   * Sensors that schedules may start from or ask about, besides the presence detectors of the lights and the
   * "person" sensors of the cameras, which are offered on their own. `on` / `off`: its two states in words
   * ("Open" / "Closed" for a door).
   */
  sensors?: { entity: string; name: string; icon?: string; on?: string; off?: string }[]
}

/** One room of the Heating page. */
export interface HeatingZoneConfig {
  name: string
  /** Material Symbols name, e.g. 'fireplace', 'bed', 'desk'. */
  icon: string
  /** climate entity of the room. Omit for a room that only has a temperature sensor. */
  entity?: string
  /** Sensor giving the room's real temperature; wins over the thermostat's own (a heater's probe is often wrong). */
  temperature?: string
  humidity?: string
  /**
   * Sensor whose value is shown as the setpoint instead of the thermostat's, e.g. a setpoint computed by
   * your automations. The zone is then read-only.
   */
  setpoint?: string
  /** true: shows the setpoint without − / + nor power button, when your automations set it. */
  readOnly?: boolean
  /**
   * Modes offered in the room's panel (a press on the tile opens it), among the thermostat's own
   * (off, heat, cool, auto, dry, fan_only, heat_cool). Default: all of them.
   */
  modes?: string[]
  /**
   * Fan speeds offered in the panel, in this order, with their shown names, e.g. `{ quiet: '1', low: '2' }`
   * (a pellet stove's power). Default: all the thermostat's fan modes, as it names them.
   */
  fanModes?: Record<string, string>
  /**
   * true: also on the Home page, in place of the thermostat when `home.climate` is not set (up to 4 rooms).
   * When no room says so, the first rooms are shown.
   */
  home?: boolean
}

/** A heater, an air conditioner or a radiator of a room of the Home page. */
export interface RoomDeviceConfig {
  /** Shown while it is at work, e.g. "Stove". Radiators that share a name are shown once. */
  name: string
  /** Material Symbols name, e.g. 'fireplace', 'mode_fan'. Default: a flame, or a snowflake when cooling. */
  icon?: string
  /** climate entity */
  entity: string
  /** Entity that tells it is at work, for a thermostat that does not say so itself (no `hvac_action`, or always `off`). */
  active?: string
  /** State of `active` that means "at work". Default: 'on'. */
  activeState?: string
}

/** A room of the Home page: its temperature and what heats or cools it, nothing to set. A press opens the Heating page. */
export interface HomeRoomConfig {
  name: string
  /** Material Symbols name, e.g. 'weekend', 'bed', 'desk'. */
  icon: string
  /** Sensor of the room's real temperature. */
  temperature: string
  humidity?: string
  /** Temperature aimed for, shown while something heats or cools (e.g. the setpoint your automations compute). */
  target?: string
  /** Window and door sensors: "Window open" when one is open. */
  windows?: string[]
  /** timer that runs during a boost of the room: the minutes left are shown. */
  boost?: string
  /** true: the temperature of the last 24 hours as a curve, with its lowest and highest. */
  chart?: boolean
  /** Sensor that announces the next change of the temperature aimed for, and the names of its two attributes. */
  next?: { entity: string; time: string; target: string }
  /** Doors and windows of the room: entities of `home.status.openings`. */
  openings?: string[]
  /** Covers of the room: ids of `covers`. */
  covers?: string[]
  /** Advises airing above this humidity (%), when the air outside is drier (needs `humidity` and the outdoor sensors of `sidebar`). */
  airAbove?: number
  devices: RoomDeviceConfig[]
}

/** A door or window with a contact sensor (on = open). */
export interface OpeningConfig {
  name: string
  entity: string
  /** true: rain can come in, an alert says to close it when rain is expected (needs `home.alerts.nextRain`). */
  rain?: boolean
  /** An alert appears when it stays open longer than this; absent = never. */
  alertAfterMinutes?: number
}

/** One line of the Home page, read only: doors and windows, covers, alarm, electricity. */
export interface HomeStatusConfig {
  /** Doors and windows to the outside. The gate of `home.gate` is counted too. */
  openings: OpeningConfig[]
  /** alarm_control_panel whose state is shown (nothing is armed or disarmed from here). */
  alarm?: string
  /** true: when someone last rang or was seen at the doorbell (needs `cameras.doorbell`, and `person` on its camera). */
  doorbell?: boolean
  /** Sensor of the time your automation closes the covers (e.g. sensor.sun_next_dusk): shown while some are open. */
  coversClose?: string
}

/** A button of the Home page that is not about heating (a light, a fan…). */
export type HomeActionConfig = Omit<HeatingActionConfig, 'home'>

/** A button of the Heating page. */
export interface HeatingActionConfig {
  /**
   * input_boolean, switch, fan…: switched on and off.
   * script, scene, button: started with a press, never stopped from the wall.
   */
  entity: string
  name: string
  icon: string
  /** Line under the name, e.g. "Radiator off, fan stopped". */
  detail?: string
  /** true: also among the quick actions of the Home page. */
  home?: boolean
}

export interface HeatingConfig {
  /** Rooms, one tile each, in this order. */
  zones: HeatingZoneConfig[]
  /** input_select or select of a house-wide mode (comfort, eco, away…), shown as a row of choices. */
  mode?: { entity: string; name: string; labels?: Record<string, string> }
  /** Buttons: airing a room, a boost, "going upstairs"… Can be empty. */
  actions: HeatingActionConfig[]
  /** Values shown as a list (outdoor temperature, a computed setpoint…). */
  readings?: { name: string; entity: string; icon?: string }[]
}

/** What one tablet shows differently from the others. */
export interface TabletConfig {
  /** Rooms of the side panel on this tablet (replaces `sidebar.indoor`). */
  indoor?: IndoorSensorConfig[]
  /** Heating actions (their entity) offered on this tablet's Home page, in this order (replaces their `home` flags). */
  homeActions?: string[]
}

export interface PaddockConfig {
  /** Per-tablet differences, chosen by opening /local/paddock.html?tablet=<name> (remembered on the device). */
  tablets?: Record<string, TabletConfig>
  locale: 'fr' | 'en'
  /** Minutes without a touch before the screensaver; 0 = no screensaver. */
  idleMinutes: number
  /** Schedules and modes made on the wall; on when absent. */
  automations?: AutomationsConfig
  /** Minutes without a touch before going back to the Home page (tablet only); absent = stays on the page shown. */
  homeAfterMinutes?: number
  home: {
    summary?: string
    climate?: ClimateConfig
    /**
     * Rooms shown read-only on the Home page, in place of the thermostat when `climate` is not set
     * and instead of the zones marked `home`: up to 4 next to the gate card, 6 without it.
     */
    rooms?: HomeRoomConfig[]
    /** Is everything closed, and is anything unusual: one read-only line under the tiles. */
    status?: HomeStatusConfig
    gate?: GateConfig
    /** Buttons of the Home page: lights, switches, scripts… They come first in the row. */
    actions?: HomeActionConfig[]
    /** false: no "Close the shutters" button on the Home page (they close by themselves). */
    closeCovers?: boolean
    cinema?: CinemaConfig
    alerts: AlertsConfig
  }
  covers: CoverConfig[]
  movies?: MoviesConfig
  /** Game console, shown on the cinema page instead of the player column */
  gaming?: GamingConfig
  music?: MusicConfig
  energy?: EnergyConfig
  outdoor?: OutdoorConfig
  /** Heating page: several rooms, a house-wide mode and heating buttons. */
  heating?: HeatingConfig
  cleaning?: { robots: RobotConfig[] }
  cameras?: CamerasConfig
  lighting: {
    rows: LightingRow[]
    lights: LightConfig[]
    scenes: SceneConfig[]
  }
  people: PersonConfig[]
  calendars: CalendarConfig[]
  sidebar: {
    weather?: string
    sun?: string
    outdoorTemperature?: string
    outdoorHumidity?: string
    /** Next tide under the weather: the "current tide" sensor of the Marées France integration (`rising` or `falling`). */
    tide?: string
    indoor: IndoorSensorConfig[]
    pool?: string
    /** true: today's and tomorrow's colour of the rate of the day under the indoor temperatures (needs `energy.rate`). */
    rate?: boolean
  }
}
