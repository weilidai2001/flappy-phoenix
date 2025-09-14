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
    setScore(0);
    setGameState('playing');
  };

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

  const drawHarryPotterPipe = (ctx: CanvasRenderingContext2D, x: number, topHeight: number, bottomHeight: number) => {
    // Random variation for each pipe
    const pipeVariation = (x / 100) % 3;

    // Base stone texture gradient
    const stoneGradient = ctx.createLinearGradient(x, 0, x + PIPE_WIDTH, 0);
    stoneGradient.addColorStop(0, '#696969');
    stoneGradient.addColorStop(0.3, '#808080');
    stoneGradient.addColorStop(0.7, '#696969');
    stoneGradient.addColorStop(1, '#556B2F');

    // Draw main stone pillars
    ctx.fillStyle = stoneGradient;
    ctx.fillRect(x, 0, PIPE_WIDTH, topHeight);
    ctx.fillRect(x, CANVAS_HEIGHT - bottomHeight, PIPE_WIDTH, bottomHeight);

    // Stone brick lines
    ctx.strokeStyle = '#2F4F4F';
    ctx.lineWidth = 2;
    for (let i = 20; i < topHeight; i += 25) {
      ctx.beginPath();
      ctx.moveTo(x, i);
      ctx.lineTo(x + PIPE_WIDTH, i);
      ctx.stroke();
    }
    for (let i = 20; i < bottomHeight; i += 25) {
      ctx.beginPath();
      ctx.moveTo(x, CANVAS_HEIGHT - bottomHeight + i);
      ctx.lineTo(x + PIPE_WIDTH, CANVAS_HEIGHT - bottomHeight + i);
      ctx.stroke();
    }

    // Hogwarts House banners (different per pipe)
    const houseColors = [
      ['#740001', '#D3A625'], // Gryffindor
      ['#1A472A', '#AAAAAA'], // Slytherin
      ['#0E1A40', '#946B2D']   // Ravenclaw
    ];

    const houseIndex = Math.floor(Math.abs(pipeVariation)) % houseColors.length;
    const houseColor = houseColors[houseIndex];
    const primary = houseColor[0];
    const secondary = houseColor[1];

    if (topHeight > 40) {
      // Top banner
      ctx.fillStyle = primary;
      ctx.fillRect(x + 8, topHeight - 35, PIPE_WIDTH - 16, 20);
      ctx.fillStyle = secondary;
      ctx.fillRect(x + 12, topHeight - 32, PIPE_WIDTH - 24, 6);
      ctx.fillRect(x + 12, topHeight - 22, PIPE_WIDTH - 24, 6);
    }

    if (bottomHeight > 40) {
      // Bottom banner
      ctx.fillStyle = primary;
      ctx.fillRect(x + 8, CANVAS_HEIGHT - bottomHeight + 15, PIPE_WIDTH - 16, 20);
      ctx.fillStyle = secondary;
      ctx.fillRect(x + 12, CANVAS_HEIGHT - bottomHeight + 18, PIPE_WIDTH - 24, 6);
      ctx.fillRect(x + 12, CANVAS_HEIGHT - bottomHeight + 28, PIPE_WIDTH - 24, 6);
    }

    // Magical torches
    if (topHeight > 25) {
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(x + PIPE_WIDTH - 8, topHeight - 25, 4, 20);
      // Flame
      ctx.fillStyle = '#FF4500';
      ctx.beginPath();
      ctx.ellipse(x + PIPE_WIDTH - 6, topHeight - 8, 3, 6, 0, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.ellipse(x + PIPE_WIDTH - 6, topHeight - 6, 2, 4, 0, 0, 2 * Math.PI);
      ctx.fill();
    }

    if (bottomHeight > 25) {
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(x + PIPE_WIDTH - 8, CANVAS_HEIGHT - bottomHeight + 5, 4, 20);
      // Flame
      ctx.fillStyle = '#FF4500';
      ctx.beginPath();
      ctx.ellipse(x + PIPE_WIDTH - 6, CANVAS_HEIGHT - bottomHeight + 27, 3, 6, 0, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.ellipse(x + PIPE_WIDTH - 6, CANVAS_HEIGHT - bottomHeight + 25, 2, 4, 0, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Ivy and moss details
    ctx.fillStyle = '#228B22';
    for (let i = 0; i < 5; i++) {
      const mossY = Math.random() * topHeight;
      ctx.beginPath();
      ctx.ellipse(x + 2 + Math.random() * (PIPE_WIDTH - 4), mossY, 3, 2, 0, 0, 2 * Math.PI);
      ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      const mossY = CANVAS_HEIGHT - bottomHeight + Math.random() * bottomHeight;
      ctx.beginPath();
      ctx.ellipse(x + 2 + Math.random() * (PIPE_WIDTH - 4), mossY, 3, 2, 0, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Pillar caps/tops
    ctx.fillStyle = '#2F4F4F';
    ctx.fillRect(x - 3, topHeight - 3, PIPE_WIDTH + 6, 6);
    ctx.fillRect(x - 3, CANVAS_HEIGHT - bottomHeight - 3, PIPE_WIDTH + 6, 6);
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

    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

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