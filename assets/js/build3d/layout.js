/*
 * Game 3 layout data.
 *
 * Every measurement is in metres. Slot positions are in case coordinates:
 * x to the open side, y up, z to the front. Nothing here knows about the
 * scene, so the numbers can be read (and changed) on their own.
 *
 * makeLayout() is given the translate helper and whether the PC Parts 3D Kit
 * loaded (hasKit). The kit's tower, motherboard and power supply have their
 * own sizes and places (the power supply sits at the top back), so the slot
 * positions and some titles depend on it. Without the kit the simple shapes
 * use the first set of numbers.
 */
import * as THREE from 'three';

export function makeLayout({ T, hasKit }) {
  const C = {
    ink: 0x1d2340, dark: 0x3b4263, mid: 0x6b7190, light: 0xd9dce8, metal: 0xc7ccd9, pale: 0xeef0f6,
    pcb: 0x2e9e6b, orange: 0xff7a45, yellow: 0xffc94a, teal: 0x2bb5a0, blue: 0x3a7bfd, red: 0xe5484d,
    shell: 0x2a2f45, front: 0x343a58, wood: 0xc99a6b, leg: 0x8a6a4a, copper: 0xc9824f
  };
  const CASE_POS = new THREE.Vector3(0.55, 0.754, -0.08);   // a few millimetres above the desk, like the case feet
  const CW = hasKit ? 0.2 : 0.22, CH = hasKit ? 0.44 : 0.48, CD = hasKit ? 0.4 : 0.46;   // inside of the case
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

  /*
   * The PC Parts 3D Kit tower (kit units: 1 = 100 mm, origin in the middle of the case). kc() turns kit case
   * units into these case coordinates and kb() turns kit motherboard units into them (the board stands on the
   * left wall, facing +x). The numbers are read from build3d/pc-kit.js: Case(), Board(), Full(), PSU(), HDD().
   * The rear ports are the I/O shield built in game-build3d.js (REAR_IO below).
   */
  const kc = (x, y, z) => [0.1 * x, 0.1 * y + 0.229, 0.1 * z];
  const kb = (x, y, z) => kc(-0.73 + y, -0.225 - x, -0.73 + z);
  const REAR_Z = -2.0;                  // kit z of the I/O shield and the ports on it
  const REAR_IO = [                     // [port type, kit x, kit y, scale, slot id]
    ['usb', -0.46, 1.08, 1, 'port-usb1'], ['usb', -0.02, 1.08, 1, 'port-usb2'],
    ['eth', -0.46, 0.74, 1, 'port-lan'], ['usb', -0.02, 0.81, 0.9], ['usb', -0.02, 0.66, 0.9],
    ['hdmi', -0.46, 0.42, 0.8, 'port-hdmi'], ['vga', -0.02, 0.42, 0.7],
    ['jackb', -0.58, 0.06, 0.9], ['jackg', -0.34, 0.06, 0.9, 'port-audio'], ['jackp', -0.1, 0.06, 0.9]
  ];
  if (hasKit) {
    const at = (id, pos, size, n) => { SLOTS[id].pos = pos; SLOTS[id].size = size; if (n) SLOTS[id].n = n; };
    const portSize = { usb: [0.032, 0.016, 0.016], eth: [0.03, 0.028, 0.016], hdmi: [0.038, 0.016, 0.016], jackg: [0.022, 0.022, 0.016] };
    REAR_IO.forEach(p => { if (p[4]) at(p[4], kc(p[1], p[2], -2.06), portSize[p[0]]); });
    at('port-power', kc(-0.5, 1.92, -2.05), [0.044, 0.028, 0.016]);                   // AC inlet on the back of the PSU
    at('mb-standoffs', kb(0, 0, 0), [0.012, 0.305, 0.244]);
    at('psu-bay', kc(0, 1.74, -1.26), [0.152, 0.088, 0.142]);
    at('drive-bay', kc(0.2, -2.0, 0.95), [0.104, 0.026, 0.15]);
    at('cpu-socket', kb(-0.45, 0.085, -0.3), [0.012, 0.05, 0.05]);
    at('cooler-mount', kb(-0.45, 0.13, -0.3), [0.02, 0.065, 0.065]);
    at('ram-slot-1', kb(-0.45, 0.1, 0.62), [0.016, 0.137, 0.012]);
    at('ram-slot-2', kb(-0.45, 0.1, 0.82), [0.016, 0.137, 0.012]);
    at('m2-slot', kb(0.05, 0.06, -0.45), [0.01, 0.026, 0.086]);
    at('pcie-slot', kb(0.3, 0.07, -0.55), [0.014, 0.014, 0.092]);
    at('mb-24pin', kb(0.15, 0.15, 1.1), [0.018, 0.056, 0.016]);
    at('mb-sata', kb(0.8, 0.065, 1.18), [0.014, 0.018, 0.012], [0, 0, 1]);           // the port opens to the front
    at('hdd-sata', kc(-0.13, -2.07, 0.19), [0.018, 0.014, 0.012]);
    SLOTS['mb-sata'].plugX = [0, 1, 0];                                                 // the board's SATA port stands on its side
    SLOTS['psu-bay'].label = T('Power supply bay (top back)');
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
    monitor: [-0.1, 0.75, -0.18], keyboard: [-0.1, 0.75, 0.12], mouse: [hasKit ? 0.25 : 0.22, 0.75, 0.14], speakers: [-0.52, 0.75, -0.16]
  };
  const ATTACH = hasKit   // where each device's cable leaves it
    ? { monitor: [-0.045, 0.145, 0.0076], keyboard: [0, 0.026, -0.085], mouse: [0, 0.01, -0.058], speakers: [0.03, 0.05, -0.046] }
    : { monitor: [0, 0.24, -0.02], keyboard: [0, 0.012, -0.076], mouse: [0, 0.01, -0.056], speakers: [0.03, 0.05, -0.046] };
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
  /* The fixed part of the power cables: power-cable in room coordinates (from the wall socket),
     atx-24pin in case coordinates (from the power supply). Both end at their slot. */
  const POWER_PATH = hasKit ? {
    // from the plug in the power strip, behind the speaker and the case, up to the PSU
    'power-cable': [[0.087, 0.796, -0.33], [0.11, 0.8, -0.355], [0.3, 0.775, -0.365], [0.44, 0.82, -0.375], [0.49, 1.02, -0.38]],
    // from the plug in the PSU's 24-pin socket, round the cooler to the board
    'atx-24pin': [kc(-0.36, 1.94, -0.245), kc(-0.2, 1.75, 0.1), kc(0, 1.0, 0.6), kc(0.1, -0.2, 0.62)]
  } : {
    'power-cable': [[0.78, 0.0, -0.62], [0.72, 0.5, -0.56], [0.62, 0.79, -0.45]],
    'atx-24pin': [[0.0, 0.094, -0.09], [0.03, 0.11, 0.0], [0.03, 0.18, 0.06], [-0.02, 0.28, 0.045]]
  };

  /* The kit's room around the desk (room coordinates, metres). */
  const SCENE = hasKit ? {
    lab: [-0.14, 0.983, -0.04],           // the kit's lab, placed so its main desk is this desk; its floor is at y = -0.14
    strip: [0.06, 0.75, -0.33],           // power strip on the desk; its outlets are at x - 0.08, - 0.027, + 0.027, + 0.08
    stripTop: 0.771,
    pcOutlet: 0.087, monitorOutlet: 0.033,
    floorOutlet: [0.72, -0.139, -0.36],   // under the desk grommet
    // where a cable's far end is plugged in: [plug type, position, which way the plug points]
    from: {
      'power-cable': ['wall', [0.087, 0.771, -0.33], [0, 1, 0], 'room'],
      'atx-24pin': ['atx24', kc(-0.36, 1.94, -0.525), [0, 0, 1], 'case']
    }
  } : null;

  return {
    SCENE,
    C, CASE_POS, CW, CH, CD, MB, mbp, NX, NZ, MBREQ,
    SLOTS, LEVELS, VIEWS, KIND, ENDS, HOME, ATTACH, ROUTE, CABLE_LOOK, DEAD, POWER_PATH, REAR_IO, REAR_Z, kc
  };
}
