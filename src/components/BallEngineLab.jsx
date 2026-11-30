import { useState } from 'react';
import { initialBall, playfield, stepBall } from '../lib/pongBallEngine';

const { width, height, ballSize, paddleWidth, paddleHeight, leftPaddleX, rightPaddleX } = playfield;
const initialRun = { ball: initialBall, frames: 0, collision: '', exited: false };

export default function BallEngineLab() {
  const [run, setRun] = useState(initialRun);
  const [frameTick, setFrameTick] = useState(true);
  const [gameActive, setGameActive] = useState(true);
  const [leftY, setLeftY] = useState(64);
  const [rightY, setRightY] = useState(400);
  const { ball, frames, collision, exited } = run;

  function advance(count) {
    if (!frameTick || !gameActive) return;
    setRun(current => {
      let next = { ...current, collision: '' };
      for (let i = 0; i < count && !next.exited; i++) {
        const step = stepBall(next.ball, { frameTick, gameActive, leftY, rightY });
        next = {
          ball: step.ball,
          frames: next.frames + 1,
          collision: step.collisions.join(' and ') || next.collision,
          exited: step.ball.x + ballSize <= 0 || step.ball.x >= width
        };
      }
      return next;
    });
  }

  return (
    <section className="detail-panel pong-lab" aria-labelledby="pong-lab-heading">
      <h2 id="pong-lab-heading">Interactive Ball Engine Lab</h2>
      <p>JavaScript visualization of the audited RTL behavior. In Experience Mode, step the ball through enabled clock edges and move the simulated paddle inputs. The lab does not execute Verilog or program hardware.</p>
      <div className="pong-lab-interactive">
        <div>
          <svg className="pong-playfield" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Simulated ball and paddle positions on a 640 by 480 playfield">
            <line x1="320" x2="320" y1="0" y2={height} className="pong-center-line" />
            <rect x={leftPaddleX} y={leftY} width={paddleWidth} height={paddleHeight} className="pong-paddle" />
            <rect x={rightPaddleX} y={rightY} width={paddleWidth} height={paddleHeight} className="pong-paddle" />
            <rect x={ball.x} y={ball.y} width={ballSize} height={ballSize} className="pong-ball" />
          </svg>
          <p className="case-caption">640 × 480 logical pixels. Paddles are inputs to the model.</p>
        </div>
        <div className="architecture-details pong-controls">
          <div className="pong-actions">
            <button type="button" disabled={exited} onClick={() => advance(1)}>Step 1 frame</button>
            <button type="button" disabled={exited} onClick={() => advance(10)}>Step 10 frames</button>
            <button type="button" onClick={() => setRun(initialRun)}>Reset</button>
          </div>
          <label><input type="checkbox" checked={frameTick} onChange={event => setFrameTick(event.target.checked)} /> frame_tick</label>
          <label><input type="checkbox" checked={gameActive} onChange={event => setGameActive(event.target.checked)} /> game_active</label>
          <label>
            Left paddle Y <output aria-hidden="true">{leftY}</output>
            <input type="range" aria-label="Left paddle Y" min="0" max={height - paddleHeight} value={leftY} onChange={event => setLeftY(Number(event.target.value))} />
          </label>
          <label>
            Right paddle Y <output aria-hidden="true">{rightY}</output>
            <input type="range" aria-label="Right paddle Y" min="0" max={height - paddleHeight} value={rightY} onChange={event => setRightY(Number(event.target.value))} />
          </label>
          <dl className="pong-readouts" aria-live="polite">
            <div><dt>Ball (X, Y)</dt><dd>{ball.x}, {ball.y}</dd></div>
            <div><dt>Velocity (X, Y)</dt><dd>{ball.vx}, {ball.vy}</dd></div>
            <div><dt>Enabled frames</dt><dd>{frames}</dd></div>
            <div><dt>Collision in last step</dt><dd>{collision || 'None'}</dd></div>
          </dl>
          <p role="status">{exited ? 'Ball left the visible field. Reset to continue. This stop is a UI safeguard.' : !frameTick || !gameActive ? 'Position and velocity hold while either gate is off.' : 'Both update gates are enabled.'}</p>
        </div>
      </div>
      <p className="pong-lab-note">The model uses signed 11-bit next-position arithmetic, clamps Y before testing strict paddle overlap, and reverses only the velocity components that collide. A miss does not award points or reset the serve.</p>
    </section>
  );
}
