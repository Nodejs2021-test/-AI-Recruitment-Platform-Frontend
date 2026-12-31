import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { Eraser, Pencil, RotateCcw } from 'lucide-react';
import { Button } from '@/components/common/Button.js';
import { Field, Textarea } from '@/components/common/Input.js';

export interface WhiteboardData {
  drawingDataUrl: string;
  explanationText: string;
}

const COLORS = [['Blue', '#2563eb'], ['Red', '#dc2626'], ['Green', '#16a34a'], ['Black', '#000000']];
const PAPER = '#ffffff';
const PEN_WIDTH = 3;

function clearPaper(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = PAPER;
  context.fillRect(0, 0, canvas.width, canvas.height);
}

/** Space to sketch and write while solving a logical question. Give it a key per question. */
export function Whiteboard({ initial, onChange }: { initial?: WhiteboardData; onChange: (data: WhiteboardData) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const [color, setColor] = useState(COLORS[0][1]);
  const [isErasing, setIsErasing] = useState(false);
  const [text, setText] = useState(initial?.explanationText ?? '');
  const [savedDrawing] = useState(initial?.drawingDataUrl);
  const textId = useId();

  useEffect(() => {
    const canvas = canvasRef.current!;
    clearPaper(canvas);
    if (!savedDrawing) return;
    const image = new Image();
    image.onload = () => canvas.getContext('2d')?.drawImage(image, 0, 0);
    image.src = savedDrawing;
  }, [savedDrawing]);

  const notify = (explanationText = text) => onChange({ drawingDataUrl: canvasRef.current!.toDataURL('image/png'), explanationText });

  // The canvas is shown at another size than it is drawn in.
  const getPoint = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const box = canvas.getBoundingClientRect();
    return [(event.clientX - box.left) * (canvas.width / box.width), (event.clientY - box.top) * (canvas.height / box.height)] as const;
  };

  const startStroke = (event: PointerEvent<HTMLCanvasElement>) => {
    const context = event.currentTarget.getContext('2d');
    if (!context) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    context.strokeStyle = isErasing ? PAPER : color;
    context.lineWidth = isErasing ? PEN_WIDTH * 4 : PEN_WIDTH;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(...getPoint(event));
    isDrawing.current = true;
  };

  const drawStroke = (event: PointerEvent<HTMLCanvasElement>) => {
    const context = event.currentTarget.getContext('2d');
    if (!isDrawing.current || !context) return;
    context.lineTo(...getPoint(event));
    context.stroke();
  };

  const endStroke = () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    notify();
  };

  return (
    <section className="space-y-4 border-t pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Scratchpad</h3>
          <p className="text-sm text-muted-foreground">For your own working. Only the answer you select is submitted.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {COLORS.map(([name, value]) => (
            <button
              key={value}
              type="button"
              aria-label={`${name} pen`}
              aria-pressed={!isErasing && color === value}
              onClick={() => { setColor(value); setIsErasing(false); }}
              className="flex h-9 w-9 items-center justify-center rounded-md border aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary"
            >
              <Pencil aria-hidden="true" className="h-4 w-4" style={{ color: value }} />
            </button>
          ))}
          <Button type="button" variant={isErasing ? 'secondary' : 'outline'} size="sm" aria-pressed={isErasing} onClick={() => setIsErasing(true)}><Eraser /> Eraser</Button>
          <Button type="button" variant="outline" size="sm" onClick={() => { clearPaper(canvasRef.current!); notify(); }}><RotateCcw /> Clear</Button>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        width={750}
        height={300}
        aria-label="Drawing area"
        className="block w-full cursor-crosshair touch-none rounded-lg border bg-white"
        onPointerDown={startStroke}
        onPointerMove={drawStroke}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
      />
      <Field label="Notes (optional)" htmlFor={textId}>
        <Textarea id={textId} rows={3} value={text} onChange={(event) => { setText(event.target.value); notify(event.target.value); }} />
      </Field>
    </section>
  );
}
