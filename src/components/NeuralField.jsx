import { useEffect, useRef } from 'react';

function NeuralField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = canvas.parentElement;
    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    let width = 0;
    let height = 0;
    let animationId = 0;
    let lastDraw = 0;
    let visible = true;
    const frameInterval = 1000 / 24;
    const distanceLimit = 125;
    const opacitySteps = 8;
    let particles = [];

    const pointer = {
      x: 0,
      y: 0,
      active: false
    };

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    // Responsive canvas and particle density

    function resize() {
      const nextWidth = frame.clientWidth;
      const nextHeight = frame.clientHeight;
      if (nextWidth === width && nextHeight === height) return;
      width = nextWidth;
      height = nextHeight;

      const dpr = Math.min(
        window.devicePixelRatio || 1,
        width <= 600 ? 1.25 : 1.5
      );

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const particleCount = Math.min(
        180,
        Math.max(
          width <= 600 ? 25 : 45,
          Math.floor((width * height) / 9500)
        )
      );

      particles = Array.from(
        { length: particleCount },
        () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          size: Math.random() * 1.5 + 1
        })
      );

      draw();
    }

    // Render particles

    function draw(step = 0) {
      ctx.clearRect(0, 0, width, height);

      particles.forEach(p => {
        if (step) {
          p.x += p.vx * step;
          p.y += p.vy * step;

          if (p.x < 0 || p.x > width) {
            p.vx *= -1;
            p.x = Math.max(0, Math.min(width, p.x));
          }

          if (p.y < 0 || p.y > height) {
            p.vy *= -1;
            p.y = Math.max(0, Math.min(height, p.y));
          }
        }
      });

      // Connections between particles

      const paths = Array.from({ length: opacitySteps }, () => new Path2D());
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared >= distanceLimit * distanceLimit) continue;
          const strength = 1 - Math.sqrt(distanceSquared) / distanceLimit;
          const path = paths[Math.min(paths.length - 1, Math.floor(strength * paths.length))];
          path.moveTo(a.x, a.y);
          path.lineTo(b.x, b.y);
        }
      }
      ctx.strokeStyle = '#b39aff';
      ctx.lineWidth = 0.8;
      paths.forEach((path, index) => {
        ctx.globalAlpha = 0.45 * (index + 0.5) / paths.length;
        ctx.stroke(path);
      });
      ctx.globalAlpha = 1;

      // Mouse-responsive neural connections

      particles.forEach(p => {
        let proximity = 0;

        if (
          pointer.active &&
          !reducedMotion.matches
        ) {
          const distance = Math.hypot(
            p.x - pointer.x,
            p.y - pointer.y
          );

          const mouseRadius = 180;

          if (distance < mouseRadius) {
            proximity = 1 - distance / mouseRadius;

            ctx.beginPath();

            ctx.moveTo(p.x, p.y);
            ctx.lineTo(pointer.x, pointer.y);

            ctx.strokeStyle =
              `rgba(89,227,239,${proximity * 0.95})`;

            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }

        ctx.beginPath();

        ctx.arc(
          p.x,
          p.y,
          p.size + proximity * 2.5,
          0,
          Math.PI * 2
        );

        ctx.fillStyle =
          proximity > 0
            ? '#59e3ef'
            : '#b39aff';

        ctx.fill();
      });
    }

    // Animation loop

    function animate(now) {
      const elapsed = now - lastDraw;
      if (elapsed >= frameInterval - 1) {
        // Scale movement to 60 Hz units and discard time spent paused.
        draw(lastDraw ? Math.min(elapsed, 60) / (1000 / 60) : 0);
        lastDraw = now;
      }
      animationId = requestAnimationFrame(animate);
    }

    function syncAnimation() {
      cancelAnimationFrame(animationId);
      lastDraw = 0;

      if (
        visible &&
        !document.hidden &&
        !reducedMotion.matches
      ) {
        animationId = requestAnimationFrame(animate);
      } else if (!document.hidden && visible) {
        draw();
      }
    }

    // Global mouse movement

    function handlePointerMove(event) {
      if (
        event.pointerType === 'touch' ||
        reducedMotion.matches
      ) return;

      // The canvas fills the fixed viewport.
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    }

    function handlePointerLeave() {
      pointer.active = false;
    }

    function handlePointerOut(event) {
      if (!event.relatedTarget) {
        handlePointerLeave();
      }
    }

    // Listen to the entire browser window

    window.addEventListener(
      'pointermove',
      handlePointerMove
    );

    window.addEventListener(
      'pointerout',
      handlePointerOut
    );

    window.addEventListener(
      'pointercancel',
      handlePointerLeave
    );

    window.addEventListener(
      'blur',
      handlePointerLeave
    );

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(frame);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      if (visible === entry.isIntersecting) return;
      visible = entry.isIntersecting;
      syncAnimation();
    });
    visibilityObserver.observe(frame);

    document.addEventListener(
      'visibilitychange',
      syncAnimation
    );

    reducedMotion.addEventListener(
      'change',
      syncAnimation
    );

    resize();
    syncAnimation();

    // Cleanup

    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();

      window.removeEventListener(
        'pointermove',
        handlePointerMove
      );

      window.removeEventListener(
        'pointerout',
        handlePointerOut
      );

      window.removeEventListener(
        'pointercancel',
        handlePointerLeave
      );

      window.removeEventListener(
        'blur',
        handlePointerLeave
      );

      document.removeEventListener(
        'visibilitychange',
        syncAnimation
      );

      reducedMotion.removeEventListener(
        'change',
        syncAnimation
      );
    };

  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="neural-field"
      aria-hidden="true"
    />
  );
}

export default NeuralField;