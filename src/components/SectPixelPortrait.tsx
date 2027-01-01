import { memo, useEffect, useRef, useState } from 'react';
import { drawPixelSprite, resolveSectSpriteKey } from '../game/engine/pixelSprites';
import {
  drawWuxiaCharacterSprite,
  onWuxiaSpriteLoaded,
  preloadSectSprites,
} from '../game/engine/wuxiaSprites';
import { SectId } from '../game/types';

interface SectPixelPortraitProps {
  sectId: SectId;
  size?: number;
}

export const SectPixelPortrait = memo(function SectPixelPortrait({ sectId, size = 38 }: SectPixelPortraitProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    preloadSectSprites();
    return onWuxiaSpriteLoaded(() => setTick((n) => n + 1));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const key = resolveSectSpriteKey(sectId);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const drew = drawWuxiaCharacterSprite(ctx, key, {
      x: canvas.width * 0.5,
      y: canvas.height * 0.88,
      facingRight: true,
      scaleMult: (canvas.height * 0.88) / 76,
    });
    if (!drew) {
      drawPixelSprite(ctx, key, {
        x: canvas.width * 0.5,
        y: canvas.height * 0.82,
        facingRight: true,
        frame: 0,
        scaleMult: (size / 34) * 0.56,
      });
    }
  }, [sectId, size, tick]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={Math.round(size * 1.15)}
      aria-hidden="true"
      className="shrink-0"
    />
  );
});
