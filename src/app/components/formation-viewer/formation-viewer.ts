import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Formation } from '../../models/formation';

@Component({
  selector: 'app-formation-viewer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="viewer-container">
      <svg viewBox="0 0 100 100" class="stage" preserveAspectRatio="xMidYMid meet">
        <rect x="0" y="0" width="100" height="100" fill="#f0f0f0" />
        <line x1="50" y1="0" x2="50" y2="100" stroke="#ddd" stroke-width="1" />
        <line x1="0" y1="50" x2="100" y2="50" stroke="#ddd" stroke-width="1" />
        <g *ngIf="displayCoords.length">
          <g *ngFor="let p of displayCoords">
            <circle [attr.cx]="p.x" [attr.cy]="p.y" r="3" fill="#3f51b5" stroke="white" stroke-width="1" />
            <text [attr.x]="p.x" [attr.y]="p.y - 4" font-size="4" text-anchor="middle" fill="#333">{{p.id}}</text>
          </g>
        </g>
      </svg>
      <div class="caption" *ngIf="formation?.name">{{formation?.name}}</div>
    </div>
  `,
  styles: [`
    .viewer-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin: 10px;
    }
    .stage {
      width: 200px;
      height: 200px;
      border: 1px solid #ccc;
      border-radius: 4px;
      background: #fafafa;
    }
    .caption {
      margin-top: 5px;
      font-size: 12px;
      color: #666;
      font-weight: 500;
    }
  `]
})
export class FormationViewerComponent implements OnChanges {
  @Input() formation: Formation | undefined;
  displayCoords: { id: string | number; x: number; y: number }[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    this.updateDisplay();
  }

  private updateDisplay(): void {
    const coords = this.formation?.coords;
    if (!coords?.length) {
      this.displayCoords = [];
      return;
    }
    const xs = coords.map(c => c.x);
    const ys = coords.map(c => c.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const w = maxX - minX || 1;
    const h = maxY - minY || 1;
    const pad = 10;
    const scale = Math.min((100 - 2 * pad) / w, (100 - 2 * pad) / h);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    this.displayCoords = coords.map(c => ({
      id: c.id,
      x: 50 + (c.x - cx) * scale,
      y: 50 + (c.y - cy) * scale
    }));
  }
}
