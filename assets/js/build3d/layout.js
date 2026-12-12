/*
 * Game 3 layout data.
 *
 * Every measurement is in metres. Slot positions are in case coordinates:
 * x to the open side, y up, z to the front. Nothing here knows about the
 * scene, so the numbers can be read (and changed) on their own.
 *
 * makeLayout() is given the translate helper and whether the realistic PC
 * model loaded, because the real tower has its own rear panel and the slot
 * positions and titles depend on both.
 */
import * as THREE from 'three';

export function makeLayout({ T, hasModel }) {
  const C = {
    ink: 0x1d2340, dark: 0x3b4263, mid: 0x6b7190, light: 0xd9dce8, metal: 0xc7ccd9, pale: 0xeef0f6,
    pcb: 0x2e9e6b, orange: 0xff7a45, yellow: 0xffc94a, teal: 0x2bb5a0, blue: 0x3a7bfd, red: 0xe5484d,
    shell: 0x2a2f45, front: 0x343a58, wood: 0xc99a6b, leg: 0x8a6a4a, copper: 0xc9824f
  };
  const CASE_POS = new THREE.Vector3(0.55, 0.754, -0.08);   // a few millimetres above the desk, like the case feet
  const CW = hasModel ? 0.2504 : 0.22, CH = 0.48, CD = 0.46;   // the realistic tower is scaled to this size
  const MB = { x: -0.09, y: 0.29, z: -0.095 };          // motherboard surface centre
  const mbp = (u, v, dx) => [MB.x + (dx || 0), MB.y + v, MB.z + u];
  const NX = [1, 0, 0], NZ = [0, 0, -1];
  const MBREQ = [['mb-standoffs', 'motherboard']];

  const SLOTS = {
    'port-usb1': { label: T('USB port 1'), view: 'back', pos: [-0.072, 0.44, -0.236], size: [0.04, 0.028, 0.016], n: NZ, accepts: ['keyboard', 'mouse'] },
    'port-usb2': { label: T('USB port 2'), view: 'back', pos: [-0.072, 0.40, -0.236], size: [0.04, 0.028, 0.016], n: NZ, accepts: ['keyboard', 'mouse'] },
    'port-lan': { label: T('Ethernet (LAN) port'), view: 'back', pos: [-0.072, 0.36, -0.236], size: [0.04, 0.03, 0.016], n: NZ, accepts: [] },
    'port-hdmi': { label: T('HDMI port'), view: 'back', pos: [-0.072, 0.32, -0.236], size: [0.04, 0.028, 0.016], n: NZ, accepts: ['monitor'] },
    'port-audio': { label: T('Audio jack (green)'), view: 'back', pos: [-0.072, 0.28, -0.236], size: [0.04, 0.028, 0.016], n: NZ, accepts: ['speakers'] },
    'port-power': { label: T('Power inlet (on the power supply)'), view: 'back', pos: [-0.045, 0.05, -0.229], size: [0.046, 0.036, 0.016], n: NZ, accepts: ['power-cable'], req: [['psu-bay', 'psu']] },
    'mb-standoffs': { label: T('Motherboard mounting area'), view: 'inside', pos: [MB.x - 0.004, MB.y, MB.z], size: [0.012, 0.3, 0.24], n: NX, accepts: ['motherboard'] },
    'psu-bay': { label: T('Power supply bay (bottom back)'), view: 'inside', pos: [-0.025, 0.05, -0.15], size: [0.152, 0.088, 0.142], n: NX, accepts: ['psu'] },
    'drive-bay': { label: T('Drive bay (bottom front)'), view: 'inside', pos: [-0.04, 0.03, 0.13], size: [0.104, 0.03, 0.15], n: NX, accepts: ['hdd'] },
    'cpu-socket': { label: T('CPU socket'), view: 'inside', pos: mbp(-0.03, 0.06, 0.004), size: [0.012, 0.056, 0.056], n: NX, accepts: ['cpu'], req: MBREQ },
    'cooler-mount': { label: T('On top of the CPU'), view: 'inside', pos: mbp(-0.03, 0.06, 0.009), size: [0.02, 0.072, 0.072], n: NX, accepts: ['cpu-cooler'], req: [['cpu-socket', 'cpu']] },
    'ram-slot-1': { label: T('Memory (RAM) slot 1'), view: 'inside', pos: mbp(0.055, 0.06, 0.008), size: [0.016, 0.137, 0.012], n: NX, accepts: ['ram'], req: MBREQ },
    'ram-slot-2': { label: T('Memory (RAM) slot 2'), view: 'inside', pos: mbp(0.072, 0.06, 0.008), size: [0.016, 0.137, 0.012], n: NX, accepts: ['ram'], req: MBREQ },
    'm2-slot': { label: T('M.2 slot'), view: 'inside', pos: mbp(-0.03, -0.035, 0.004), size: [0.01, 0.026, 0.086], n: NX, accepts: ['ssd'], req: MBREQ },
    'pcie-slot': { label: T('PCIe x16 slot'), view: 'inside', pos: mbp(-0.065, -0.085, 0.008), size: [0.014, 0.014, 0.092], n: NX, accepts: ['gpu'], req: MBREQ },
    'mb-24pin': { label: T('24-pin power connector (motherboard)'), view: 'inside', pos: mbp(0.11, 0.02, 0.016), size: [0.018, 0.06, 0.016], n: NX, accepts: ['atx-24pin'], req: [['mb-standoffs', 'motherboard'], ['psu-bay', 'psu']] },
    'mb-sata': { label: T('SATA port (motherboard)'), view: 'inside', pos: mbp(0.11, -0.14, 0.008), size: [0.016, 0.02, 0.016], n: NX, accepts: ['sata-cable'], req: MBREQ },
    'hdd-sata': { label: T('SATA port (on the hard drive)'), view: 'inside', pos: [-0.06, 0.03, 0.0525], size: [0.024, 0.02, 0.012], n: NZ, accepts: ['sata-cable'], req: [['drive-bay', 'hdd']] }
  };

  /* The realistic tower has its own rear panel. Put each slot on the matching real port (positions measured from the model). */
  if (hasModel) {
    const at = (id, x, y, w, h, z) => { SLOTS[id].pos = [x, y, z || -0.226]; SLOTS[id].size = [w, h, 0.016]; };
    at('port-usb1', -0.1066, 0.3163, 0.014, 0.016);
    at('port-usb2', -0.0943, 0.3163, 0.014, 0.016);
    at('port-lan', -0.075, 0.3163, 0.016, 0.016);
    at('port-hdmi', -0.0166, 0.4054, 0.03, 0.013);
    at('port-audio', -0.0833, 0.3461, 0.013, 0.013);
    at('port-power', -0.0737, 0.0304, 0.042, 0.028);
  }

  const LEVELS = {
    1: {
      title: T('Connect the devices'),
      intro: T('Plug each device into the right port on the back of the system unit.'),
      tray: ['monitor', 'keyboard', 'mouse', 'speakers', 'power-cable'],
      slots: ['port-usb1', 'port-usb2', 'port-lan', 'port-hdmi', 'port-audio', 'port-power'],
      pre: { 'psu-bay': 'psu' },
      views: ['desk', 'back'], main: 'back', open: false
    },
    2: {
      title: T('Install the parts'),
      intro: T('The case is open. Put each part into the right place on the motherboard.'),
      tray: ['cpu', 'cpu-cooler', 'ram', 'ssd', 'gpu'],
      slots: ['cpu-socket', 'cooler-mount', 'ram-slot-1', 'ram-slot-2', 'm2-slot', 'pcie-slot'],
      pre: { 'port-hdmi': 'monitor', 'port-usb1': 'keyboard', 'port-usb2': 'mouse', 'port-audio': 'speakers', 'port-power': 'power-cable',
             'mb-standoffs': 'motherboard', 'psu-bay': 'psu', 'mb-24pin': 'atx-24pin' },
      views: ['desk', 'inside', 'back'], main: 'inside', open: true
    },
    3: {
      title: T('Build the whole computer'),
      intro: T('The case is empty. Install every part, then connect the power and data cables.'),
      tray: ['motherboard', 'psu', 'cpu', 'cpu-cooler', 'ram', 'gpu', 'hdd', 'atx-24pin', 'sata-cable', 'power-cable'],
      slots: ['mb-standoffs', 'psu-bay', 'drive-bay', 'cpu-socket', 'cooler-mount', 'ram-slot-1', 'ram-slot-2', 'pcie-slot',
              'mb-24pin', 'mb-sata', 'hdd-sata', 'port-power'],
      pre: { 'port-hdmi': 'monitor', 'port-usb1': 'keyboard', 'port-usb2': 'mouse', 'port-audio': 'speakers' },
      views: ['desk', 'inside', 'back'], main: 'inside', open: true
    }
  };

  // fit = the narrowest screen shape (width / height) that still shows the whole view
  const VIEWS = {
    desk: { label: T('Desk'), pos: [0.1, 1.6, 1.8], target: [0.1, 0.93, -0.1], fit: 1.45 },
    back: { label: T('Back'), pos: [0.22, 1.14, -1.08], target: [0.5, 0.98, -0.31], fit: 1.0 },
    inside: { label: T('Inside'), pos: [1.35, 1.15, 0.16], target: [0.5, 0.98, -0.06], fit: 1.0 }
  };

  const KIND = {
    monitor: 'device', keyboard: 'device', mouse: 'device', speakers: 'device',
    'power-cable': 'cable', 'atx-24pin': 'cable', 'sata-cable': 'cable'
  };
  const ENDS = { 'sata-cable': 2 };
  const HOME = {
    monitor: [-0.1, 0.75, -0.18], keyboard: [-0.1, 0.75, 0.12], mouse: [0.22, 0.75, 0.14], speakers: [-0.52, 0.75, -0.16]
  };
  const ATTACH = { monitor: [0, 0.24, -0.02], keyboard: [0, 0.012, -0.076], mouse: [0, 0.01, -0.056], speakers: [0.03, 0.05, -0.046] };
  const ROUTE = {
    monitor: [[-0.1, 0.82, -0.22], [-0.05, 0.756, -0.3], [0.3, 0.756, -0.37]],
    keyboard: [[0.05, 0.755, -0.05], [0.2, 0.755, -0.25], [0.34, 0.756, -0.37]],
    mouse: [[0.2, 0.755, -0.05], [0.24, 0.755, -0.3], [0.38, 0.756, -0.38]],
    speakers: [[-0.47, 0.756, -0.3], [0.0, 0.756, -0.38], [0.32, 0.758, -0.385]]
  };
  const CABLE_LOOK = {
    monitor: { r: 0.003, color: C.ink }, keyboard: { r: 0.0025, color: 0x55597a }, mouse: { r: 0.0022, color: 0x55597a },
    speakers: { r: 0.0022, color: C.pcb }, 'power-cable': { r: 0.0045, color: 0x15182a },
    'atx-24pin': { r: 0.007, color: 0x23263a }, 'sata-cable': { r: 0.0026, color: C.red }
  };
  const DEAD = ['power-cable', 'psu', 'atx-24pin', 'motherboard'];

  return {
    C, CASE_POS, CW, CH, CD, MB, mbp, NX, NZ, MBREQ,
    SLOTS, LEVELS, VIEWS, KIND, ENDS, HOME, ATTACH, ROUTE, CABLE_LOOK, DEAD
  };
}
