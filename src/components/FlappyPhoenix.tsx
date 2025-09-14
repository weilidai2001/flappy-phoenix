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

const FlappyPhoenix: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'playing' | 'gameOver'>('playing');
  const [score, setScore] = useState(0);

  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 600;
  const BIRD_SIZE = 40;
  const PIPE_WIDTH = 80;
  const PIPE_GAP = 200;
  const GRAVITY = 0.6;
  const JUMP_FORCE = -12;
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
    if (bird.y < 0 || bird.y + BIRD_SIZE > CANVAS_HEIGHT) {
      return true;
    }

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

    ctx.fillStyle = '#FF6B35';
    ctx.beginPath();
    ctx.ellipse(x + 20, y + 20, 18, 15, 0, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = '#FF8C42';
    ctx.beginPath();
    ctx.ellipse(x + 12, y + 15, 8, 6, -0.3, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = '#FFD23F';
    ctx.beginPath();
    ctx.ellipse(x + 25, y + 12, 6, 4, 0.3, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(x + 25, y + 15, 2, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = '#FF6B35';
    ctx.beginPath();
    ctx.moveTo(x + 35, y + 18);
    ctx.lineTo(x + 42, y + 12);
    ctx.lineTo(x + 38, y + 22);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  const drawHarryPotterPipe = (ctx: CanvasRenderingContext2D, x: number, topHeight: number, bottomHeight: number) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, '#8B4513');
    gradient.addColorStop(0.3, '#A0522D');
    gradient.addColorStop(0.7, '#8B4513');
    gradient.addColorStop(1, '#654321');

    ctx.fillStyle = gradient;
    ctx.fillRect(x, 0, PIPE_WIDTH, topHeight);
    ctx.fillRect(x, CANVAS_HEIGHT - bottomHeight, PIPE_WIDTH, bottomHeight);

    ctx.strokeStyle = '#654321';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 0, PIPE_WIDTH, topHeight);
    ctx.strokeRect(x, CANVAS_HEIGHT - bottomHeight, PIPE_WIDTH, bottomHeight);

    ctx.fillStyle = '#DAA520';
    ctx.fillRect(x + 10, topHeight - 30, PIPE_WIDTH - 20, 15);
    ctx.fillRect(x + 10, CANVAS_HEIGHT - bottomHeight + 15, PIPE_WIDTH - 20, 15);

    ctx.fillStyle = '#2F4F2F';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(x + 15 + i * 15, topHeight - 25, 8, 5);
      ctx.fillRect(x + 15 + i * 15, CANVAS_HEIGHT - bottomHeight + 20, 8, 5);
    }
  };

  const gameLoopFunction = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    bird.current.velocity += GRAVITY;
    bird.current.y += bird.current.velocity;

    pipes.current = pipes.current.filter(pipe => pipe.x > -PIPE_WIDTH);

    for (const pipe of pipes.current) {
      pipe.x -= PIPE_SPEED;

      if (!pipe.passed && bird.current.x > pipe.x + PIPE_WIDTH) {
        pipe.passed = true;
        setScore(prev => prev + 1);
      }
    }

    if (pipes.current.length === 0 || pipes.current[pipes.current.length - 1].x < CANVAS_WIDTH - 300) {
      const topHeight = Math.random() * (CANVAS_HEIGHT - PIPE_GAP - 100) + 50;
      const bottomHeight = CANVAS_HEIGHT - topHeight - PIPE_GAP;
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