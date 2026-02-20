import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Formation, Dancer } from '../../models/formation';

@Component({
  selector: 'app-formation-input',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="input-container">
      <h3>Input Formation</h3>
      <div class="controls">
        <textarea 
          [(ngModel)]="jsonInput" 
          (ngModelChange)="onJsonChange()"
          rows="10" 
          placeholder="Paste formation JSON here..."
        ></textarea>
      </div>
      <div class="error" *ngIf="error">{{error}}</div>
      
      <div class="sample-buttons">
        <button (click)="loadSample(1)">Sample Line</button>
        <button (click)="loadSample(2)">Sample Circle</button>
        <button (click)="loadSample(3)">Sample V</button>
        <button (click)="loadSample(4)">Sample Diamond</button>
      </div>
    </div>
  `,
  styles: [`
    .input-container {
      padding: 15px;
      border: 1px solid #eee;
      border-radius: 8px;
    }
    textarea {
      width: 100%;
      font-family: monospace;
      padding: 8px;
      border: 1px solid #ccc;
      border-radius: 4px;
    }
    .error {
      color: red;
      font-size: 12px;
      margin-top: 5px;
    }
    .sample-buttons {
      margin-top: 10px;
      display: flex;
      gap: 10px;
    }
    button {
      padding: 5px 10px;
      cursor: pointer;
    }
  `]
})
export class FormationInputComponent {
  @Output() formationChange = new EventEmitter<Dancer[]>();

  jsonInput: string = '';
  error: string = '';

  onJsonChange() {
    try {
      const parsed = JSON.parse(this.jsonInput);
      if (Array.isArray(parsed)) {
        this.error = '';
        this.formationChange.emit(parsed);
      } else if (parsed.coords && Array.isArray(parsed.coords)) {
        this.error = '';
        this.formationChange.emit(parsed.coords);
      } else {
        this.error = 'Invalid format. Expected array of dancers or formation object.';
      }
    } catch (e) {
      this.error = 'Invalid JSON';
    }
  }

  loadSample(type: number) {
    const samples: Record<number, Dancer[]> = {
      // 16-dancer formations (matches segment data)
      1: this.sample16Line(),
      2: this.sample16Circle(),
      3: this.sample16V(),
      4: this.sample16Diamond(),
    };
    const sample = samples[type] || samples[1];
    this.jsonInput = JSON.stringify(sample, null, 2);
    this.onJsonChange();
  }

  private sample16Line(): Dancer[] {
    const cx = 16; const w = 24;
    return Array.from({ length: 16 }, (_, i) => ({
      id: String(i + 1),
      x: cx - w / 2 + (i / 15) * w,
      y: 15
    }));
  }
  private sample16Circle(): Dancer[] {
    const cx = 16; const cy = 15; const r = 10;
    return Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * 2 * Math.PI - Math.PI / 2;
      return { id: String(i + 1), x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
    });
  }
  private sample16V(): Dancer[] {
    const cx = 16; const cy = 15;
    const pos = [
      { x: cx, y: cy - 10 }, { x: cx - 3, y: cy - 6 }, { x: cx + 3, y: cy - 6 },
      { x: cx - 6, y: cy - 2 }, { x: cx, y: cy - 2 }, { x: cx + 6, y: cy - 2 },
      { x: cx - 9, y: cy + 2 }, { x: cx - 4, y: cy + 2 }, { x: cx + 4, y: cy + 2 }, { x: cx + 9, y: cy + 2 },
      { x: cx - 11, y: cy + 6 }, { x: cx - 6, y: cy + 6 }, { x: cx, y: cy + 6 }, { x: cx + 6, y: cy + 6 }, { x: cx + 11, y: cy + 6 },
      { x: cx, y: cy + 10 }
    ];
    return pos.map((p, i) => ({ id: String(i + 1), x: p.x, y: p.y }));
  }
  private sample16Diamond(): Dancer[] {
    const cx = 16; const cy = 15;
    const pos = [
      { x: cx, y: cy - 10 }, { x: cx - 3, y: cy - 6 }, { x: cx + 3, y: cy - 6 },
      { x: cx - 6, y: cy - 2 }, { x: cx, y: cy - 2 }, { x: cx + 6, y: cy - 2 },
      { x: cx - 9, y: cy + 2 }, { x: cx - 4, y: cy + 2 }, { x: cx + 4, y: cy + 2 }, { x: cx + 9, y: cy + 2 },
      { x: cx - 6, y: cy + 6 }, { x: cx, y: cy + 6 }, { x: cx + 6, y: cy + 6 },
      { x: cx - 3, y: cy + 10 }, { x: cx + 3, y: cy + 10 }, { x: cx, y: cy + 14 }
    ];
    return pos.map((p, i) => ({ id: String(i + 1), x: p.x, y: p.y }));
  }
}
