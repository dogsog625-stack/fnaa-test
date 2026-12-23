import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

interface CylindricalStageProps {
  curveStrength: number; // 0.0 .. 1.0
  horizontalFov: number; // degrees, e.g. 50 .. 130
  enabled?: boolean;
  interactive?: boolean;
  className?: string;
  children: React.ReactNode;
}

interface DisplacementAsset {
  dataUrl: string;
  scale: number;
}

const MAP_WIDTH = 192;
const MAP_HEIGHT = 108;

/**
 * Maps screen/viewport coordinates (clientX, clientY) inside the CylindricalStage
 * container to the source DOM coordinates that feDisplacementMap samples from.
 */
function mapScreenToSourceClient(
  rect: DOMRect,
  clientX: number,
  clientY: number,
  curveStrength: number,
  horizontalFov: number
): { x: number; y: number } {
  const k = Math.max(0, Math.min(1.5, curveStrength));
  if (k <= 0.001 || rect.width <= 0 || rect.height <= 0) {
    return { x: clientX, y: clientY };
  }

  const fovClamped = Math.max(40, Math.min(140, horizontalFov));
  const halfAlpha = ((fovClamped * Math.PI) / 180) * 0.5;
  const tanHalfAlpha = Math.tan(halfAlpha);

  const u = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
  const v = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));

  const theta = Math.atan(u * tanHalfAlpha);
  const uCyl = theta / halfAlpha;
  const uSrc = u + k * (uCyl - u);

  const secTheta = 1 / Math.max(0.35, Math.cos(theta));
  const verticalScale = 1 + k * Math.min(0.9, secTheta - 1);
  const vSrc = v / verticalScale;

  return {
    x: rect.left + ((uSrc + 1) * 0.5) * rect.width,
    y: rect.top + ((vSrc + 1) * 0.5) * rect.height,
  };
}

/**
 * Generates an sRGB displacement texture for SVG feDisplacementMap that applies
 * a 2.5D cylindrical perspective projection:
 * - Horizontal angle mapping: theta = atan(u * tan(fov/2)), u_src = theta / (fov/2)
 * - Vertical cylindrical bend: sy(theta) = 1 + k * (1 / cos(theta) - 1), v_src = v / sy
 */
function buildCylindricalDisplacementMap(
  containerW: number,
  containerH: number,
  curveStrength: number,
  horizontalFov: number
): DisplacementAsset | null {
  if (typeof document === 'undefined' || containerW <= 0 || containerH <= 0) {
    return null;
  }

  const k = Math.max(0, Math.min(1.5, curveStrength));
  if (k <= 0.001) {
    return null;
  }

  const fovClamped = Math.max(40, Math.min(140, horizontalFov));
  const halfAlpha = ((fovClamped * Math.PI) / 180) * 0.5;
  const tanHalfAlpha = Math.tan(halfAlpha);

  const dxGrid = new Float32Array(MAP_WIDTH * MAP_HEIGHT);
  const dyGrid = new Float32Array(MAP_WIDTH * MAP_HEIGHT);
  let maxAbsDelta = 1;

  for (let py = 0; py < MAP_HEIGHT; py++) {
    const v = (py / (MAP_HEIGHT - 1)) * 2 - 1; // -1 .. +1
    for (let px = 0; px < MAP_WIDTH; px++) {
      const u = (px / (MAP_WIDTH - 1)) * 2 - 1; // -1 .. +1
      const idx = py * MAP_WIDTH + px;

      const theta = Math.atan(u * tanHalfAlpha);
      const uCyl = theta / halfAlpha;
      // Blend horizontal cylindrical wrap with curveStrength so k=0 is exact flat 2D
      const uSrc = u + k * (uCyl - u);

      // Vertical cylindrical pincushion curve (tallest at side edges, bowed inward at center)
      const secTheta = 1 / Math.max(0.35, Math.cos(theta));
      const verticalScale = 1 + k * Math.min(0.9, secTheta - 1);
      const vSrc = v / verticalScale;

      const dxPx = ((uSrc - u) * containerW) * 0.5;
      const dyPx = ((vSrc - v) * containerH) * 0.5;

      dxGrid[idx] = dxPx;
      dyGrid[idx] = dyPx;

      const absX = Math.abs(dxPx);
      const absY = Math.abs(dyPx);
      if (absX > maxAbsDelta) maxAbsDelta = absX;
      if (absY > maxAbsDelta) maxAbsDelta = absY;
    }
  }

  // Scale factor in SVG feDisplacementMap: offset = scale * (channel/255 - 0.5)
  const scale = Math.max(2, maxAbsDelta * 2.02);

  const canvas = document.createElement('canvas');
  canvas.width = MAP_WIDTH;
  canvas.height = MAP_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(MAP_WIDTH, MAP_HEIGHT);
  const data = img.data;

  for (let i = 0; i < MAP_WIDTH * MAP_HEIGHT; i++) {
    const rNorm = 0.5 + dxGrid[i] / scale;
    const gNorm = 0.5 + dyGrid[i] / scale;
    const p = i * 4;
    data[p] = Math.max(0, Math.min(255, Math.round(rNorm * 255)));
    data[p + 1] = Math.max(0, Math.min(255, Math.round(gNorm * 255)));
    data[p + 2] = 128;
    data[p + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    scale,
  };
}

export const CylindricalStage: React.FC<CylindricalStageProps> = ({
  curveStrength,
  horizontalFov,
  enabled = true,
  interactive = true,
  className = '',
  children,
}) => {
  const uid = useId().replace(/:/g, '');
  const filterId = `cylindrical-proj-${uid}`;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const shieldRef = useRef<HTMLDivElement | null>(null);
  const hoveredElRef = useRef<HTMLElement | null>(null);
  const activeElRef = useRef<HTMLElement | null>(null);
  const pointerDownRef = useRef<{
    x: number;
    y: number;
    pointerType: string;
    moved: boolean;
    downTarget: HTMLElement | null;
  } | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 1280, h: 720 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setSize((prev) =>
          Math.abs(prev.w - w) > 4 || Math.abs(prev.h - h) > 4
            ? { w: Math.round(w), h: Math.round(h) }
            : prev
        );
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const disp = useMemo(() => {
    if (!enabled) return null;
    return buildCylindricalDisplacementMap(size.w, size.h, curveStrength, horizontalFov);
  }, [enabled, size.w, size.h, curveStrength, horizontalFov]);

  const setHoveredElement = useCallback((next: HTMLElement | null) => {
    if (hoveredElRef.current === next) return;
    if (hoveredElRef.current) {
      hoveredElRef.current.removeAttribute('data-stage-hover');
    }
    hoveredElRef.current = next;
    if (next) {
      next.setAttribute('data-stage-hover', 'true');
    }
    if (shieldRef.current) {
      shieldRef.current.style.cursor = next ? 'pointer' : 'default';
    }
  }, []);

  const setActiveElement = useCallback((next: HTMLElement | null) => {
    if (activeElRef.current === next) return;
    if (activeElRef.current) {
      activeElRef.current.removeAttribute('data-stage-active');
    }
    activeElRef.current = next;
    if (next) {
      next.setAttribute('data-stage-active', 'true');
    }
  }, []);

  useEffect(() => {
    return () => {
      setHoveredElement(null);
      setActiveElement(null);
    };
  }, [disp, interactive, setHoveredElement, setActiveElement]);

  const resolveInteractiveTarget = useCallback(
    (clientX: number, clientY: number): HTMLElement | null => {
      const container = containerRef.current;
      const content = contentRef.current;
      const shield = shieldRef.current;
      if (!container || !content || !shield) return null;

      const rect = container.getBoundingClientRect();
      const mapped = mapScreenToSourceClient(
        rect,
        clientX,
        clientY,
        curveStrength,
        horizontalFov
      );

      const prevPointerEvents = shield.style.pointerEvents;
      shield.style.pointerEvents = 'none';
      let hits: Element[] = [];
      try {
        hits = document.elementsFromPoint(mapped.x, mapped.y);
      } finally {
        shield.style.pointerEvents = prevPointerEvents;
      }

      for (const el of hits) {
        if (!content.contains(el)) continue;
        const interactiveEl = el.closest(
          'button, [role="button"], a[href], [data-interactive="true"]'
        );
        if (!interactiveEl || !content.contains(interactiveEl)) continue;
        if ((interactiveEl as HTMLButtonElement).disabled) continue;
        return interactiveEl as HTMLElement;
      }

      return null;
    },
    [curveStrength, horizontalFov]
  );

  const handleShieldPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (pointerDownRef.current && pointerDownRef.current.pointerType !== 'mouse') {
        const dx = e.clientX - pointerDownRef.current.x;
        const dy = e.clientY - pointerDownRef.current.y;
        if (dx * dx + dy * dy > 64) {
          pointerDownRef.current.moved = true;
          setActiveElement(null);
        }
      }

      if (e.pointerType === 'mouse') {
        const target = resolveInteractiveTarget(e.clientX, e.clientY);
        setHoveredElement(target);
      }
    },
    [resolveInteractiveTarget, setActiveElement, setHoveredElement]
  );

  const handleShieldPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const target = resolveInteractiveTarget(e.clientX, e.clientY);
      pointerDownRef.current = {
        x: e.clientX,
        y: e.clientY,
        pointerType: e.pointerType,
        moved: false,
        downTarget: target,
      };
      setActiveElement(target);
      if (e.pointerType === 'mouse') {
        setHoveredElement(target);
      }
    },
    [resolveInteractiveTarget, setActiveElement, setHoveredElement]
  );

  const handleShieldPointerUp = useCallback(() => {
    setActiveElement(null);
  }, [setActiveElement]);

  const handleShieldPointerLeave = useCallback(() => {
    setHoveredElement(null);
    setActiveElement(null);
  }, [setActiveElement, setHoveredElement]);

  const handleShieldClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const down = pointerDownRef.current;
      pointerDownRef.current = null;
      setActiveElement(null);

      if (down && down.pointerType !== 'mouse' && down.moved) {
        return;
      }

      const target = resolveInteractiveTarget(e.clientX, e.clientY) ?? down?.downTarget ?? null;
      if (
        target &&
        !(target as HTMLButtonElement).disabled &&
        contentRef.current?.contains(target)
      ) {
        target.click();
      }
    },
    [resolveInteractiveTarget, setActiveElement]
  );

  return (
    <div ref={containerRef} className={`relative isolate w-full h-full overflow-hidden ${className}`}>
      {disp && (
        <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
          <defs>
            <filter
              id={filterId}
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={disp.dataUrl}
                x="0%"
                y="0%"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                result="cylMap"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="cylMap"
                scale={disp.scale}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      <div
        ref={contentRef}
        className="w-full h-full"
        style={disp ? { filter: `url(#${filterId})` } : undefined}
      >
        {children}
      </div>

      {disp && interactive && (
        <div
          ref={shieldRef}
          className="absolute inset-0 z-30 touch-none"
          onPointerMove={handleShieldPointerMove}
          onPointerDown={handleShieldPointerDown}
          onPointerUp={handleShieldPointerUp}
          onPointerCancel={handleShieldPointerLeave}
          onPointerLeave={handleShieldPointerLeave}
          onClick={handleShieldClick}
        />
      )}
    </div>
  );
};
