import React, { useRef, useEffect, useState, useCallback } from 'react';

interface Bird {
  x: number;
  y: number;
  velocity: number;
}

interface Pipe {
  x: number;
  topHeight: number;
  bottomHeight: number;
  passed: boolean;
}

// Linear interpolation utility
const lerp = (start: number, end: number, factor: number): number => {
  return start + (end - start) * factor;
};

const FlappyPhoenix: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'playing' | 'gameOver'>('playing');
  const [score, setScore] = useState(0);
  const pillarImageRef = useRef<HTMLImageElement | null>(null);
  const backgroundImageRef = useRef<HTMLImageElement | null>(null);
  const backgroundOffsetRef = useRef(0);

  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 600;
  const BIRD_SIZE = 40;
  const PIPE_WIDTH = 80;
  const PIPE_GAP = 200;
  const GRAVITY = 0.4;
  const JUMP_FORCE = -8;
  const PIPE_SPEED = 3;

  const bird = useRef<Bird>({ x: 100, y: CANVAS_HEIGHT / 2, velocity: 0 });
  const pipes = useRef<Pipe[]>([]);
  const gameLoop = useRef<number | undefined>(undefined);

  const jump = useCallback(() => {
    if (gameState === 'playing') {
      bird.current.velocity = JUMP_FORCE;
    } else if (gameState === 'gameOver') {
      resetGame();
    }
  }, [gameState]);

  const resetGame = () => {
    bird.current = { x: 100, y: CANVAS_HEIGHT / 2, velocity: 0 };
    pipes.current = [];
    backgroundOffsetRef.current = 0;
    setScore(0);
    setGameState('playing');
  };

  // Load pillar and background images
  useEffect(() => {
    const pillarImg = new Image();
    pillarImg.onload = () => {
      pillarImageRef.current = pillarImg;
    };
    pillarImg.src = '/sprites/pillars/pillar-bottom-style-1.png';

    const bgImg = new Image();
    bgImg.onload = () => {
      backgroundImageRef.current = bgImg;
    };
    bgImg.src = '/sprites/background/background-style-1.png';
  }, []);

  const checkCollision = (bird: Bird, pipes: Pipe[]): boolean => {
    for (const pipe of pipes) {
      if (
        bird.x < pipe.x + PIPE_WIDTH &&
        bird.x + BIRD_SIZE > pipe.x &&
        (bird.y < pipe.topHeight || bird.y + BIRD_SIZE > CANVAS_HEIGHT - pipe.bottomHeight)
      ) {
        return true;
      }
    }
    return false;
  };

  const drawPhoenix = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save();

    // Phoenix tail feathers (fire trail)
    const time = Date.now() * 0.01;
    for (let i = 0; i < 5; i++) {
      const offset = Math.sin(time + i * 0.5) * 3;
      ctx.fillStyle = i % 2 === 0 ? '#FF4500' : '#FFD700';
      ctx.beginPath();
      ctx.ellipse(x - 10 - i * 3, y + 20 + offset, 8 - i, 4 - i * 0.5, 0.3, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Phoenix body (main)
    const bodyGradient = ctx.createRadialGradient(x + 20, y + 20, 5, x + 20, y + 20, 20);
    bodyGradient.addColorStop(0, '#FFD700');
    bodyGradient.addColorStop(0.3, '#FF6B35');
    bodyGradient.addColorStop(1, '#8B0000');
    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.ellipse(x + 20, y + 22, 16, 12, 0, 0, 2 * Math.PI);
    ctx.fill();

    // Phoenix chest (lighter)
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.ellipse(x + 18, y + 25, 10, 8, 0, 0, 2 * Math.PI);
    ctx.fill();

    // Phoenix head
    const headGradient = ctx.createRadialGradient(x + 25, y + 15, 3, x + 25, y + 15, 10);
    headGradient.addColorStop(0, '#FFD700');
    headGradient.addColorStop(0.5, '#FF8C42');
    headGradient.addColorStop(1, '#FF4500');
    ctx.fillStyle = headGradient;
    ctx.beginPath();
    ctx.ellipse(x + 26, y + 16, 12, 10, 0, 0, 2 * Math.PI);
    ctx.fill();

    // Phoenix crest/crown feathers
    ctx.fillStyle = '#FF4500';
    ctx.beginPath();
    ctx.moveTo(x + 20, y + 8);
    ctx.lineTo(x + 18, y + 2);
    ctx.lineTo(x + 22, y + 6);
    ctx.lineTo(x + 26, y + 1);
    ctx.lineTo(x + 28, y + 6);
    ctx.lineTo(x + 32, y + 3);
    ctx.lineTo(x + 30, y + 8);
    ctx.closePath();
    ctx.fill();

    // Inner crest highlights
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 6);
    ctx.lineTo(x + 24, y + 3);
    ctx.lineTo(x + 26, y + 6);
    ctx.closePath();
    ctx.fill();

    // Phoenix eye
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(x + 30, y + 15, 2.5, 0, 2 * Math.PI);
    ctx.fill();

    // Eye highlight
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(x + 31, y + 14, 1, 0, 2 * Math.PI);
    ctx.fill();

    // Phoenix beak
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    ctx.moveTo(x + 38, y + 17);
    ctx.lineTo(x + 44, y + 15);
    ctx.lineTo(x + 40, y + 20);
    ctx.closePath();
    ctx.fill();

    // Main wing (bigger and more detailed)
    const wingGradient = ctx.createRadialGradient(x + 10, y + 18, 2, x + 10, y + 18, 18);
    wingGradient.addColorStop(0, '#FFD700');
    wingGradient.addColorStop(0.5, '#FF8C42');
    wingGradient.addColorStop(1, '#8B0000');
    ctx.fillStyle = wingGradient;
    ctx.beginPath();
    ctx.ellipse(x + 8, y + 20, 16, 18, -0.4, 0, 2 * Math.PI);
    ctx.fill();

    // Secondary wing layer
    ctx.fillStyle = '#FF6B35';
    ctx.beginPath();
    ctx.ellipse(x + 12, y + 15, 12, 14, -0.3, 0, 2 * Math.PI);
    ctx.fill();

    // Wing feather details (more pronounced)
    ctx.strokeStyle = '#8B0000';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 8 + i * 2, y + 8 + i * 2);
      ctx.lineTo(x + 2 + i * 2, y + 22 + i * 3);
      ctx.stroke();
    }

    // Wing tips with fire effect
    ctx.fillStyle = '#FF4500';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(x - 2 - i * 3, y + 12 + i * 4, 4 - i, 6 - i, -0.6, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Fire particles around phoenix
    for (let i = 0; i < 6; i++) {
      const particleX = x + Math.random() * 40 - 5;
      const particleY = y + Math.random() * 30 + 5;
      ctx.fillStyle = Math.random() > 0.5 ? '#FFD700' : '#FF4500';
      ctx.beginPath();
      ctx.arc(particleX, particleY, Math.random() * 2 + 1, 0, 2 * Math.PI);
      ctx.fill();
    }

    ctx.restore();
  };

  const drawRepeatingBackground = (ctx: CanvasRenderingContext2D) => {
    if (!backgroundImageRef.current) {
      // Fallback to solid color if image not loaded
      ctx.fillStyle = '#87CEEB';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      return;
    }

    const bgImg = backgroundImageRef.current;
    const bgWidth = bgImg.width;
    const bgHeight = bgImg.height;

    // Calculate scale to fit canvas height
    const scale = CANVAS_HEIGHT / bgHeight;
    const scaledWidth = bgWidth * scale;

    // Update background scroll offset
    backgroundOffsetRef.current -= 1; // Scroll speed
    if (backgroundOffsetRef.current <= -scaledWidth) {
      backgroundOffsetRef.current = 0;
    }

    // Draw repeating background
    for (let i = Math.floor(backgroundOffsetRef.current / scaledWidth); i * scaledWidth < CANVAS_WIDTH + scaledWidth; i++) {
      ctx.drawImage(
        bgImg,
        i * scaledWidth + backgroundOffsetRef.current,
        0,
        scaledWidth,
        CANVAS_HEIGHT
      );
    }
  };

  const drawHarryPotterPipe = (ctx: CanvasRenderingContext2D, x: number, topHeight: number, bottomHeight: number) => {
    if (!pillarImageRef.current) return;

    const img = pillarImageRef.current;
    const imgWidth = img.width;
    const imgHeight = img.height;

    // Calculate scaling to fit PIPE_WIDTH
    const scale = PIPE_WIDTH / imgWidth;

    // Draw top pillar (cropped from bottom of image, flipped)
    if (topHeight > 0) {
      ctx.save();
      // Flip vertically for top pillar
      ctx.scale(1, -1);
      ctx.drawImage(
        img,
        0, imgHeight - (topHeight / scale), // Source: crop from bottom of image
        imgWidth, topHeight / scale, // Source dimensions
        x, -topHeight, // Destination (negative because flipped)
        PIPE_WIDTH, topHeight // Destination dimensions
      );
      ctx.restore();
    }

    // Draw bottom pillar (cropped from top of image)
    if (bottomHeight > 0) {
      ctx.drawImage(
        img,
        0, 0, // Source: start from top of image
        imgWidth, bottomHeight / scale, // Source dimensions (crop height based on needed height)
        x, CANVAS_HEIGHT - bottomHeight, // Destination
        PIPE_WIDTH, bottomHeight // Destination dimensions
      );
    }
  };

  const gameLoopFunction = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    bird.current.velocity += GRAVITY;
    // Apply air resistance for smoother motion
    bird.current.velocity *= 0.98;

    // Limit maximum velocity for smoother motion
    if (bird.current.velocity > 8) bird.current.velocity = 8;
    if (bird.current.velocity < -8) bird.current.velocity = -8;

    bird.current.y += bird.current.velocity;

    // Keep bird within screen bounds but don't die
    if (bird.current.y < 0) {
      bird.current.y = 0;
      bird.current.velocity = Math.max(0, bird.current.velocity);
    }
    if (bird.current.y + BIRD_SIZE > CANVAS_HEIGHT) {
      bird.current.y = CANVAS_HEIGHT - BIRD_SIZE;
      bird.current.velocity = Math.min(0, bird.current.velocity);
    }

    pipes.current = pipes.current.filter(pipe => pipe.x > -PIPE_WIDTH);

    for (const pipe of pipes.current) {
      pipe.x -= PIPE_SPEED;

      if (!pipe.passed && bird.current.x > pipe.x + PIPE_WIDTH) {
        pipe.passed = true;
        setScore(prev => prev + 1);
      }
    }

    if (pipes.current.length === 0 || pipes.current[pipes.current.length - 1].x < CANVAS_WIDTH - 300) {
      // Progressive difficulty with more randomness
      const difficultyFactor = Math.min(score / 15, 1); // 0 to 1 over first 15 points
      const minPipeHeight = 60; // Start with moderate difficulty
      const maxPipeHeight = lerp(minPipeHeight, CANVAS_HEIGHT * 0.4, difficultyFactor);

      // More random variation in heights
      const topHeight = Math.random() * (maxPipeHeight - minPipeHeight) + minPipeHeight;
      const bottomHeight = Math.random() * (maxPipeHeight - minPipeHeight) + minPipeHeight;

      pipes.current.push({
        x: CANVAS_WIDTH,
        topHeight,
        bottomHeight,
        passed: false
      });
    }

    if (checkCollision(bird.current, pipes.current)) {
      setGameState('gameOver');
      return;
    }

    drawRepeatingBackground(ctx);

    for (const pipe of pipes.current) {
      drawHarryPotterPipe(ctx, pipe.x, pipe.topHeight, pipe.bottomHeight);
    }

    drawPhoenix(ctx, bird.current.x, bird.current.y);

    if (gameState === 'playing') {
      gameLoop.current = requestAnimationFrame(gameLoopFunction);
    }
  };

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        jump();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [jump]);

  useEffect(() => {
    if (gameState === 'playing') {
      gameLoop.current = requestAnimationFrame(gameLoopFunction);
    }

    return () => {
      if (gameLoop.current) {
        cancelAnimationFrame(gameLoop.current);
      }
    };
  }, [gameState]);

  return (
    <div style={{ textAlign: 'center', backgroundColor: '#2C3E50', minHeight: '100vh', padding: '20px' }}>
      <h1 style={{ color: '#ECF0F1', fontFamily: 'serif', fontSize: '2.5em', margin: '20px 0' }}>
        🔥 Flappy Phoenix 🔥
      </h1>
      <div style={{ marginBottom: '20px' }}>
        <span style={{ color: '#ECF0F1', fontSize: '1.5em', fontWeight: 'bold' }}>
          Score: {score}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        onClick={jump}
        style={{
          border: '3px solid #8B4513',
          borderRadius: '10px',
          cursor: 'pointer',
          boxShadow: '0 0 20px rgba(0,0,0,0.5)'
        }}
      />

      <div style={{ marginTop: '20px', color: '#ECF0F1' }}>
        <p style={{ fontSize: '1.2em' }}>
          Press <strong>SPACEBAR</strong> or <strong>CLICK</strong> to make the phoenix fly!
        </p>
        {gameState === 'gameOver' && (
          <div>
            <h2 style={{ color: '#E74C3C', fontSize: '2em' }}>Game Over!</h2>
            <p style={{ fontSize: '1.3em' }}>Press SPACEBAR or CLICK to restart</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FlappyPhoenix;