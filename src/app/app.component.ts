import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <div style="background: #eee; padding: 10px; border-bottom: 1px solid #ccc;">SYSTEM CHECK: App is mounted</div>
    <router-outlet></router-outlet>
  `
})
export class AppComponent {
  title = 'sway';
  constructor() {
    console.log('AppComponent initialized');
  }
}
