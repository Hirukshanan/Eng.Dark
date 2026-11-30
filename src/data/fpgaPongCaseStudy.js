import BallEngineLab from '../components/BallEngineLab';

export const pongRepository = 'https://github.com/diludiludilu/fpga-pong';
export const pongMain = '34e421a7497908bb029f0d21e70496a63e63b9f9';
const engineRevision = '9d308b735922d39262441852c4a18f970f2514f4';
const rtl = `${pongRepository}/blob/${engineRevision}/rtl/ball_engine.v`;
const asset = `${import.meta.env.BASE_URL}projects/fpga-pong/`;

function waveform(name, alt, height) {
  return { src: `${asset}${name}.webp`, alt, width: 1300, height };
}

export const pongCover = waveform(
  'ball-engine-collision-waveforms',
  'Recorded Icarus Verilog traces showing top and bottom wall and left and right paddle velocity reversals.',
  724
);

export default {
  screenshotCaption: 'Recorded RTL simulation evidence from Icarus Verilog. No physical FPGA or VGA output is shown.',
  gallery: [
    { title: 'Wall and paddle collisions', description: 'Position clamps to each boundary or paddle face, and the corresponding signed velocity reverses.', image: pongCover },
    { title: 'Reset, frame gating and pause', description: 'The synchronous reset centers the ball. With either update gate off, the position holds.',
      image: waveform('ball-engine-reset-frame-waveform', 'Recorded reset, clock, frame tick, game activity and ball-position signals in the opening test sequence.', 630) },
    { title: 'Edge-touch miss', description: 'With the paddle ending at row 448, the ball reaches X = 600 at Y = 449. It continues to X = 604 without reversing.',
      image: waveform('ball-engine-edge-touch-miss', 'Recorded edge-touch sequence showing X advancing from 600 to 604 with positive horizontal velocity.', 570) }
  ],
  features: [
    { title: 'Frame-gated, signed RTL', description: 'Signed 11-bit coordinates and velocities update on a rising 100 MHz clock edge when frame_tick and game_active are high. Active-high synchronous reset takes priority and restores the initial position and velocity.' },
    { title: 'Ball geometry', description: 'The ball is 8 × 8 pixels. Its initial top-left position is (316, 236) and its initial velocity is (+4, +3) pixels per enabled update. The Y limits are 0 and 472.' },
    { title: 'Paddle overlap', description: 'The default paddles are 8 × 64 pixels at X = 24 and 608. The ball checks the inward faces at X = 32 and 600 using strict vertical overlap after Y is bounded. Edge-only contact is a miss.' },
    { title: 'Four-member team', description: 'Member 1 owns top-level integration and board constraints. Member 2 owns VGA timing and rendering. Member 4 owns button conditioning, paddles and the game-state controller. My role is Member 3, ball engine.' }
  ],
  architecture: {
    title: 'Implemented ball engine',
    summary: 'The ball_engine module is implemented and verified in RTL simulation at the pinned feature revision.',
    note: 'Solid links are implemented signal paths in the standalone engine. The tested module exposes ball coordinates.',
    source: rtl,
    contributionLabel: 'My RTL contribution',
    initialNode: 'update',
    groups: [
      { label: 'Inputs', left: 0.5, top: 0.5, width: 99, height: 18.7 },
      { label: 'Synthesizable Verilog · ball_engine', left: 0.5, top: 22.8, width: 99, height: 57.7 },
      { label: 'Outputs', left: 34, top: 82.4, width: 32.5, height: 16.5 }
    ],
    nodes: [
      { id:'control', title:'Clock and control inputs', label:'Clock and gates', x:150, y:62, description:'clk100 clocks the registers. reset is synchronous and active high. frame_tick and game_active must both be asserted for motion.' },
      { id:'paddles', title:'Paddle inputs', label:'Paddle Y inputs', x:750, y:62, description:'p1_y and p2_y are unsigned 10-bit inputs for the top edges of the left and right paddles.' },
      { id:'regs', title:'Coordinate and velocity registers', label:'Signed registers', x:150, y:166, description:'ball_x, ball_y, velocity_x and velocity_y are signed 11-bit registers.' },
      { id:'next', title:'Next-position calculation', label:'Next position', x:450, y:166, description:'The fixed-width additions produce signed 11-bit candidate coordinates from the current position and velocity.' },
      { id:'wall', title:'Wall collision detection', label:'Wall collisions', x:450, y:263, description:'Check the vertical direction and the candidate Y, then clamp Y to 0 or 472 on a hit.' },
      { id:'paddle', title:'Paddle collision detection', label:'Paddle collisions', x:750, y:263, description:'The current and next X must reach or cross the appropriate inner face in the direction of motion. The bounded ball span must strictly overlap the paddle span.' },
      { id:'update', title:'Frame-gated synchronous update', label:'Gated update', x:450, y:360, description:'Reset restores (316, 236) and (+4, +3). On an enabled frame, the engine commits the new coordinates and reverses the hit velocity components.', contribution:'I implemented the update logic, collision handling and self-checking testbench.' },
      { id:'output', title:'Ball coordinate outputs', label:'ball_x · ball_y', x:450, y:461, description:'Signed 11-bit coordinates identify the top-left ball pixel.' }
    ],
    connections: [
      ['control','update','Clocks, resets and enables the sequential update','M28 62 H14 V349 H324'],
      ['paddles','paddle','Supplies the Y bounds for both comparisons','M750 88 V234'],
      ['regs','next','Supplies the current position and velocity','M272 166 H324'],
      ['regs','output','Exposes the registered ball position','M150 192 V461 H324'],
      ['next','wall','Supplies the candidate Y','M450 192 V234'],
      ['next','paddle','Supplies candidate X','M550 192 V215 H700 V234'],
      ['wall','paddle','Supplies bounded Y for strict overlap','M572 263 H624'],
      ['wall','update','Supplies bounded Y and vertical reversal','M450 289 V331'],
      ['paddle','update','Supplies the face clamp and horizontal reversal','M750 289 V360 H576'],
      ['update','regs','Commits position and velocity at the rising edge','M328 375 H294 V178 H276']
    ]
  },
  plannedArchitecture: {
    title: 'Planned integrated FPGA architecture',
    summary: 'The board-level hierarchy is a design plan. The ball engine exists as standalone RTL, and its integration with display, controls and scoring is pending.',
    note: 'Dashed arrows show intended connections. The solid ball-engine node marks the existing module.',
    source: `${pongRepository}/blob/${pongMain}/docs/ARCHITECTURE.md`,
    showPlan: true,
    initialNode: 'ball',
    groups: [],
    nodes: [
      { id:'board', title:'Board clock and reset', label:'Clock and reset', x:150, y:62, planned:true, description:'The intended top level distributes the Nexys A7 100 MHz clock and the agreed reset convention.' },
      { id:'buttons', title:'Onboard pushbuttons', label:'Pushbuttons', x:450, y:62, planned:true, description:'Directional inputs are proposed for paddles and a center control for game state. Physical binding is pending.' },
      { id:'vga', title:'VGA timing', label:'VGA timing', x:150, y:166, planned:true, description:'The intended block supplies pixel coordinates, active video and VGA sync for a 640 × 480 display.' },
      { id:'condition', title:'Button conditioning', label:'Button filtering', x:450, y:166, planned:true, description:'Synchronize and debounce asynchronous pushbuttons before using them in game logic.' },
      { id:'fsm', title:'Game-state FSM', label:'Game FSM', x:750, y:166, planned:true, description:'The proposed controller owns ready, playing, paused and game-over states.' },
      { id:'tick', title:'Frame-tick generation', label:'Frame tick', x:150, y:263, planned:true, description:'The VGA timing block is expected to emit a one-cycle pulse for frame-rate game updates.' },
      { id:'paddle', title:'Paddle controller', label:'Paddle control', x:450, y:263, planned:true, description:'The planned controller drives both paddle positions inside the active display.' },
      { id:'ball', title:'Ball engine', label:'Ball engine RTL', x:750, y:263, description:'Standalone ball movement and collisions are implemented. Integrating this module into the top level remains pending.' },
      { id:'scoring', title:'Scoring and serve reset', label:'Scoring and serve', x:750, y:360, planned:true, description:'Future logic must detect side exits, award points, expose scores and reset the serve.' },
      { id:'renderer', title:'Pong renderer', label:'Renderer', x:450, y:360, planned:true, description:'The intended renderer uses pixel coordinates, paddle and ball positions, and scores to generate RGB.' },
      { id:'output', title:'VGA output', label:'VGA output', x:150, y:461, planned:true, description:'The intended VGA connector receives RGB and sync signals. No output from a physical board has been verified.' }
    ],
    connections: [
      ['board','vga','Supplies the system clock and reset','M150 88 V137',true],
      ['buttons','condition','Supplies asynchronous button levels','M450 88 V137',true],
      ['vga','tick','Produces a frame update enable','M150 192 V234',true],
      ['vga','renderer','Supplies coordinates and active video','M272 166 H289 V348 H324',true],
      ['vga','output','Supplies sync signals','M28 166 H15 V461 H25',true],
      ['condition','fsm','Supplies game control events','M572 166 H624',true],
      ['condition','paddle','Supplies paddle button events','M450 192 V234',true],
      ['fsm','ball','Supplies game_active','M750 192 V234',true],
      ['tick','paddle','Enables frame-rate paddle updates','M272 263 H324',true],
      ['tick','ball','Enables frame-rate ball updates','M196 289 V309 H710 V291',true],
      ['paddle','ball','Supplies paddle Y positions','M572 263 H624',true],
      ['paddle','renderer','Supplies paddle positions for rendering','M450 289 V331',true],
      ['ball','renderer','Supplies ball coordinates','M628 278 H605 V339 H576',true],
      ['ball','scoring','Supplies position for planned side-exit detection','M750 289 V331',true],
      ['scoring','ball','Planned serve reset; interface pending','M872 360 H888 V263 H876',true],
      ['scoring','renderer','Supplies planned score values','M628 368 H576',true],
      ['renderer','output','Supplies VGA RGB','M450 386 V408 H220 V432',true]
    ]
  },
  contributionTitle: 'Individual engineering contributions',
  contributions: [
    { title:'Ball movement and clock gating', description:'Implemented the ball registers, synchronous reset, frame-tick updates and hold behavior during pauses.', evidence:'Initial ball movement commit', url:`${pongRepository}/commit/3d6e406e797bec15bf41def4ed99d99c6fde3969` },
    { title:'Top and bottom wall bounces', description:'Clamped the next Y to the playfield boundary and reversed the signed vertical velocity.', evidence:'Wall collision commit', url:`${pongRepository}/commit/e5320510c74bbffaae53a49b3ac0e0cb8d72b45b` },
    { title:'Paddle hits, misses and testbench', description:'Implemented both inward-face tests and strict row overlap. Added self-checking tests for the paddles and for an edge-only miss.', evidence:'Paddle collision commit', url:`${pongRepository}/commit/${engineRevision}` }
  ],
  stackTitle: 'Hardware specifications and tools',
  stack: {
    'Target board': ['Digilent Nexys A7', 'Artix-7', '50T or 100T variant unconfirmed'],
    'Target timing': ['100 MHz system clock', '640 × 480 VGA'],
    'RTL and design tools': ['Verilog HDL', 'Vivado 2026.1 documented'],
    'Verified simulation': ['Icarus Verilog', 'VCD waveform format']
  },
  verification: {
    summary: 'The unchanged committed testbench passed in Icarus Verilog. Compiler and simulator both exited 0. The test ended at 10,570 ns of simulated time. The gallery comes from the recorded VCD.',
    checks: [
      'Center reset and horizontal and vertical movement.',
      'Position holds without frame_tick. Driving game_active low pauses movement and restoring it resumes movement.',
      'Both wall bounces and both paddle bounces reverse the expected velocity component.',
      'Edge-only contact continues past the paddle without a horizontal bounce.'
    ],
    links: [
      { label:'Pinned testbench', url:`${pongRepository}/blob/${engineRevision}/simulation/tb_ball_engine.v` },
      { label:'Pinned ball-engine revision', url:`${pongRepository}/tree/${engineRevision}` },
      { label:'Open PR #6', url:`${pongRepository}/pull/6` },
      { label:'Member 3 responsibilities', url:`${pongRepository}/issues/3` },
      { label:'Team project plan', url:`${pongRepository}/blob/${pongMain}/docs/PROJECT_PLAN.md` }
    ]
  },
  InteractiveDemo: BallEngineLab,
  limitations: [
    'PR #6 remains open at the audited revision. Review and merge into main are pending.',
    'RTL side-exit detection, point awarding, score outputs and the post-score serve reset remain pending.',
    'Top-level integration, VGA timing and rendering, paddle input integration and the game-state FSM remain planned.',
    'Synthesis, timing closure and physical FPGA deployment remain unverified.'
  ]
};
