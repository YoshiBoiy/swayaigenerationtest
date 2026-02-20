import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormationInputComponent } from '../../components/formation-input/formation-input';
import { ResultsListComponent } from '../../components/results-list/results-list';
import { FormationViewerComponent } from '../../components/formation-viewer/formation-viewer';
import { ApiService } from '../../services/api';
import { Dancer, Formation } from '../../models/formation';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [
    CommonModule,
    FormationInputComponent,
    ResultsListComponent,
    FormationViewerComponent
  ],
  template: `
    <div class="page-container">
        <header>
            <h1>SWAY <span class="subtitle">Formation Generator</span></h1>
        </header>

        <main>
            <div class="input-section">
                <app-formation-input (formationChange)="onFormationChange($event)"></app-formation-input>
                <div class="actions">
                    <button class="primary-btn" (click)="generate()" [disabled]="!currentCoords.length || loading">
                        {{ loading ? 'Generating...' : 'Generate Next' }}
                    </button>
                    <!-- Optional: Just Search button -->
                    <!-- <button (click)="search()">Search Similar</button> -->
                </div>
            </div>

            <div class="preview" *ngIf="currentCoords.length">
                 <h3>Current Input</h3>
                 <app-formation-viewer [formation]="{coords: currentCoords, name: 'Input'}"></app-formation-viewer>
            </div>

            <hr *ngIf="generated.length || context.length || hasSearched" />

            <div class="results-section" *ngIf="hasSearched">
                <app-results-list 
                    [formations]="context" 
                    title="Top 5 Most Similar Formations"
                ></app-results-list>

                <app-results-list 
                    *ngIf="generated.length" 
                    [formations]="generated" 
                    title="Generated Progressions"
                ></app-results-list>
            </div>
            
            <div class="error" *ngIf="error">
                Error: {{error}}
            </div>
        </main>
    </div>
  `,
  styles: [`
    .page-container {
        max-width: 1200px;
        margin: 0 auto;
        padding: 20px;
    }
    header {
        margin-bottom: 30px;
        border-bottom: 1px solid #eee;
        padding-bottom: 10px;
    }
    .subtitle {
        color: #777;
        font-weight: 300;
        font-size: 0.8em;
    }
    .input-section {
        display: flex;
        gap: 20px;
        margin-bottom: 20px;
    }
    app-formation-input {
        flex: 2;
    }
    .actions {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;
    }
    .primary-btn {
        padding: 15px 30px;
        font-size: 18px;
        background: #3f51b5;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        transition: background 0.3s;
    }
    .primary-btn:hover:not([disabled]) {
        background: #303f9f;
    }
    .primary-btn:disabled {
        background: #ccc;
        cursor: not-allowed;
    }
    .error {
        margin-top: 20px;
        padding: 10px;
        background: #ffebee;
        color: #c62828;
        border-radius: 4px;
    }
  `]
})
export class SearchPage {
  currentCoords: Dancer[] = [];
  loading = false;
  error = '';

  context: Formation[] = [];
  generated: Formation[] = [];
  hasSearched = false;

  constructor(private api: ApiService) { }

  onFormationChange(coords: Dancer[]) {
    this.currentCoords = coords;
  }

  generate() {
    if (!this.currentCoords.length) return;

    this.loading = true;
    this.error = '';
    this.context = [];
    this.generated = [];
    this.hasSearched = true;

    this.api.generate(this.currentCoords).subscribe({
      next: (res) => {
        this.context = res.context || [];
        this.generated = res.generated.map(g => ({
          ...g,
          // Ensure local generated formations match interface
        }));
        this.loading = false;
      },
        error: (err) => {
        console.error(err);
        const msg = err.error?.error || err.message || err.statusText;
        this.error = msg ? `Failed to generate next formation: ${msg}` : 'Failed to generate next formation. Check server and run GET /api/formations/diagnose.';
        this.loading = false;
      }
    });
  }
}
