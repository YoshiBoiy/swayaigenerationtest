import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Formation } from '../../models/formation';
import { FormationViewerComponent } from '../formation-viewer/formation-viewer';

@Component({
  selector: 'app-results-list',
  standalone: true,
  imports: [CommonModule, FormationViewerComponent],
  template: `
    <div class="results-container">
      <h3>{{title}}</h3>
      <div class="list" *ngIf="formations.length; else noData">
        <div class="item" *ngFor="let f of formations" (click)="selectd.emit(f)">
          <app-formation-viewer [formation]="f"></app-formation-viewer>
          <div class="score" *ngIf="f.score">Score: {{f.score | number:'1.2-2'}}</div>
        </div>
      </div>
      <ng-template #noData>
        <p class="empty-state">No formations to display.</p>
      </ng-template>
    </div>
  `,
  styles: [`
    .results-container {
      margin-top: 20px;
    }
    .list {
      display: flex;
      gap: 15px;
      overflow-x: auto;
      padding-bottom: 10px;
    }
    .item {
      cursor: pointer;
      border: 1px solid transparent;
      padding: 5px;
      border-radius: 4px;
      transition: background 0.2s;
    }
    .item:hover {
      background: #f5f5f5;
      border-color: #ddd;
    }
    .score {
      font-size: 11px;
      text-align: center;
      color: #777;
    }
    .empty-state {
        color: #999;
        font-style: italic;
    }
  `]
})
export class ResultsListComponent {
  @Input() formations: Formation[] = [];
  @Input() title: string = 'Results';
  @Output() selectd = new EventEmitter<Formation>();
}
