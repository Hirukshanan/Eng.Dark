export const playfield = {
  width: 640, height: 480, ballSize: 8, paddleWidth: 8, paddleHeight: 64,
  leftPaddleX: 24, rightPaddleX: 608
};

export const initialBall = { x: 316, y: 236, vx: 4, vy: 3 };
const { height, ballSize, paddleWidth, paddleHeight, leftPaddleX, rightPaddleX } = playfield;
const leftFace = leftPaddleX + paddleWidth;
const rightFace = rightPaddleX - ballSize;
const bottom = height - ballSize;

const signed11 = value => (value << 21) >> 21;

export function stepBall(ball, { frameTick, gameActive, leftY, rightY }) {
  if (!frameTick || !gameActive) return { ball, collisions: [] };

  const { x, y, vx, vy } = ball;
  const nextX = signed11(x + vx);
  const nextY = signed11(y + vy);
  const topHit = vy < 0 && nextY <= 0;
  const bottomHit = vy > 0 && nextY >= bottom;
  const boundedY = topHit ? 0 : bottomHit ? bottom : nextY;
  const overlaps = paddleY => boundedY < paddleY + paddleHeight && signed11(boundedY + ballSize) > paddleY;
  const leftHit = vx < 0 && x >= leftFace && nextX <= leftFace && overlaps(leftY);
  const rightHit = vx > 0 && x <= rightFace && nextX >= rightFace && overlaps(rightY);

  return {
    ball: {
      x: leftHit ? leftFace : rightHit ? rightFace : nextX,
      y: boundedY,
      vx: leftHit || rightHit ? signed11(-vx) : vx,
      vy: topHit || bottomHit ? signed11(-vy) : vy
    },
    collisions: [
      ...(topHit ? ['Top wall'] : bottomHit ? ['Bottom wall'] : []),
      ...(leftHit ? ['Left paddle'] : rightHit ? ['Right paddle'] : [])
    ]
  };
}
